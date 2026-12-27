import {
  ChromeStorageAdapter,
  DUST_FLOOR_GRAINS,
  EcashWallet,
  EncryptedStorageAdapter,
  MAX_TX_IO,
  MAX_TX_SIZE,
  MIN_RELAY_FEE_PER_BYTE,
  NETWORK_CONFIGS,
  SQISIGN_PK_LEN,
  ScrupleElectrumClient,
  ScrupleRpcClient,
  addressHashFromPubkey,
  blake3DomainHash,
  buildAndSignTx,
  bytesToHex,
  decryptWalletEnvelope,
  deriveHdKey,
  encryptWalletEnvelope,
  entropyToMnemonic,
  estimateSingleSigTxBytes,
  formatAddressBech32m,
  formatXsl,
  generateMnemonic,
  hexToBytes,
  initScrupleCrypto,
  isScrupleCryptoInitialized,
  mnemonicToSeed,
  outpointKey,
  parseAddress,
  parsePlaintextWalletEnvelope,
  parseXsl,
  selectCoins,
  sqisignSign,
  sqisignVerify,
  validateMnemonic,
} from './vendor/scruple-sdk/index.js';
import {
  buildMultisigPartialTx,
  deriveMultisigVaultDescriptor,
  finalizePartialTx,
  mergePartialTxs,
  signPartialTx,
  validatePartialTx,
} from './multisig.js';

async function ensureCrypto() {
  if (!isScrupleCryptoInitialized()) {
    await initScrupleCrypto(chrome.runtime.getURL('vendor/scruple-sdk/wasm/scruple_sdk_wasm_bg.wasm'));
  }
}

const SIGN_MESSAGE_DOMAIN = 'scrumple-signmessage-v1';
const SIGN_MESSAGE_SCHEME = 'sqisign-r3-l1-message-v1';
const LEGACY_SIGN_MESSAGE_SCHEME = 'sqisign-r3-l1';

async function messageSigningDigest(message) {
  const bytes = new TextEncoder().encode(String(message ?? ''));
  const digestHex = await blake3DomainHash(SIGN_MESSAGE_DOMAIN, bytesToHex(bytes));
  return { digestHex, byteLength: bytes.length };
}

function getProvider(state) {
  if (state.rpcCookie) {
    return new ScrupleRpcClient({
      url: state.rpcUrl,
      cookieToken: state.rpcCookie.trim(),
      expectedNetwork: state.network,
    });
  }
  return new ScrupleElectrumClient({
    url: state.rpcUrl,
    transport: 'http',
    expectedNetwork: state.network,
  });
}

async function getChainPolicy(provider) {
  let dustFloor = DUST_FLOOR_GRAINS;
  let feeRatePerByte = MIN_RELAY_FEE_PER_BYTE;
  try {
    const info = await provider.getChainInfo();
    if (info?.dustFloor != null) dustFloor = BigInt(info.dustFloor);
    if (
      info?.minRelayFeePerByte != null &&
      BigInt(info.minRelayFeePerByte) >= BigInt(MIN_RELAY_FEE_PER_BYTE)
    ) {
      feeRatePerByte = BigInt(info.minRelayFeePerByte);
    }
  } catch {
    // Fall back to protocol minimums; the subsequent UTXO/broadcast call reports connectivity errors.
  }
  return { dustFloor, feeRatePerByte };
}

async function describeApprovalOutputs(network, outputs) {
  const described = [];
  let totalOut = 0n;
  for (const o of outputs) {
    const amount = BigInt(o.amount);
    totalOut += amount;
    let address = '';
    try {
      address = await formatAddressBech32m(network, o.addr_version, o.addr_hash);
    } catch {
      address = o.addr_hash;
    }
    described.push({
      address,
      amountXsl: formatXsl(amount),
      amountGrains: amount.toString(),
      addrVersion: o.addr_version,
    });
  }
  return { outputs: described, totalOut };
}

const VALID_NETWORKS = Object.keys(NETWORK_CONFIGS);

function defaultNetworkConfig(network) {
  return {
    rpcUrl: network === 'devnet' ? 'http://127.0.0.1:50001' : '',
    rpcCookie: '',
    vaultAddress: '',
    vaultDescriptor: null,
  };
}

function defaultNetworkConfigs() {
  return {
    devnet: defaultNetworkConfig('devnet'),
    testnet: defaultNetworkConfig('testnet'),
    mainnet: defaultNetworkConfig('mainnet'),
  };
}

const DEFAULT_STATE = {
  network: 'devnet',
  address: '',
  publicKeyHex: '',
  addrHashHex: '',
  vaultAddress: '',
  encryptedVault: null,
  rpcUrl: 'http://127.0.0.1:50001',
  rpcCookie: '',
  networkConfigs: defaultNetworkConfigs(),
  autoLockMinutes: 15,
  connectedOrigins: [],
};

const MIN_PASSPHRASE_LENGTH = 8;
const AUTO_LOCK_ALARM = 'scrumple-auto-lock';
const RPC_COOKIE_MASK = '••••••••';
const SQISIGN_SK_LEN = 270;

function assertPassphraseStrength(passphrase, label = 'Passphrase') {
  const pass = String(passphrase ?? '');
  if (pass.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`${label} must be at least ${MIN_PASSPHRASE_LENGTH} characters`);
  }
  if (new Set(pass).size < 3) {
    throw new Error(`${label} is too repetitive — use a less predictable passphrase`);
  }
}

function ensureAutoLockAlarm() {
  try {
    chrome.alarms?.create(AUTO_LOCK_ALARM, { periodInMinutes: 1 });
  } catch {
    // alarms unavailable in some test environments
  }
}

function clearAutoLockAlarm() {
  try {
    chrome.alarms?.clear(AUTO_LOCK_ALARM);
  } catch {
    // ignore
  }
}

try {
  chrome.storage?.session?.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' })?.catch?.(() => {});
} catch {
  // ignore unsupported session access-level API
}

// Ephemeral in-memory secret while unlocked (persisted only in chrome.storage.session for SW sleep)
let unlockedSecretKey = null; // Uint8Array
let unlockedMasterSeedHex = null; // string (used for SIP-0002 eCash HD derivation & encrypted slot key)
let lastActivityAt = 0;

// Cached per-network EcashWallet instances (cleared on lock/reset)
const ecashWalletCache = new Map();
const MAX_ECASH_TOKEN_LENGTH = 262144;
const MAX_ECASH_MEMO_LENGTH = 512;

function isLoopbackHostname(hostname) {
  const host = String(hostname || '').replace(/^\[|\]$/g, '').toLowerCase();
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

function isPrivateHostname(hostname) {
  const host = String(hostname || '').replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    return true;
  }
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const octets = m.slice(1).map(Number);
    if (octets.some((n) => n > 255)) return true;
    const [a, b] = octets;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  if (host.includes(':')) {
    return (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80')
    );
  }
  return false;
}

function normalizeMintUrl(rawUrl, { forToken = false } = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) throw new Error('Enter a mint gateway URL');
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const candidate = hasScheme
    ? trimmed
    : /^(127\.0\.0\.1|localhost|\[\:\:1\])(?::|\/|$)/i.test(trimmed)
      ? `http://${trimmed}`
      : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Invalid mint URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Mint URL must use http:// or https://');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Mint URL must not contain embedded credentials');
  }
  if (parsed.protocol === 'http:' && !isLoopbackHostname(parsed.hostname)) {
    throw new Error('Use https:// for remote mints (http:// is only allowed for loopback development mints)');
  }
  if (forToken) {
    if (parsed.protocol !== 'https:') {
      throw new Error('Token mint URLs must use https:// (join local mints explicitly first)');
    }
    if (isPrivateHostname(parsed.hostname)) {
      throw new Error('Token mint URL points to a private/loopback host — join that mint explicitly first');
    }
  }
  return candidate.replace(/\/+$/, '');
}

function normalizeFederationId(raw) {
  const id = String(raw ?? '').trim().toLowerCase();
  if (!/^[0-9a-f]{16,128}$/.test(id)) {
    throw new Error('Invalid federation ID');
  }
  return id;
}

function stripEcashUriPrefix(raw) {
  return String(raw || '')
    .trim()
    .replace(/^(scruple:\/\/ecash\/|scruple:ecash:|scruple:|ecash:|scash:)/i, '')
    .trim();
}

async function ecashStoragePass(network, masterSeedHex) {
  const contextHex = bytesToHex(
    new TextEncoder().encode(`scrumple-ecash-storage-v2:${network}:${masterSeedHex}`),
  );
  return blake3DomainHash('scrumple-ecash-storage-v2', contextHex);
}

async function legacyEcashStoragePass(masterSeedHex) {
  return blake3DomainHash('scrumple-ecash-storage-v1', masterSeedHex);
}

async function createEcashStorage(network, masterSeedHex, version = 2) {
  const pass =
    version === 1
      ? await legacyEcashStoragePass(masterSeedHex)
      : await ecashStoragePass(network, masterSeedHex);
  return new EncryptedStorageAdapter(
    new ChromeStorageAdapter(chrome.storage.local, `scrumple-ecash-${network}-`),
    pass,
  );
}

async function getEcashWalletForNetwork(network) {
  if (!unlockedSecretKey) throw new Error('Wallet is locked. Unlock it first.');
  if (!unlockedMasterSeedHex) {
    throw new Error('eCash requires a BIP-39 mnemonic-backed wallet (unlock again or import phrase)');
  }
  const net = VALID_NETWORKS.includes(network) ? network : 'devnet';
  const existing = ecashWalletCache.get(net);
  if (existing) return existing;
  const seed = unlockedMasterSeedHex;

  const initPromise = (async () => {
    const inner = new ChromeStorageAdapter(chrome.storage.local, `scrumple-ecash-${net}-`);
    const storage = await createEcashStorage(net, seed, 2);
    const raw = await inner.get('wallet');
    if (!raw) {
      return await EcashWallet.fromMasterSeed(seed, {
        network: net,
        storage,
        storageKey: 'wallet',
      });
    }
    try {
      const loaded = await EcashWallet.load({ network: net, storage, storageKey: 'wallet' });
      if (loaded) return loaded;
    } catch {
      // Attempt one-time migration from the v1 key derivation below.
    }
    const legacyStorage = await createEcashStorage(net, seed, 1);
    try {
      const legacy = await EcashWallet.load({
        network: net,
        storage: legacyStorage,
        storageKey: 'wallet',
      });
      if (legacy) {
        legacy.storage = storage;
        await legacy.save();
        return legacy;
      }
    } catch {
      // fall through to error
    }
    throw new Error('Failed to decrypt stored eCash wallet (corrupt data or wrong seed)');
  })();
  ecashWalletCache.set(net, initPromise);
  try {
    return await initPromise;
  } catch (err) {
    ecashWalletCache.delete(net);
    throw err;
  }
}

async function getEcashActivityAdapter(network) {
  if (!unlockedMasterSeedHex) return null;
  const pass = await ecashStoragePass(network, unlockedMasterSeedHex);
  return new EncryptedStorageAdapter(
    new ChromeStorageAdapter(chrome.storage.local, `scrumple-ecash-activity-${network}-`),
    pass,
  );
}

async function recordEcashActivity(network, entry) {
  const adapter = await getEcashActivityAdapter(network);
  const list = await getEcashActivity(network);
  const next = [
    { ...entry, timestamp: entry.timestamp || Math.floor(Date.now() / 1000) },
    ...list,
  ].slice(0, 40);
  if (adapter) {
    await adapter.set('activity', JSON.stringify(next));
  } else {
    await chrome.storage.local.set({ [`ecashActivity_${network}`]: next });
  }
  return next;
}

async function getEcashActivity(network) {
  const adapter = await getEcashActivityAdapter(network);
  if (adapter) {
    try {
      const raw = await adapter.get('activity');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fall back to legacy plaintext key
    }
  }
  const legacyKey = `ecashActivity_${network}`;
  const stored = await chrome.storage.local.get([legacyKey]);
  const legacy = Array.isArray(stored[legacyKey]) ? stored[legacyKey] : [];
  if (adapter && legacy.length > 0) {
    try {
      await adapter.set('activity', JSON.stringify(legacy));
      await chrome.storage.local.remove(legacyKey);
    } catch {
      // keep legacy if migration write fails
    }
  }
  return legacy;
}

// Pending user approval prompts: reqId -> { resolve, reject, windowId, meta }
const pendingApprovals = new Map();
// Unconfirmed spent outpoints keyed by network ("height:txIndex:outIndex") to avoid cross-network collisions
const pendingSpentByNetwork = new Map();
const PENDING_SPENT_STORAGE_KEY = 'pendingSpent_v1';
let pendingSpentHydrated = false;

function getPendingSpentSet(network) {
  const net = VALID_NETWORKS.includes(network) ? network : 'devnet';
  let set = pendingSpentByNetwork.get(net);
  if (!set) {
    set = new Set();
    pendingSpentByNetwork.set(net, set);
  }
  return set;
}

async function hydratePendingSpent() {
  if (pendingSpentHydrated) return;
  try {
    const stored = await chrome.storage.local.get([PENDING_SPENT_STORAGE_KEY]);
    const raw = stored[PENDING_SPENT_STORAGE_KEY];
    if (raw && typeof raw === 'object') {
      for (const net of VALID_NETWORKS) {
        const arr = raw[net];
        if (Array.isArray(arr)) {
          pendingSpentByNetwork.set(
            net,
            new Set(arr.filter((entry) => typeof entry === 'string' && entry.length > 0)),
          );
        }
      }
    }
  } catch {
    // ignore corrupt pending-spend state
  }
  pendingSpentHydrated = true;
}

async function persistPendingSpent() {
  const serialized = {};
  for (const [net, set] of pendingSpentByNetwork.entries()) {
    serialized[net] = [...set];
  }
  await chrome.storage.local.set({ [PENDING_SPENT_STORAGE_KEY]: serialized });
}

async function addPendingSpent(network, keys) {
  const set = getPendingSpentSet(network);
  for (const key of keys) set.add(key);
  await persistPendingSpent();
}

async function removePendingSpent(network, keys) {
  const set = getPendingSpentSet(network);
  for (const key of keys) set.delete(key);
  await persistPendingSpent();
}

async function clearPendingSpentStorage() {
  pendingSpentByNetwork.clear();
  pendingSpentHydrated = true;
  await chrome.storage.local.remove(PENDING_SPENT_STORAGE_KEY);
}

chrome.windows.onRemoved.addListener((windowId) => {
  for (const [reqId, entry] of pendingApprovals.entries()) {
    if (entry.windowId === windowId) {
      pendingApprovals.delete(reqId);
      entry.reject(new Error('User rejected the request'));
    }
  }
});

async function promptUserApproval(meta) {
  const reqId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    pendingApprovals.set(reqId, {
      resolve,
      reject,
      windowId: null,
      meta,
      createdAt: Date.now(),
    });
    chrome.windows.create(
      {
        url: chrome.runtime.getURL(`approve.html?reqId=${encodeURIComponent(reqId)}`),
        type: 'popup',
        width: 376,
        height: 490,
      },
      (win) => {
        const entry = pendingApprovals.get(reqId);
        if (!entry) return;
        if (chrome.runtime.lastError || !win) {
          pendingApprovals.delete(reqId);
          reject(new Error('Failed to open approval popup'));
          return;
        }
        entry.windowId = win.id;
      },
    );
  });
}

async function persistUnlockedSession() {
  if (!chrome.storage?.session) return;
  if (unlockedSecretKey) {
    await chrome.storage.session.set({
      unlockedSecretKeyHex: bytesToHex(unlockedSecretKey),
      unlockedMasterSeedHex: unlockedMasterSeedHex || '',
      lastActivityAt,
    });
    ensureAutoLockAlarm();
  } else {
    clearAutoLockAlarm();
    await chrome.storage.session.remove([
      'unlockedSecretKeyHex',
      'unlockedMasterSeedHex',
      'lastActivityAt',
    ]);
  }
}

async function hydrateUnlockedSession() {
  if (unlockedSecretKey || !chrome.storage?.session) return;
  try {
    const sess = await chrome.storage.session.get([
      'unlockedSecretKeyHex',
      'unlockedMasterSeedHex',
      'lastActivityAt',
    ]);
    if (sess.unlockedSecretKeyHex) {
      unlockedSecretKey = hexToBytes(sess.unlockedSecretKeyHex);
      unlockedMasterSeedHex = sess.unlockedMasterSeedHex || null;
      lastActivityAt = Number(sess.lastActivityAt || Date.now());
    }
  } catch {
    // ignore
  }
}

async function lockInMemory() {
  if (unlockedSecretKey) unlockedSecretKey.fill(0);
  unlockedSecretKey = null;
  unlockedMasterSeedHex = null;
  lastActivityAt = 0;
  ecashWalletCache.clear();
  clearAutoLockAlarm();
  await persistUnlockedSession();
}

async function checkAutoLock() {
  if (!unlockedSecretKey) return;
  const state = await getState();
  const rawMins = Number(state.autoLockMinutes ?? 15);
  const mins = Number.isFinite(rawMins) ? rawMins : 15;
  if (mins > 0 && lastActivityAt > 0 && Date.now() - lastActivityAt > mins * 60_000) {
    await lockInMemory();
  }
}

function touchActivity() {
  if (unlockedSecretKey) {
    lastActivityAt = Date.now();
    if (chrome.storage?.session) {
      chrome.storage.session.set({ lastActivityAt }).catch(() => {});
    }
    ensureAutoLockAlarm();
  }
}

if (chrome.alarms?.onAlarm) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name !== AUTO_LOCK_ALARM) return;
    (async () => {
      try {
        await hydrateUnlockedSession();
        await checkAutoLock();
      } catch (err) {
        console.error('[scrumple background] auto-lock alarm', err);
      }
    })();
  });
}

function normalizeNetworkConfigs(raw, fallbackNetwork, legacy) {
  const base = defaultNetworkConfigs();
  if (raw && typeof raw === 'object') {
    for (const net of VALID_NETWORKS) {
      if (raw[net] && typeof raw[net] === 'object') {
        base[net] = {
          rpcUrl: typeof raw[net].rpcUrl === 'string' ? raw[net].rpcUrl : base[net].rpcUrl,
          rpcCookie: typeof raw[net].rpcCookie === 'string' ? raw[net].rpcCookie : '',
          vaultAddress: typeof raw[net].vaultAddress === 'string' ? raw[net].vaultAddress : '',
          vaultDescriptor:
            raw[net].vaultDescriptor && typeof raw[net].vaultDescriptor === 'object'
              ? raw[net].vaultDescriptor
              : null,
        };
      }
    }
  } else if (legacy && VALID_NETWORKS.includes(fallbackNetwork)) {
    base[fallbackNetwork] = {
      rpcUrl: typeof legacy.rpcUrl === 'string' ? legacy.rpcUrl : base[fallbackNetwork].rpcUrl,
      rpcCookie: typeof legacy.rpcCookie === 'string' ? legacy.rpcCookie : '',
      vaultAddress: typeof legacy.vaultAddress === 'string' ? legacy.vaultAddress : '',
      vaultDescriptor: null,
    };
  }
  return base;
}

async function getState() {
  const stored = await chrome.storage.local.get(null);
  const network = VALID_NETWORKS.includes(stored.network) ? stored.network : DEFAULT_STATE.network;
  const networkConfigs = normalizeNetworkConfigs(stored.networkConfigs, network, stored);
  const activeCfg = networkConfigs[network] || defaultNetworkConfig(network);
  return {
    ...DEFAULT_STATE,
    ...stored,
    network,
    networkConfigs,
    rpcUrl: activeCfg.rpcUrl,
    rpcCookie: activeCfg.rpcCookie,
    vaultAddress: activeCfg.vaultAddress,
    vaultDescriptor: activeCfg.vaultDescriptor || null,
  };
}

function maskRpcCookie(value) {
  return typeof value === 'string' && value.length > 0 ? RPC_COOKIE_MASK : '';
}

function sanitizeStateForUi(state) {
  const networkConfigs = {};
  for (const net of VALID_NETWORKS) {
    const cfg = state.networkConfigs?.[net] || defaultNetworkConfig(net);
    networkConfigs[net] = {
      rpcUrl: cfg.rpcUrl || '',
      rpcCookie: maskRpcCookie(cfg.rpcCookie),
      vaultAddress: cfg.vaultAddress || '',
      vaultDescriptor: cfg.vaultDescriptor || null,
    };
  }
  return {
    network: state.network,
    address: state.address || '',
    publicKeyHex: state.publicKeyHex || '',
    addrHashHex: state.addrHashHex || '',
    vaultAddress: state.vaultAddress || '',
    vaultDescriptor: state.vaultDescriptor || null,
    rpcUrl: state.rpcUrl || '',
    rpcCookie: maskRpcCookie(state.rpcCookie),
    networkConfigs,
    autoLockMinutes: state.autoLockMinutes ?? 15,
    connectedOrigins: Array.isArray(state.connectedOrigins) ? [...state.connectedOrigins] : [],
  };
}

async function deriveByoeEntropyHex(byoeMode, byoeInput) {
  const mode = Number(byoeMode);
  const raw = String(byoeInput ?? '').trim();
  let normalized = '';
  if (mode === 0) {
    normalized = raw.replace(/\s+/g, '');
    if (!/^[1-6]+$/.test(normalized)) {
      throw new Error('Dice entropy may only contain digits 1–6');
    }
    if (normalized.length < 50) {
      throw new Error('Dice entropy requires at least 50 rolls (digits 1–6)');
    }
    if (new Set(normalized).size < 3) {
      throw new Error('Dice entropy is too repetitive — use at least 3 distinct faces');
    }
  } else if (mode === 1) {
    normalized = raw.replace(/\s+/g, '').toUpperCase();
    if (!/^[HT]+$/.test(normalized)) {
      throw new Error('Coin entropy may only contain H and T');
    }
    if (normalized.length < 128) {
      throw new Error('Coin flip entropy requires at least 128 flips (H/T)');
    }
    const heads = (normalized.match(/H/g) || []).length;
    const tails = normalized.length - heads;
    if (heads < 16 || tails < 16) {
      throw new Error('Coin entropy is too biased — use a balanced mix of H and T');
    }
  } else if (mode === 2) {
    normalized = raw.replace(/\s+/g, '').toLowerCase();
    if (!/^[0-9a-f]+$/.test(normalized) || normalized.length < 64) {
      throw new Error('Hex entropy requires at least 64 hex characters (0–9, a–f)');
    }
    if (new Set(normalized).size < 8) {
      throw new Error('Hex entropy is too repetitive — use at least 8 distinct hex characters');
    }
  } else if (mode === 3) {
    if (raw.length < 48) {
      throw new Error('Custom entropy text requires at least 48 characters');
    }
    const nonSpace = raw.replace(/\s+/g, '');
    if (new Set(nonSpace).size < 12) {
      throw new Error('Custom entropy text is too repetitive — use at least 12 distinct characters');
    }
    normalized = raw;
  } else {
    throw new Error('Unsupported BYOE entropy mode');
  }
  const inputHex = bytesToHex(new TextEncoder().encode(`mode=${mode}:${normalized}`));
  return blake3DomainHash('scruple-byoe-v1', inputHex);
}

function parseXslInput(raw) {
  let s = String(raw ?? '').trim();
  if (s.startsWith('.')) s = `0${s}`;
  else if (s.startsWith('-.')) s = `-0${s.slice(1)}`;
  return parseXsl(s);
}

function validateRpcUrl(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('RPC / Electrum URL must be a valid http:// or https:// URL');
  }
  if (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') {
    throw new Error('Only http:// or https:// URLs are supported (paste the HTTPS base URL, not wss://)');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('RPC / Electrum URL must use http:// or https://');
  }
  return trimmed.replace(/\/+$/, '');
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const APPROVAL_TTL_MS = 5 * 60_000;

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}

async function resolveSenderOrigin(sender) {
  const explicitOrigin = typeof sender?.origin === 'string' ? sender.origin : '';
  if (explicitOrigin && explicitOrigin !== 'null') {
    return { key: explicitOrigin, display: explicitOrigin };
  }
  const rawUrl = typeof sender?.url === 'string' ? sender.url : '';
  if (!rawUrl) return { key: '', display: 'unknown origin' };
  try {
    const parsed = new URL(rawUrl);
    if (parsed.origin && parsed.origin !== 'null') {
      return { key: parsed.origin, display: parsed.origin };
    }
  } catch {
    // fall back to opaque URL-derived identity
  }
  let hash = '';
  try {
    hash = await sha256Hex(rawUrl);
  } catch {
    hash = rawUrl.slice(0, 64);
  }
  const shortUrl = rawUrl.length > 120 ? `${rawUrl.slice(0, 111)}…` : rawUrl;
  return {
    key: `opaque:${hash}`,
    display: `opaque origin (${shortUrl})`,
  };
}

function assertSenderIsExtensionPage(sender) {
  const extOrigin = `chrome-extension://${chrome.runtime.id}/`;
  const url = sender?.url || '';
  if (sender?.id !== chrome.runtime.id || !url.startsWith(extOrigin)) {
    throw new Error('Unauthorized message sender');
  }
}

async function fetchStatusInfo(state) {
  let lastError = '';
  if (state.rpcUrl) {
    try {
      const provider = getProvider(state);
      const info = await provider.getChainInfo();
      return {
        online: true,
        mode: state.rpcCookie ? 'node-rpc' : 'electrum',
        network: info.network,
        networkMismatch: info.network !== state.network,
        expectedNetwork: state.network,
        info: {
          network: info.network,
          height: info.height,
          tip_height: info.height,
          bestBlockHash: info.bestBlockHash,
          mempoolCount: info.mempoolCount,
          coinbaseMaturity: info.coinbaseMaturity,
          dustFloor: info.dustFloor != null ? info.dustFloor.toString() : undefined,
          minRelayFeePerByte:
            info.minRelayFeePerByte != null ? info.minRelayFeePerByte.toString() : undefined,
        },
      };
    } catch (err) {
      const msg = err?.message || '';
      lastError = msg;
      if (/network mismatch/i.test(msg) || /expected\s+\w+.*got\s+\w+/i.test(msg)) {
        return {
          online: true,
          mode: state.rpcCookie ? 'node-rpc' : 'electrum',
          network: null,
          networkMismatch: true,
          expectedNetwork: state.network,
          error: msg,
          info: null,
        };
      }
      if (!state.rpcCookie) {
        try {
          const base = state.rpcUrl.replace(/\/+$/, '');
          const healthRes = await fetchWithTimeout(`${base}/health`, 5000);
          if (healthRes.ok) {
            const health = await healthRes.json();
            if (health?.status === 'ok') {
              const serverNet = health.network || null;
              const networkMismatch = Boolean(serverNet && serverNet !== state.network);
              return {
                online: false,
                healthOnly: true,
                mode: 'electrum',
                network: serverNet,
                networkMismatch,
                expectedNetwork: state.network,
                error: msg ? `Health OK, but JSON-RPC failed: ${msg}` : 'Health OK, but JSON-RPC endpoint failed',
                info: health,
              };
            }
          }
        } catch {
          // fall through
        }
      }
    }
  }
  if (state.network === 'devnet') {
    try {
      const res = await fetchWithTimeout('http://127.0.0.1:3080/api/status', 1500);
      if (res.ok) {
        const data = await res.json();
        if (data.node?.online) {
          return {
            online: true,
            mode: 'read-only',
            network: 'devnet',
            networkMismatch: false,
            expectedNetwork: state.network,
            info: data.node,
          };
        }
      }
    } catch {
      // ignore
    }
  }
  return {
    online: false,
    mode: null,
    network: null,
    networkMismatch: false,
    expectedNetwork: state.network,
    error: lastError || undefined,
    info: null,
  };
}

async function broadcastEvent(event, payload) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id != null) {
      chrome.tabs.sendMessage(tab.id, { type: 'scruple_event', event, payload }).catch(() => {});
    }
  }
}

async function buildAndStoreVault({ mnemonic, passphrase, network }) {
  assertPassphraseStrength(passphrase, 'Passphrase');
  const { masterSeedHex } = await mnemonicToSeed(mnemonic);
  const kp = await deriveHdKey(masterSeedHex, 0);

  const address = await formatAddressBech32m(network, 1, kp.addrHashHex);
  const plainJson = JSON.stringify({
    mnemonic: mnemonic.trim(),
    secretKeyHex: kp.secretKeyHex,
    masterSeedHex,
  });
  const encryptedVault = await encryptWalletEnvelope(plainJson, passphrase);

  unlockedSecretKey = hexToBytes(kp.secretKeyHex);
  unlockedMasterSeedHex = masterSeedHex;
  lastActivityAt = Date.now();
  ecashWalletCache.clear();
  await persistUnlockedSession();

  const current = await getState();
  const networkConfigs = { ...current.networkConfigs };
  for (const net of VALID_NETWORKS) {
    networkConfigs[net] = {
      ...(networkConfigs[net] || defaultNetworkConfig(net)),
      vaultAddress: '',
      vaultDescriptor: null,
    };
  }
  const next = {
    network,
    address,
    publicKeyHex: kp.pubkeyHex,
    addrHashHex: kp.addrHashHex,
    vaultAddress: '',
    networkConfigs,
    encryptedVault,
    connectedOrigins: [],
  };
  await chrome.storage.local.set(next);
  await broadcastEvent('accountsChanged', [address]);
  return next;
}

async function handleInpageRpc({ origin, originDisplay, method, params }) {
  const state = await getState();

  if (method === 'scruple_getNetwork') {
    return { network: state.network };
  }

  if (method === 'scruple_connect' || method === 'scruple_getAddress') {
    if (!state.address) {
      throw new Error('No Scruple wallet configured. Open the Scruple Wallet popup to set up.');
    }
    const isRemembered = Boolean(origin && state.connectedOrigins.includes(origin));
    if (!isRemembered) {
      const decision = await promptUserApproval({
        kind: 'CONNECT',
        origin: originDisplay || origin || 'unknown',
        method,
        address: state.address,
        network: state.network,
      });
      if (!decision.approved) {
        throw new Error('User rejected connection request');
      }
      if (decision.remember && origin && !state.connectedOrigins.includes(origin)) {
        const updated = [...state.connectedOrigins, origin];
        await chrome.storage.local.set({ connectedOrigins: updated });
      }
    }
    return {
      address: state.address,
      network: state.network,
      kind: 'single-sig',
    };
  }

  if (method === 'scruple_getPublicKey') {
    if (!state.publicKeyHex) {
      throw new Error('No SQIsign keypair in wallet. Open popup to create or import.');
    }
    const isRemembered = Boolean(origin && state.connectedOrigins.includes(origin));
    if (!isRemembered) {
      const decision = await promptUserApproval({
        kind: 'PUBLIC_KEY',
        origin: originDisplay || origin || 'unknown',
        method,
        address: state.address,
        network: state.network,
      });
      if (!decision.approved) {
        throw new Error('User rejected public key request');
      }
      if (decision.remember && origin && !state.connectedOrigins.includes(origin)) {
        await chrome.storage.local.set({ connectedOrigins: [...state.connectedOrigins, origin] });
      }
    }
    return { publicKey: state.publicKeyHex, address: state.address, network: state.network };
  }

  if (method === 'scruple_signMessage') {
    if (!state.encryptedVault) {
      throw new Error('No wallet configured. Open Scruple Wallet popup to create or import.');
    }
    if (!unlockedSecretKey) {
      throw new Error('Wallet is locked. Open Scruple Wallet popup and unlock with your passphrase.');
    }
    const msgStr =
      typeof params?.message === 'string' ? params.message : JSON.stringify(params?.message ?? '');
    const decision = await promptUserApproval({
      kind: 'SIGN_MESSAGE',
      origin: originDisplay || origin || 'unknown',
      method,
      address: state.address,
      network: state.network,
      message: msgStr,
    });
    if (!decision.approved) {
      throw new Error('User rejected signature request');
    }
    if (!unlockedSecretKey) {
      throw new Error('Wallet was locked while waiting for approval.');
    }
    const { digestHex } = await messageSigningDigest(msgStr);
    const sigHex = await sqisignSign(bytesToHex(unlockedSecretKey), digestHex);
    return {
      address: state.address,
      publicKey: state.publicKeyHex,
      signature: sigHex,
      scheme: SIGN_MESSAGE_SCHEME,
      messageDigest: digestHex,
    };
  }

  if (method === 'scruple_getNodeInfo') {
    const isRemembered = Boolean(origin && state.connectedOrigins.includes(origin));
    if (!isRemembered) {
      const decision = await promptUserApproval({
        kind: 'NODE_INFO',
        origin: originDisplay || origin || 'unknown',
        method,
        address: state.address,
        network: state.network,
      });
      if (!decision.approved) {
        throw new Error('User rejected node info request');
      }
      if (decision.remember && origin && !state.connectedOrigins.includes(origin)) {
        await chrome.storage.local.set({ connectedOrigins: [...state.connectedOrigins, origin] });
      }
    }
    const status = await fetchStatusInfo(state);
    if (!status.online) throw new Error(status.error || 'Node RPC unreachable');
    if (status.networkMismatch) {
      throw new Error(status.error || `Node network mismatch (expected ${state.network})`);
    }
    return status.info;
  }

  throw new Error(`Unsupported window.scruple method: ${method}`);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (sender?.id !== chrome.runtime.id) {
        throw new Error('Unauthorized sender');
      }
      await ensureCrypto();
      await hydrateUnlockedSession();
      await checkAutoLock();
      await hydratePendingSpent();

      if (msg?.type === 'scruple_rpc') {
        const originInfo = await resolveSenderOrigin(sender);
        const result = await handleInpageRpc({
          origin: originInfo.key,
          originDisplay: originInfo.display,
          method: msg.method,
          params: msg.params,
        });
        touchActivity();
        sendResponse({ ok: true, result });
        return;
      }

      assertSenderIsExtensionPage(sender);

      if (msg?.type === 'approve_getRequest') {
        const entry = pendingApprovals.get(msg.reqId);
        if (!entry) throw new Error('Approval request not found or expired');
        if (Date.now() - entry.createdAt > APPROVAL_TTL_MS) {
          pendingApprovals.delete(msg.reqId);
          entry.reject(new Error('Approval request expired'));
          throw new Error('Approval request expired');
        }
        sendResponse({ ok: true, request: entry.meta });
        return;
      }

      if (msg?.type === 'approve_resolve') {
        const entry = pendingApprovals.get(msg.reqId);
        if (entry) {
          pendingApprovals.delete(msg.reqId);
          if (Date.now() - entry.createdAt > APPROVAL_TTL_MS) {
            entry.reject(new Error('Approval request expired'));
          } else {
            entry.resolve({ approved: Boolean(msg.approved), remember: Boolean(msg.remember) });
          }
        }
        sendResponse({ ok: true });
        return;
      }

      if (msg?.type === 'popup_signProof') {
        const state = await getState();
        if (!state.encryptedVault) throw new Error('No wallet configured');
        if (!unlockedSecretKey) throw new Error('Wallet is locked. Unlock it first.');
        const message = typeof msg.message === 'string' ? msg.message : '';
        if (!message) throw new Error('Enter a message to sign');
        const { digestHex } = await messageSigningDigest(message);
        const sigHex = await sqisignSign(bytesToHex(unlockedSecretKey), digestHex);
        touchActivity();
        sendResponse({
          ok: true,
          proof: {
            scheme: SIGN_MESSAGE_SCHEME,
            address: state.address,
            network: state.network,
            publicKey: state.publicKeyHex,
            message,
            messageDigest: digestHex,
            signature: sigHex,
          },
        });
        return;
      }

      if (msg?.type === 'popup_verifyProof') {
        const p = msg.proof || {};
        const hexRe = /^[0-9a-fA-F]+$/;
        const result = { ok: true, valid: false, addressMatches: false, signatureValid: false, reason: '' };
        if (
          typeof p.address !== 'string' ||
          typeof p.publicKey !== 'string' ||
          typeof p.message !== 'string' ||
          typeof p.signature !== 'string'
        ) {
          result.reason = 'Proof must include address, publicKey, message, and signature';
          sendResponse(result);
          return;
        }
        if (!hexRe.test(p.publicKey) || p.publicKey.length !== 166) {
          result.reason = 'publicKey must be 83 bytes (166 hex chars)';
          sendResponse(result);
          return;
        }
        if (!hexRe.test(p.signature) || p.signature.length !== 352) {
          result.reason = 'signature must be 176 bytes (352 hex chars)';
          sendResponse(result);
          return;
        }
        const hashHex = await addressHashFromPubkey(p.publicKey);
        const claimed = p.address.trim().toLowerCase();
        for (const net of Object.keys(NETWORK_CONFIGS)) {
          if ((await formatAddressBech32m(net, 1, hashHex)) === claimed) {
            result.addressMatches = true;
            result.network = net;
            break;
          }
        }
        const scheme = typeof p.scheme === 'string' && p.scheme ? p.scheme : LEGACY_SIGN_MESSAGE_SCHEME;
        result.scheme = scheme;
        let verifyMessageHex;
        if (scheme === SIGN_MESSAGE_SCHEME) {
          const { digestHex } = await messageSigningDigest(p.message);
          if (
            typeof p.messageDigest === 'string' &&
            p.messageDigest.toLowerCase() !== digestHex
          ) {
            result.reason = 'messageDigest does not match message bytes';
            sendResponse(result);
            return;
          }
          verifyMessageHex = digestHex;
        } else if (scheme === LEGACY_SIGN_MESSAGE_SCHEME) {
          verifyMessageHex = bytesToHex(new TextEncoder().encode(p.message));
        } else {
          result.reason = `Unsupported proof scheme: ${scheme}`;
          sendResponse(result);
          return;
        }
        result.signatureValid = await sqisignVerify(
          p.publicKey,
          verifyMessageHex,
          p.signature,
        );
        result.valid = result.addressMatches && result.signatureValid;
        if (!result.addressMatches) result.reason = 'Public key does not hash to the claimed address';
        else if (!result.signatureValid) result.reason = 'SQIsign signature does not verify for this message';
        sendResponse(result);
        return;
      }

      if (msg?.type === 'popup_getBalance') {
        const state = await getState();
        if (!state.addrHashHex) {
          sendResponse({ ok: false, error: 'No wallet configured' });
          return;
        }
        if (!state.rpcUrl) {
          sendResponse({
            ok: false,
            error: `No Electrum / RPC URL configured for ${state.network} (set it in Settings)`,
          });
          return;
        }
        const pendingSpent = getPendingSpentSet(state.network);
        const provider = getProvider(state);
        const items = await provider.getUtxos([state.addrHashHex]);
        let spendable = 0n;
        let immature = 0n;
        let spendableCount = 0;
        let immatureCount = 0;
        let pendingCount = 0;
        for (const u of items) {
          if (u.spentInMempool || pendingSpent.has(outpointKey(u.outpoint))) {
            pendingCount += 1;
            continue;
          }
          if (u.mature) {
            spendable += u.amount;
            spendableCount += 1;
          } else {
            immature += u.amount;
            immatureCount += 1;
          }
        }
        sendResponse({
          ok: true,
          spendableGrains: spendable.toString(),
          spendableXsl: formatXsl(spendable),
          immatureGrains: immature.toString(),
          immatureXsl: formatXsl(immature),
          spendableCount,
          immatureCount,
          pendingCount,
        });
        return;
      }

      if (msg?.type === 'popup_getHistory') {
        const state = await getState();
        if (!state.addrHashHex) {
          sendResponse({ ok: false, error: 'No wallet configured' });
          return;
        }
        if (!state.rpcUrl) {
          sendResponse({
            ok: false,
            error: `No Electrum / RPC URL configured for ${state.network}`,
          });
          return;
        }
        const provider = getProvider(state);
        const limit = Math.min(50, Math.max(1, Number(msg.limit || 20)));
        const rows = await provider.getAddressHistory([state.addrHashHex], { limit });
        const items = rows.map((row) => {
          const delta = typeof row.netDelta === 'bigint' ? row.netDelta : BigInt(row.netDelta || 0);
          const absDelta = delta < 0n ? -delta : delta;
          const fee = row.fee != null ? (typeof row.fee === 'bigint' ? row.fee : BigInt(row.fee)) : null;
          return {
            txid: row.txid,
            height: row.height ?? null,
            timestamp: row.timestamp ?? null,
            confirmed: Boolean(row.confirmed),
            direction: delta >= 0n ? 'in' : 'out',
            netDeltaGrains: delta.toString(),
            amountXsl: formatXsl(absDelta),
            feeXsl: fee != null ? formatXsl(fee) : null,
          };
        });
        sendResponse({ ok: true, network: state.network, items });
        return;
      }

      if (msg?.type === 'popup_send') {
        const state = await getState();
        if (!state.encryptedVault || !unlockedSecretKey) {
          sendResponse({ ok: false, error: 'Wallet is locked' });
          return;
        }
        touchActivity();
        if (!state.rpcUrl) {
          sendResponse({
            ok: false,
            error: `No Electrum / RPC URL configured for ${state.network} (set it in Settings)`,
          });
          return;
        }
        const pendingSpent = getPendingSpentSet(state.network);
        const toAddr = String(msg.to || '').trim();
        let dest;
        try {
          dest = await parseAddress(toAddr, state.network);
        } catch (err) {
          sendResponse({ ok: false, error: err?.message || `Invalid ${state.network} address` });
          return;
        }
        const sendMax = Boolean(msg.sendMax);
        const provider = getProvider(state);
        const policy = await getChainPolicy(provider);
        const utxos = (await provider.getUtxos([state.addrHashHex])).filter(
          (u) =>
            u.mature &&
            !u.spentInMempool &&
            u.addrVersion === 1 &&
            !pendingSpent.has(outpointKey(u.outpoint)),
        );
        if (utxos.length === 0) {
          sendResponse({ ok: false, error: 'No spendable UTXOs available' });
          return;
        }
        let selected;
        let sendAmount;
        let feeGrains;
        let changeGrains = 0n;
        if (sendMax) {
          selected = utxos;
          if (selected.length > MAX_TX_IO) {
            sendResponse({ ok: false, error: `Too many UTXOs (max ${MAX_TX_IO})` });
            return;
          }
          const totalAvailable = selected.reduce((acc, u) => acc + u.amount, 0n);
          let amount = totalAvailable;
          let estFee = 0n;
          for (let i = 0; i < 8; i++) {
            const estBytes = estimateSingleSigTxBytes(selected, [{ amount }]);
            if (estBytes > MAX_TX_SIZE) {
              sendResponse({ ok: false, error: `Transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)` });
              return;
            }
            const fee = BigInt(estBytes) * policy.feeRatePerByte;
            const nextAmount = totalAvailable - fee;
            estFee = fee;
            if (nextAmount === amount) break;
            amount = nextAmount;
            if (amount <= 0n) break;
          }
          const finalBytes = estimateSingleSigTxBytes(selected, [
            { amount: amount > 0n ? amount : 0n },
          ]);
          if (finalBytes > MAX_TX_SIZE) {
            sendResponse({ ok: false, error: `Transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)` });
            return;
          }
          estFee = BigInt(finalBytes) * policy.feeRatePerByte;
          sendAmount = totalAvailable - estFee;
          feeGrains = estFee;
          if (sendAmount < policy.dustFloor) {
            sendResponse({
              ok: false,
              error: `Insufficient funds after fee (need at least ${formatXsl(policy.dustFloor)} XSL)`,
            });
            return;
          }
        } else {
          const targetAmount = parseXslInput(msg.amountXsl);
          const sel = selectCoins({
            utxos,
            recipients: [{ amount: targetAmount }],
            feeRatePerByte: policy.feeRatePerByte,
            dustFloor: policy.dustFloor,
          });
          selected = sel.selected;
          if (selected.length > MAX_TX_IO) {
            sendResponse({ ok: false, error: `Too many UTXOs (max ${MAX_TX_IO})` });
            return;
          }
          sendAmount = targetAmount;
          feeGrains = sel.feeGrains;
          changeGrains = sel.changeGrains;
        }

        const selectedKeys = selected.map((u) => outpointKey(u.outpoint));
        await addPendingSpent(state.network, selectedKeys);
        let broadcasted = false;
        try {
          const decision = await promptUserApproval({
            kind: 'SEND',
            origin: 'Scrumple Wallet',
            network: state.network,
            to: toAddr,
            amountXsl: formatXsl(sendAmount),
            feeXsl: formatXsl(feeGrains),
            totalXsl: formatXsl(sendAmount + feeGrains),
            sendMax,
          });
          if (!decision?.approved) {
            sendResponse({ ok: false, error: 'Transaction cancelled' });
            return;
          }
          if (!unlockedSecretKey) {
            sendResponse({ ok: false, error: 'Wallet was locked while waiting for approval' });
            return;
          }
          touchActivity();
          const outputs = [{ addrVersion: dest.version, addrHashHex: dest.addrHashHex, amount: sendAmount }];
          if (!sendMax && changeGrains > 0n) {
            outputs.push({ addrVersion: 1, addrHashHex: state.addrHashHex, amount: changeGrains });
          }
          const secretKeyHex = bytesToHex(unlockedSecretKey);
          const signed = await buildAndSignTx(
            selected.map((u) => ({
              outpoint: u.outpoint,
              txidHex: u.txid,
              amount: u.amount,
              addrVersion: u.addrVersion,
              addrHashHex: u.addrHashHex,
              isCoinbase: Boolean(u.isCoinbase),
              pubkeyHex: state.publicKeyHex,
              secretKeyHex,
            })),
            outputs,
          );
          const res = await provider.broadcastTransaction(signed.txHex, {
            fastFluff: msg.fastFluff !== false,
          });
          broadcasted = true;
          sendResponse({
            ok: true,
            txid: (typeof res === 'string' ? res : res?.txid) || signed.txid,
            fee: res?.fee ?? Number(signed.feeGrains),
            bytes: res?.bytes ?? signed.sizeBytes,
            amountXsl: formatXsl(sendAmount),
            feeXsl: formatXsl(signed.feeGrains),
          });
          return;
        } finally {
          if (!broadcasted) {
            await removePendingSpent(state.network, selectedKeys);
          }
        }
      }

      if (msg?.type === 'popup_getState') {
        const state = await getState();
        const status = await fetchStatusInfo(state);
        sendResponse({
          ok: true,
          hasVault: Boolean(state.encryptedVault),
          unlocked: Boolean(unlockedSecretKey),
          state: sanitizeStateForUi(state),
          nodeStatus: status,
        });
        return;
      }

      if (msg?.type === 'popup_createWallet') {
        const state = await getState();
        const network = VALID_NETWORKS.includes(msg.network) ? msg.network : state.network;
        let mnemonic;
        if (msg.byoeMode !== null && msg.byoeMode !== undefined && msg.byoeMode !== '') {
          const entropyHex = await deriveByoeEntropyHex(msg.byoeMode, msg.byoeInput);
          mnemonic = await entropyToMnemonic(entropyHex);
        } else {
          mnemonic = await generateMnemonic();
        }
        const next = await buildAndStoreVault({
          mnemonic,
          passphrase: msg.passphrase,
          network,
        });
        sendResponse({
          ok: true,
          mnemonic,
          state: sanitizeStateForUi({ ...state, ...next }),
        });
        return;
      }

      if (msg?.type === 'popup_importMnemonic') {
        const state = await getState();
        const network = VALID_NETWORKS.includes(msg.network) ? msg.network : state.network;
        const phrase = String(msg.mnemonic || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const wordCount = phrase ? phrase.split(' ').length : 0;
        if (wordCount !== 24) {
          throw new Error(`Expected 24 BIP-39 words, got ${wordCount}`);
        }
        const valid = await validateMnemonic(phrase);
        if (!valid) {
          throw new Error('Invalid BIP-39 recovery phrase (check spelling and word order)');
        }
        const next = await buildAndStoreVault({
          mnemonic: phrase,
          passphrase: msg.passphrase,
          network,
        });
        sendResponse({
          ok: true,
          state: sanitizeStateForUi({ ...state, ...next }),
        });
        return;
      }

      if (msg?.type === 'popup_importWalletJson') {
        const state = await getState();
        const network = VALID_NETWORKS.includes(msg.network) ? msg.network : state.network;
        assertPassphraseStrength(msg.newPassphrase, 'New vault passphrase');
        let envelope;
        try {
          envelope = JSON.parse(msg.walletJsonText || '');
        } catch {
          throw new Error('Invalid wallet.json file');
        }

        let walletObj;
        if (envelope.encrypted) {
          if (!msg.filePassphrase) {
            throw new Error('This wallet.json is encrypted — enter its file passphrase');
          }
          const plainJsonStr = await decryptWalletEnvelope(msg.walletJsonText, msg.filePassphrase);
          walletObj = JSON.parse(plainJsonStr);
        } else if (envelope.encrypted === false) {
          const plainJsonStr = await parsePlaintextWalletEnvelope(msg.walletJsonText);
          walletObj = JSON.parse(plainJsonStr);
        } else {
          walletObj = envelope.wallet || envelope;
        }

        const key0 = walletObj?.keys?.[0];
        if (!key0?.pubkey_hex || !key0?.secret_key_hex) {
          throw new Error('wallet.json does not contain a valid SQIsign key entry');
        }
        if (!/^[0-9a-fA-F]+$/.test(key0.pubkey_hex) || key0.pubkey_hex.length !== SQISIGN_PK_LEN * 2) {
          throw new Error('wallet.json pubkey_hex must be 83 bytes (166 hex chars)');
        }
        if (
          !/^[0-9a-fA-F]+$/.test(key0.secret_key_hex) ||
          key0.secret_key_hex.length !== SQISIGN_SK_LEN * 2
        ) {
          throw new Error(`wallet.json secret_key_hex must be ${SQISIGN_SK_LEN} bytes (${SQISIGN_SK_LEN * 2} hex chars)`);
        }

        const derivedHashHex = await addressHashFromPubkey(key0.pubkey_hex);
        if (key0.addr_hash_hex && key0.addr_hash_hex.toLowerCase() !== derivedHashHex.toLowerCase()) {
          throw new Error('wallet.json addr_hash_hex does not match pubkey_hex');
        }
        const addrHashHex = derivedHashHex;

        let mnemonic = '';
        let computedMasterSeedHex = null;
        if (walletObj.mnemonic_entropy_hex !== undefined && walletObj.mnemonic_entropy_hex !== null) {
          if (
            typeof walletObj.mnemonic_entropy_hex !== 'string' ||
            !/^[0-9a-fA-F]{64}$/.test(walletObj.mnemonic_entropy_hex)
          ) {
            throw new Error('wallet.json mnemonic_entropy_hex must be 32 bytes (64 hex chars)');
          }
          mnemonic = await entropyToMnemonic(walletObj.mnemonic_entropy_hex);
          computedMasterSeedHex = (await mnemonicToSeed(mnemonic)).masterSeedHex;
        }
        let providedMasterSeedHex = null;
        if (walletObj.master_seed_hex !== undefined && walletObj.master_seed_hex !== null) {
          if (
            typeof walletObj.master_seed_hex !== 'string' ||
            !/^[0-9a-fA-F]{128}$/.test(walletObj.master_seed_hex)
          ) {
            throw new Error('wallet.json master_seed_hex must be 64 bytes (128 hex chars)');
          }
          providedMasterSeedHex = walletObj.master_seed_hex.toLowerCase();
          if (
            computedMasterSeedHex &&
            computedMasterSeedHex.toLowerCase() !== providedMasterSeedHex
          ) {
            throw new Error('wallet.json master_seed_hex does not match its mnemonic');
          }
        }
        const masterSeedHex = computedMasterSeedHex || providedMasterSeedHex || null;

        const address = await formatAddressBech32m(network, 1, addrHashHex);
        const plainJson = JSON.stringify({
          mnemonic,
          secretKeyHex: key0.secret_key_hex.toLowerCase(),
          masterSeedHex: masterSeedHex || '',
        });
        const encryptedVault = await encryptWalletEnvelope(plainJson, msg.newPassphrase);

        unlockedSecretKey = hexToBytes(key0.secret_key_hex);
        unlockedMasterSeedHex = masterSeedHex;
        lastActivityAt = Date.now();
        ecashWalletCache.clear();
        await persistUnlockedSession();

        const networkConfigs = { ...state.networkConfigs };
        for (const net of VALID_NETWORKS) {
          networkConfigs[net] = {
            ...(networkConfigs[net] || defaultNetworkConfig(net)),
            vaultAddress: '',
            vaultDescriptor: null,
          };
        }
        const next = {
          network,
          address,
          publicKeyHex: key0.pubkey_hex,
          addrHashHex,
          vaultAddress: '',
          networkConfigs,
          encryptedVault,
          connectedOrigins: [],
        };
        await chrome.storage.local.set(next);
        await broadcastEvent('accountsChanged', [address]);
        sendResponse({
          ok: true,
          state: sanitizeStateForUi({ ...state, ...next }),
        });
        return;
      }

      if (msg?.type === 'popup_exportWalletJson') {
        const state = await getState();
        if (!state.encryptedVault) throw new Error('No vault found');
        const pass = String(msg.passphrase || '');
        if (!pass) throw new Error('Enter your vault passphrase');
        const plainVaultStr = await decryptWalletEnvelope(state.encryptedVault, pass);
        const payload = JSON.parse(plainVaultStr);
        let entropyHex;
        let masterSeedHex =
          typeof payload.masterSeedHex === 'string' &&
          /^[0-9a-fA-F]{128}$/.test(payload.masterSeedHex)
            ? payload.masterSeedHex.toLowerCase()
            : undefined;
        if (payload.mnemonic) {
          const seed = await mnemonicToSeed(payload.mnemonic);
          entropyHex = seed.entropyHex;
          masterSeedHex = seed.masterSeedHex;
        }
        if (
          typeof payload.secretKeyHex !== 'string' ||
          !/^[0-9a-fA-F]+$/.test(payload.secretKeyHex) ||
          payload.secretKeyHex.length !== SQISIGN_SK_LEN * 2
        ) {
          throw new Error('Stored vault has an invalid secret key');
        }
        const exportObj = {
          ...(masterSeedHex ? { master_seed_hex: masterSeedHex } : {}),
          ...(entropyHex ? { mnemonic_entropy_hex: entropyHex } : {}),
          next_index: 1,
          next_receive_index: 1,
          next_change_index: 0,
          keys: [
            {
              address: state.address,
              addr_hash_hex: state.addrHashHex,
              pubkey_hex: state.publicKeyHex,
              secret_key_hex: payload.secretKeyHex,
              hd_index: 0,
              label: 'scrumple-primary',
            },
          ],
        };
        const envelopeJson = await encryptWalletEnvelope(JSON.stringify(exportObj), pass);
        touchActivity();
        sendResponse({
          ok: true,
          filename: `scrumple-wallet-${state.network}.json`,
          walletJson: envelopeJson,
        });
        return;
      }

      if (msg?.type === 'popup_unlock') {
        const state = await getState();
        if (!state.encryptedVault) throw new Error('No vault found');
        const plainJson = await decryptWalletEnvelope(state.encryptedVault, msg.passphrase || '');
        const payload = JSON.parse(plainJson);
        if (
          typeof payload.secretKeyHex !== 'string' ||
          !/^[0-9a-fA-F]+$/.test(payload.secretKeyHex) ||
          payload.secretKeyHex.length !== SQISIGN_SK_LEN * 2
        ) {
          throw new Error('Vault secret key is invalid or corrupt');
        }
        unlockedSecretKey = hexToBytes(payload.secretKeyHex);
        if (
          typeof payload.masterSeedHex === 'string' &&
          /^[0-9a-fA-F]{128}$/.test(payload.masterSeedHex)
        ) {
          unlockedMasterSeedHex = payload.masterSeedHex.toLowerCase();
        } else if (payload.mnemonic) {
          unlockedMasterSeedHex = (await mnemonicToSeed(payload.mnemonic)).masterSeedHex;
        } else {
          unlockedMasterSeedHex = null;
        }
        lastActivityAt = Date.now();
        ecashWalletCache.clear();
        await persistUnlockedSession();
        sendResponse({ ok: true });
        return;
      }

      if (msg?.type === 'popup_lock') {
        await lockInMemory();
        sendResponse({ ok: true });
        return;
      }

      if (msg?.type === 'popup_setAutoLock') {
        const rawMins = Number(msg.autoLockMinutes ?? 15);
        if (!Number.isFinite(rawMins) || rawMins < 0) {
          throw new Error('Invalid auto-lock timer');
        }
        const mins = Math.min(Math.floor(rawMins), 7 * 24 * 60);
        await chrome.storage.local.set({ autoLockMinutes: mins });
        touchActivity();
        sendResponse({ ok: true, autoLockMinutes: mins });
        return;
      }

      if (msg?.type === 'popup_revealMnemonic') {
        const state = await getState();
        if (!state.encryptedVault) throw new Error('No vault found');
        const plainJson = await decryptWalletEnvelope(state.encryptedVault, msg.passphrase || '');
        const payload = JSON.parse(plainJson);
        touchActivity();
        sendResponse({ ok: true, mnemonic: payload.mnemonic });
        return;
      }

      if (msg?.type === 'popup_ecashGetState') {
        const state = await getState();
        if (!unlockedSecretKey) {
          sendResponse({ ok: false, error: 'Wallet is locked. Unlock it first.' });
          return;
        }
        const wallet = await getEcashWalletForNetwork(state.network);
        const feds = wallet.listFederations();
        const balances = wallet.getBalances();
        const byFed = new Map(balances.map((b) => [b.federationId, b]));
        const lockPubkeyHex = await wallet.getLockPubkeyHex();
        const activity = await getEcashActivity(state.network);
        sendResponse({
          ok: true,
          network: state.network,
          defaultMintUrl: NETWORK_CONFIGS[state.network]?.defaultMintUrl || null,
          lockPubkeyHex,
          federations: feds.map((f) => {
            const b = byFed.get(f.federation_id);
            const available = BigInt(b?.unspentGrains ?? b?.available ?? b?.total ?? 0n);
            const pending =
              BigInt(b?.pendingSendGrains ?? 0n) + BigInt(b?.pendingMeltGrains ?? 0n);
            const notes = wallet.listNotes(f.federation_id);
            const guardianUrls = (f.custody?.guardians || [])
              .map((g) => g?.url)
              .filter((u) => typeof u === 'string' && u.length > 0);
            const primaryUrl = guardianUrls[0] || f.gateway_urls?.[0] || '';
            let host = '';
            if (primaryUrl) {
              try {
                host = new URL(primaryUrl).host;
              } catch {
                host = primaryUrl;
              }
            }
            const displayName = f.name || host || f.federation_id.slice(0, 12);
            return {
              federationId: f.federation_id,
              name: displayName,
              primaryUrl,
              host,
              gatewayUrls: guardianUrls.length > 0 ? guardianUrls : f.gateway_urls || [],
              threshold: f.custody?.threshold ?? f.threshold ?? 1,
              totalGuardians: f.custody?.guardians_total ?? f.guardians?.length ?? 1,
              custodyMode: f.custody?.mode || 'federated_xsl2_tiered',
              availableGrains: available.toString(),
              availableXsl: formatXsl(available),
              pendingGrains: pending.toString(),
              pendingXsl: formatXsl(pending),
              noteCount: b?.unspentNoteCount ?? notes.filter((n) => n.state === 'UNSPENT').length,
            };
          }),
          totalAvailableXsl: formatXsl(
            balances.reduce((acc, b) => acc + BigInt(b.unspentGrains ?? b.available ?? b.total ?? 0n), 0n),
          ),
          totalAvailableGrains: balances
            .reduce((acc, b) => acc + BigInt(b.unspentGrains ?? b.available ?? b.total ?? 0n), 0n)
            .toString(),
          activity,
        });
        return;
      }

      if (msg?.type === 'popup_ecashJoinMint') {
        const state = await getState();
        const url = normalizeMintUrl(msg.gatewayUrl);
        const wallet = await getEcashWalletForNetwork(state.network);
        const info = await wallet.joinFederation(url);
        let recoveredXsl = null;
        if (msg.restore) {
          const rec = await wallet.restoreFromSeed(info.federation_id);
          recoveredXsl = formatXsl(rec.recoveredGrains);
        }
        await recordEcashActivity(state.network, {
          kind: 'join',
          label: `Connected mint ${new URL(url).host}`,
          federationId: info.federation_id,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({
          ok: true,
          federationId: info.federation_id,
          name: info.name || new URL(url).host,
          recoveredXsl,
        });
        return;
      }

      if (msg?.type === 'popup_ecashRemoveMint') {
        const state = await getState();
        if (!unlockedSecretKey || !unlockedMasterSeedHex) {
          throw new Error('Wallet is locked. Unlock it first.');
        }
        const fedId = normalizeFederationId(msg.federationId);
        const net = state.network;
        const wallet = await getEcashWalletForNetwork(net);
        await wallet.mutex.run(async () => {
          const storage = await createEcashStorage(net, unlockedMasterSeedHex, 2);
          const raw = await storage.get('wallet');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.federations && typeof parsed.federations === 'object') {
              delete parsed.federations[fedId];
            }
            if (parsed.noteCounters && typeof parsed.noteCounters === 'object') {
              for (const key of Object.keys(parsed.noteCounters)) {
                if (key.toLowerCase().startsWith(`${fedId}:`)) delete parsed.noteCounters[key];
              }
            }
            if (parsed.mintClaimCounters && typeof parsed.mintClaimCounters === 'object') {
              if (parsed.mintClaimCounters[fedId] !== undefined) delete parsed.mintClaimCounters[fedId];
            }
            if (Array.isArray(parsed.notes)) {
              parsed.notes = parsed.notes.filter((n) => String(n.federationId || '').toLowerCase() !== fedId);
            }
            if (Array.isArray(parsed.pendingMintQuotes)) {
              parsed.pendingMintQuotes = parsed.pendingMintQuotes.filter(
                (q) => String(q.federationId || '').toLowerCase() !== fedId,
              );
            }
            if (Array.isArray(parsed.pendingMelts)) {
              parsed.pendingMelts = parsed.pendingMelts.filter(
                (m) => String(m.federationId || '').toLowerCase() !== fedId,
              );
            }
            await storage.set('wallet', JSON.stringify(parsed));
          }
        });
        ecashWalletCache.delete(net);
        await recordEcashActivity(net, {
          kind: 'remove',
          label: `Removed mint ${fedId.slice(0, 10)}…`,
          federationId: fedId,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({ ok: true, federationId: fedId });
        return;
      }

      if (msg?.type === 'popup_ecashSyncMint') {
        const state = await getState();
        const fedId = normalizeFederationId(msg.federationId);
        const wallet = await getEcashWalletForNetwork(state.network);
        await wallet.syncFederation(fedId);
        await wallet.recoverPending(fedId);
        touchActivity();
        sendResponse({ ok: true });
        return;
      }

      if (msg?.type === 'popup_ecashRestoreMint') {
        const state = await getState();
        const fedId = normalizeFederationId(msg.federationId);
        const wallet = await getEcashWalletForNetwork(state.network);
        const rec = await wallet.restoreFromSeed(fedId);
        await recordEcashActivity(state.network, {
          kind: 'restore',
          label: 'Restored eCash from phrase',
          amountXsl: formatXsl(rec.recoveredGrains),
          federationId: fedId,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({
          ok: true,
          recoveredCount: rec.recoveredNotes.length,
          recoveredXsl: formatXsl(rec.recoveredGrains),
        });
        return;
      }

      if (msg?.type === 'popup_ecashInspectToken') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const clean = stripEcashUriPrefix(msg.tokenStr);
        if (clean.length === 0 || clean.length > MAX_ECASH_TOKEN_LENGTH) {
          throw new Error('eCash payment code is empty or too large');
        }
        if (!clean.startsWith('scashA')) {
          throw new Error('eCash payment code must start with scashA...');
        }
        const decoded = await wallet.inspectToken(clean);
        const fedId = normalizeFederationId(decoded.federationId);
        const gatewayUrl = normalizeMintUrl(decoded.gatewayUrl);
        const total = decoded.notes.reduce((a, n) => a + BigInt(n.amount), 0n);
        let mintHost = gatewayUrl;
        try {
          mintHost = new URL(gatewayUrl).host;
        } catch {
          // leave as-is
        }
        const joined = wallet
          .listFederations()
          .some((f) => f.federation_id.toLowerCase() === fedId);
        sendResponse({
          ok: true,
          token: {
            federationId: fedId,
            gatewayUrl,
            mintHost,
            memo: decoded.memo || '',
            amountGrains: total.toString(),
            amountXsl: formatXsl(total),
            noteCount: decoded.notes.length,
            alreadyJoined: joined,
          },
        });
        return;
      }

      if (msg?.type === 'popup_ecashSend') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const amountGrains = parseXslInput(msg.amountXsl);
        const memo = typeof msg.memo === 'string' ? msg.memo.trim() : '';
        if (memo.length > MAX_ECASH_MEMO_LENGTH) {
          throw new Error(`Memo must be at most ${MAX_ECASH_MEMO_LENGTH} characters`);
        }
        const res = await wallet.send(fedId, amountGrains, {
          memo: memo || undefined,
        });
        await recordEcashActivity(state.network, {
          kind: 'send',
          label: memo ? `Sent eCash · ${memo}` : 'Sent eCash',
          memo: memo || undefined,
          amountXsl: formatXsl(amountGrains),
          feeXsl: formatXsl(BigInt(res.feeGrains ?? 0n)),
          direction: 'out',
          federationId: fedId,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({
          ok: true,
          token: res.token,
          amountXsl: formatXsl(amountGrains),
          feeXsl: formatXsl(BigInt(res.feeGrains ?? 0n)),
        });
        return;
      }

      if (msg?.type === 'popup_ecashReceive') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const clean = stripEcashUriPrefix(msg.tokenStr);
        if (clean.length === 0 || clean.length > MAX_ECASH_TOKEN_LENGTH) {
          throw new Error('eCash payment code is empty or too large');
        }
        if (!clean.startsWith('scashA')) {
          throw new Error('eCash payment code must start with scashA...');
        }
        const decoded = await wallet.inspectToken(clean);
        const fedId = normalizeFederationId(decoded.federationId);
        const inspectedMemo = decoded.memo || '';
        const alreadyJoined = wallet
          .listFederations()
          .some((f) => f.federation_id.toLowerCase() === fedId);
        if (!alreadyJoined && msg.autoJoin) {
          normalizeMintUrl(decoded.gatewayUrl, { forToken: true });
        }
        const res = await wallet.receive(clean, {
          autoJoinFederation: Boolean(msg.autoJoin && !alreadyJoined),
        });
        const credited = BigInt(res.creditedGrains ?? res.receivedGrains ?? 0n);
        await recordEcashActivity(state.network, {
          kind: 'receive',
          label: inspectedMemo ? `Received eCash · ${inspectedMemo}` : 'Received eCash',
          memo: inspectedMemo || undefined,
          amountXsl: formatXsl(credited),
          feeXsl: formatXsl(BigInt(res.feeGrains ?? 0n)),
          direction: 'in',
          federationId: res.federationId,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({
          ok: true,
          federationId: res.federationId,
          amountXsl: formatXsl(credited),
          feeXsl: formatXsl(BigInt(res.feeGrains ?? 0n)),
        });
        return;
      }

      if (msg?.type === 'popup_ecashRequestDeposit') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const amountGrains = parseXslInput(msg.amountXsl);
        const quote = await wallet.requestMintQuote(fedId, amountGrains);
        await recordEcashActivity(state.network, {
          kind: 'deposit',
          label: 'Deposit L1 → eCash',
          amountXsl: formatXsl(amountGrains),
          direction: 'in',
          quoteId: quote.quote_id,
          federationId: fedId,
          status: quote.state || 'UNPAID',
        });
        touchActivity();
        sendResponse({
          ok: true,
          quote: {
            quoteId: quote.quote_id,
            address: quote.address,
            amountXsl: formatXsl(BigInt(quote.amount_grains)),
            state: quote.state,
            confirmations: Number(quote.confirmations ?? 0),
            requiredConfirmations: Number(quote.required_confirmations ?? 6),
            expiryUnix: quote.expiry_unix,
          },
        });
        return;
      }

      if (msg?.type === 'popup_ecashCheckDeposit') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const quoteId = String(msg.quoteId || '').trim();
        if (!quoteId) throw new Error('Missing quoteId');
        const quote = await wallet.pollMintQuote(fedId, quoteId);
        touchActivity();
        sendResponse({
          ok: true,
          quote: {
            quoteId: quote.quote_id,
            address: quote.address,
            amountXsl: formatXsl(BigInt(quote.amount_grains)),
            state: quote.state,
            confirmations: Number(quote.confirmations ?? 0),
            requiredConfirmations: Number(quote.required_confirmations ?? 6),
            expiryUnix: quote.expiry_unix,
          },
        });
        return;
      }

      if (msg?.type === 'popup_ecashClaimDeposit') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const quoteId = String(msg.quoteId || '').trim();
        if (!quoteId) throw new Error('Missing quoteId');
        const notes = await wallet.claimMintQuote(fedId, quoteId);
        const total = notes.reduce((a, n) => a + BigInt(n.amount), 0n);
        await recordEcashActivity(state.network, {
          kind: 'deposit',
          label: 'Added deposit to eCash',
          amountXsl: formatXsl(total),
          direction: 'in',
          quoteId,
          federationId: fedId,
          status: 'confirmed',
        });
        touchActivity();
        sendResponse({
          ok: true,
          amountXsl: formatXsl(total),
          noteCount: notes.length,
        });
        return;
      }

      if (msg?.type === 'popup_ecashWithdraw') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const dest = await parseAddress(String(msg.toAddress || '').trim(), state.network);
        const normalizedTo = await formatAddressBech32m(state.network, dest.version, dest.addrHashHex);
        const amountGrains = parseXslInput(msg.amountXsl);
        const speed = msg.speed === 'immediate' ? 'immediate' : 'batched';
        const quote = await wallet.requestMeltQuote(fedId, normalizedTo, amountGrains, speed);
        const meltResp = await wallet.melt(fedId, quote);
        await recordEcashActivity(state.network, {
          kind: 'withdraw',
          label: 'Withdraw eCash → L1',
          amountXsl: formatXsl(amountGrains),
          direction: 'out',
          quoteId: quote.quote_id,
          federationId: fedId,
          status: meltResp.state || 'PENDING',
        });
        touchActivity();
        sendResponse({
          ok: true,
          quoteId: quote.quote_id,
          state: meltResp.state,
          amountXsl: formatXsl(amountGrains),
          feeReserveXsl: formatXsl(BigInt(quote.fee_reserve_grains ?? 0)),
        });
        return;
      }

      if (msg?.type === 'popup_ecashCheckWithdraw') {
        const state = await getState();
        const wallet = await getEcashWalletForNetwork(state.network);
        const fedId = normalizeFederationId(msg.federationId);
        const quoteId = String(msg.quoteId || '').trim();
        if (!quoteId) throw new Error('Missing quoteId');
        const quote = await wallet.pollMeltQuote(fedId, quoteId);
        touchActivity();
        sendResponse({ ok: true, quoteId: quote.quote_id, state: quote.state });
        return;
      }

      if (msg?.type === 'popup_resetWallet') {
        await lockInMemory();
        await clearPendingSpentStorage();
        const allStored = await chrome.storage.local.get(null);
        const ecashKeys = Object.keys(allStored).filter(
          (k) => k.startsWith('scrumple-ecash-') || k.startsWith('ecashActivity_'),
        );
        if (ecashKeys.length > 0) {
          await chrome.storage.local.remove(ecashKeys);
        }
        const networkConfigs = defaultNetworkConfigs();
        await chrome.storage.local.set({
          address: '',
          publicKeyHex: '',
          addrHashHex: '',
          vaultAddress: '',
          rpcUrl: networkConfigs.devnet.rpcUrl,
          rpcCookie: '',
          networkConfigs,
          encryptedVault: null,
          connectedOrigins: [],
        });
        await broadcastEvent('accountsChanged', []);
        sendResponse({ ok: true });
        return;
      }

      if (msg?.type === 'popup_setNetwork') {
        const state = await getState();
        const network = VALID_NETWORKS.includes(msg.network) ? msg.network : state.network;
        const activeCfg = state.networkConfigs[network] || defaultNetworkConfig(network);
        let address = state.address;
        if (state.addrHashHex) {
          address = await formatAddressBech32m(network, 1, state.addrHashHex);
        }
        await chrome.storage.local.set({
          network,
          address,
          rpcUrl: activeCfg.rpcUrl,
          rpcCookie: activeCfg.rpcCookie,
          vaultAddress: activeCfg.vaultAddress,
        });
        const nextState = await getState();
        const nodeStatus = await fetchStatusInfo(nextState);
        await broadcastEvent('networkChanged', network);
        if (address) await broadcastEvent('accountsChanged', [address]);
        sendResponse({
          ok: true,
          network,
          address,
          state: sanitizeStateForUi(nextState),
          nodeStatus,
        });
        return;
      }

      if (msg?.type === 'popup_setRpc') {
        const current = await getState();
        const targetNet = VALID_NETWORKS.includes(msg.network) ? msg.network : current.network;
        const rpcUrl = validateRpcUrl(msg.rpcUrl);
        const existingCookie = current.networkConfigs[targetNet]?.rpcCookie || '';
        const rpcCookie =
          msg.rpcCookie === RPC_COOKIE_MASK || msg.rpcCookie === undefined
            ? existingCookie
            : String(msg.rpcCookie || '').trim();
        const prevUrl = current.networkConfigs[targetNet]?.rpcUrl || '';
        if (prevUrl !== rpcUrl) {
          pendingSpentByNetwork.delete(targetNet);
          await persistPendingSpent();
        }
        const networkConfigs = {
          ...current.networkConfigs,
          [targetNet]: {
            ...(current.networkConfigs[targetNet] || defaultNetworkConfig(targetNet)),
            rpcUrl,
            rpcCookie,
          },
        };
        const patch = { networkConfigs };
        if (targetNet === current.network) {
          patch.rpcUrl = rpcUrl;
          patch.rpcCookie = rpcCookie;
        }
        await chrome.storage.local.set(patch);
        const state = await getState();
        const status = await fetchStatusInfo(state);
        sendResponse({
          ok: true,
          network: targetNet,
          state: sanitizeStateForUi(state),
          nodeStatus: status,
        });
        return;
      }

      if (msg?.type === 'popup_multisigDerive') {
        const state = await getState();
        const threshold = Number(msg.threshold);
        const pubkeysHex = Array.isArray(msg.pubkeysHex) ? msg.pubkeysHex : [];
        const descriptor = await deriveMultisigVaultDescriptor(threshold, pubkeysHex);
        const vaultAddress = await formatAddressBech32m(state.network, 2, descriptor.addr_hash_hex);
        const networkConfigs = {
          ...state.networkConfigs,
          [state.network]: {
            ...(state.networkConfigs[state.network] || defaultNetworkConfig(state.network)),
            vaultAddress,
            vaultDescriptor: descriptor,
          },
        };
        await chrome.storage.local.set({ vaultAddress, networkConfigs });
        const nextState = await getState();
        sendResponse({
          ok: true,
          network: state.network,
          vaultAddress,
          vaultDescriptor: descriptor,
          state: sanitizeStateForUi(nextState),
        });
        return;
      }

      if (msg?.type === 'popup_getVaultBalance') {
        const state = await getState();
        if (!state.vaultAddress) {
          sendResponse({ ok: false, error: 'No v2 multisig vault configured' });
          return;
        }
        if (!state.rpcUrl) {
          sendResponse({ ok: false, error: `No Electrum / RPC URL configured for ${state.network}` });
          return;
        }
        const parsed = await parseAddress(state.vaultAddress, state.network);
        const provider = getProvider(state);
        const items = await provider.getUtxos([parsed.addrHashHex]);
        const pendingSpent = getPendingSpentSet(state.network);
        let spendable = 0n;
        let immature = 0n;
        let spendableCount = 0;
        let pendingCount = 0;
        for (const u of items) {
          if (u.spentInMempool || pendingSpent.has(outpointKey(u.outpoint))) {
            pendingCount += 1;
            continue;
          }
          if (u.mature) {
            spendable += u.amount;
            spendableCount += 1;
          } else {
            immature += u.amount;
          }
        }
        sendResponse({
          ok: true,
          vaultAddress: state.vaultAddress,
          spendableGrains: spendable.toString(),
          spendableXsl: formatXsl(spendable),
          immatureXsl: formatXsl(immature),
          spendableCount,
          pendingCount,
        });
        return;
      }

      if (msg?.type === 'popup_multisigPropose') {
        const state = await getState();
        if (!state.vaultDescriptor) {
          throw new Error('Derive & attach a full multisig descriptor (threshold + cosigner pubkeys) first');
        }
        if (!state.rpcUrl) {
          throw new Error(`No Electrum / RPC URL configured for ${state.network}`);
        }
        if (state.vaultAddress) {
          const vaultParsed = await parseAddress(state.vaultAddress, state.network);
          if (vaultParsed.addrHashHex.toLowerCase() !== String(state.vaultDescriptor.addr_hash_hex).toLowerCase()) {
            throw new Error('Configured vault address does not match the stored multisig descriptor');
          }
        }
        const dest = await parseAddress(String(msg.to || '').trim(), state.network);
        const provider = getProvider(state);
        const policy = await getChainPolicy(provider);
        const utxos = await provider.getUtxos([state.vaultDescriptor.addr_hash_hex]);
        const sendMax = Boolean(msg.sendMax);
        const amountGrains = sendMax ? 0n : parseXslInput(msg.amountXsl);
        const proposal = await buildMultisigPartialTx({
          utxos,
          descriptor: state.vaultDescriptor,
          toAddrVersion: dest.version,
          toAddrHashHex: dest.addrHashHex,
          amountGrains,
          sendMax,
          feeRatePerByte: policy.feeRatePerByte,
          dustFloor: policy.dustFloor,
          pendingOutpoints: getPendingSpentSet(state.network),
        });
        sendResponse({
          ok: true,
          partialJson: JSON.stringify(proposal.partial, null, 2),
          txid: proposal.txid,
          amountXsl: formatXsl(proposal.sendAmount),
          feeXsl: formatXsl(proposal.feeGrains),
          changeXsl: formatXsl(proposal.changeGrains),
          estimatedBytes: proposal.estimatedBytes,
        });
        return;
      }

      if (msg?.type === 'popup_multisigSignPartial') {
        const state = await getState();
        if (!unlockedSecretKey) throw new Error('Wallet is locked. Unlock it first.');
        let parsed;
        try {
          parsed = JSON.parse(String(msg.partialJson || ''));
        } catch {
          throw new Error('Invalid PartialTx JSON');
        }
        const validated = await validatePartialTx(parsed);
        const { outputs, totalOut } = await describeApprovalOutputs(state.network, validated.outputs);
        const totalIn = validated.spent_inputs.reduce(
          (acc, si) => acc + BigInt(si.utxo.output.amount),
          0n,
        );
        const decision = await promptUserApproval({
          kind: 'SIGN_MULTISIG',
          origin: 'Scrumple Multisig Vault',
          network: state.network,
          address: state.address,
          to: outputs[0]?.address || '',
          amountXsl: formatXsl(totalOut),
          feeXsl: formatXsl(totalIn - totalOut),
          totalXsl: formatXsl(totalIn),
          outputs,
        });
        if (!decision?.approved) {
          sendResponse({ ok: false, error: 'Signing cancelled' });
          return;
        }
        if (!unlockedSecretKey) throw new Error('Wallet was locked while waiting for approval.');
        const res = await signPartialTx(validated, {
          pubkeyHex: state.publicKeyHex,
          secretKeyHex: bytesToHex(unlockedSecretKey),
        });
        touchActivity();
        sendResponse({
          ok: true,
          partialJson: JSON.stringify(res.partial, null, 2),
          txid: res.txid,
          signatureCount: res.signatureCount,
          threshold: res.threshold,
        });
        return;
      }

      if (msg?.type === 'popup_multisigMergePartial') {
        let base;
        let incoming;
        try {
          base = JSON.parse(String(msg.baseJson || ''));
          incoming = JSON.parse(String(msg.incomingJson || ''));
        } catch {
          throw new Error('Both inputs must be valid PartialTx JSON');
        }
        const merged = await mergePartialTxs(base, incoming);
        const validated = await validatePartialTx(merged);
        sendResponse({
          ok: true,
          partialJson: JSON.stringify(validated, null, 2),
          signatureCount: validated.signatures.length,
          threshold: validated.multisig_descriptors[0].threshold,
        });
        return;
      }

      if (msg?.type === 'popup_multisigFinalize') {
        const state = await getState();
        let parsed;
        try {
          parsed = JSON.parse(String(msg.partialJson || ''));
        } catch {
          throw new Error('Invalid PartialTx JSON');
        }
        const finalized = await finalizePartialTx(parsed);
        const { outputs, totalOut } = await describeApprovalOutputs(state.network, finalized.outputs);
        if (msg.broadcast) {
          if (!state.rpcUrl) {
            throw new Error(`No Electrum / RPC URL configured for ${state.network}`);
          }
          const decision = await promptUserApproval({
            kind: 'SEND',
            origin: 'Scrumple Multisig Vault',
            network: state.network,
            to: outputs[0]?.address || state.vaultAddress || 'v2 multisig spend',
            amountXsl: formatXsl(totalOut),
            feeXsl: formatXsl(finalized.feeGrains),
            totalXsl: formatXsl(finalized.totalInGrains),
            outputs,
            signatureCount: finalized.signatureCount,
            threshold: finalized.threshold,
            sendMax: false,
          });
          if (!decision?.approved) {
            sendResponse({ ok: false, error: 'Broadcast cancelled' });
            return;
          }
          const provider = getProvider(state);
          const spentKeys = finalized.spentOutpoints.map((p) => outpointKey(p));
          await addPendingSpent(state.network, spentKeys);
          let broadcasted = false;
          try {
            const br = await provider.broadcastTransaction(finalized.txHex, { fastFluff: true });
            broadcasted = true;
            sendResponse({
              ok: true,
              broadcasted: true,
              txid: (typeof br === 'string' ? br : br?.txid) || finalized.txid,
              feeXsl: formatXsl(finalized.feeGrains),
              sizeBytes: finalized.sizeBytes,
            });
            return;
          } finally {
            if (!broadcasted) await removePendingSpent(state.network, spentKeys);
          }
        }
        sendResponse({
          ok: true,
          broadcasted: false,
          txHex: finalized.txHex,
          txid: finalized.txid,
          feeXsl: formatXsl(finalized.feeGrains),
          sizeBytes: finalized.sizeBytes,
        });
        return;
      }

      if (msg?.type === 'popup_setVaultAddress') {
        const state = await getState();
        const raw = (msg.vaultAddress || '').trim();
        let normalized = '';
        if (raw) {
          let parsed;
          try {
            parsed = await parseAddress(raw, state.network);
          } catch (err) {
            throw new Error(err?.message || 'Expected a v2 multisig address (...1z...)');
          }
          if (parsed.version !== 2) {
            throw new Error('Expected a v2 multisig address (...1z...)');
          }
          normalized = await formatAddressBech32m(state.network, parsed.version, parsed.addrHashHex);
        }
        const networkConfigs = {
          ...state.networkConfigs,
          [state.network]: {
            ...(state.networkConfigs[state.network] || defaultNetworkConfig(state.network)),
            vaultAddress: normalized,
            vaultDescriptor:
              normalized &&
              state.networkConfigs[state.network]?.vaultAddress === normalized
                ? state.networkConfigs[state.network]?.vaultDescriptor || null
                : null,
          },
        };
        await chrome.storage.local.set({ vaultAddress: normalized, networkConfigs });
        const nextState = await getState();
        sendResponse({
          ok: true,
          network: state.network,
          vaultAddress: normalized,
          state: sanitizeStateForUi(nextState),
        });
        return;
      }

      if (msg?.type === 'popup_disconnectOrigin') {
        const state = await getState();
        const connectedOrigins = state.connectedOrigins.filter((o) => o !== msg.origin);
        await chrome.storage.local.set({ connectedOrigins });
        sendResponse({ ok: true, connectedOrigins });
        return;
      }

      sendResponse({ ok: false, error: `Unknown message type: ${String(msg?.type || '')}` });
    } catch (err) {
      console.error('[scrumple background]', err);
      sendResponse({ ok: false, error: err.message || 'Extension error' });
    }
  })();

  return true;
});
