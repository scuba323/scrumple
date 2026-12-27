const views = {
  onboard: document.getElementById('view-onboard'),
  backup: document.getElementById('view-backup'),
  extras: document.getElementById('view-setup-extras'),
  unlock: document.getElementById('view-unlock'),
  app: document.getElementById('view-app'),
};

const els = {
  rpcBadge: document.getElementById('rpc-badge'),
  lockBtn: document.getElementById('lock-btn'),
  status: document.getElementById('status'),
  onboardTabs: document.querySelectorAll('[data-onboard-tab]'),
  createForm: document.getElementById('create-form'),
  createNet: document.getElementById('create-network'),
  createPass: document.getElementById('create-pass'),
  createPassConfirm: document.getElementById('create-pass-confirm'),
  byoeMode: document.getElementById('byoe-mode'),
  byoeWrap: document.getElementById('byoe-input-wrap'),
  byoeInput: document.getElementById('byoe-input'),
  importForm: document.getElementById('import-form'),
  importNet: document.getElementById('import-network'),
  importGrid: document.getElementById('import-grid'),
  importPass: document.getElementById('import-pass'),
  importPassConfirm: document.getElementById('import-pass-confirm'),
  wjForm: document.getElementById('walletjson-form'),
  wjNet: document.getElementById('wj-network'),
  wjFile: document.getElementById('wj-file'),
  wjFilePassWrap: document.getElementById('wj-filepass-wrap'),
  wjFilePass: document.getElementById('wj-filepass'),
  wjPass: document.getElementById('wj-pass'),
  wjPassConfirm: document.getElementById('wj-pass-confirm'),
  backupGrid: document.getElementById('backup-grid'),
  doneBackupBtn: document.getElementById('done-backup-btn'),
  onboardRpcHeading: document.getElementById('onboard-rpc-heading'),
  onboardRpcHelp: document.getElementById('onboard-rpc-help'),
  onboardRpcUrlLabel: document.getElementById('onboard-rpc-url-label'),
  onboardRpcUrl: document.getElementById('onboard-rpc-url'),
  onboardRpcCookie: document.getElementById('onboard-rpc-cookie'),
  onboardPubkey: document.getElementById('onboard-pubkey'),
  onboardCopyPk: document.getElementById('onboard-copy-pk'),
  onboardVaultInput: document.getElementById('onboard-vault-input'),
  skipExtrasBtn: document.getElementById('skip-extras-btn'),
  saveExtrasBtn: document.getElementById('save-extras-btn'),
  unlockAddr: document.getElementById('unlock-addr'),
  unlockForm: document.getElementById('unlock-form'),
  unlockPass: document.getElementById('unlock-pass'),
  appTabs: document.querySelectorAll('[data-app-tab]'),
  layerSwitcher: document.getElementById('layer-switcher'),
  layerPills: document.querySelectorAll('[data-layer]'),
  tabWallet: document.getElementById('tab-wallet'),
  tabEcash: document.getElementById('tab-ecash'),
  tabMultisig: document.getElementById('tab-multisig'),
  tabSettings: document.getElementById('tab-settings'),
  tabSign: document.getElementById('tab-sign'),
  ecashNoteCount: document.getElementById('ecash-note-count'),
  ecashHeroToggle: document.getElementById('ecash-hero-toggle'),
  ecashBalanceVal: document.getElementById('ecash-balance-val'),
  ecashBalanceUnit: document.getElementById('ecash-balance-unit'),
  ecashBalanceSub: document.getElementById('ecash-balance-sub'),
  ecashMintChips: document.getElementById('ecash-mint-chips'),
  ecashOpenSendBtn: document.getElementById('ecash-open-send-btn'),
  ecashOpenReceiveBtn: document.getElementById('ecash-open-receive-btn'),
  ecashOpenDepositBtn: document.getElementById('ecash-open-deposit-btn'),
  ecashOpenWithdrawBtn: document.getElementById('ecash-open-withdraw-btn'),
  ecashPanelAddMint: document.getElementById('ecash-panel-addmint'),
  ecashPanelSend: document.getElementById('ecash-panel-send'),
  ecashPanelReceive: document.getElementById('ecash-panel-receive'),
  ecashPanelDeposit: document.getElementById('ecash-panel-deposit'),
  ecashPanelWithdraw: document.getElementById('ecash-panel-withdraw'),
  ecashMintUrl: document.getElementById('ecash-mint-url'),
  ecashRestoreToggle: document.getElementById('ecash-restore-toggle'),
  ecashJoinBtn: document.getElementById('ecash-join-btn'),
  ecashSendAmount: document.getElementById('ecash-send-amount'),
  ecashSendMemo: document.getElementById('ecash-send-memo'),
  ecashSendBtn: document.getElementById('ecash-send-btn'),
  ecashSendResult: document.getElementById('ecash-send-result'),
  ecashSendToken: document.getElementById('ecash-send-token'),
  ecashCopyTokenBtn: document.getElementById('ecash-copy-token-btn'),
  ecashRecvToken: document.getElementById('ecash-recv-token'),
  ecashInspectBtn: document.getElementById('ecash-inspect-btn'),
  ecashRecvBtn: document.getElementById('ecash-recv-btn'),
  ecashRecvPreview: document.getElementById('ecash-recv-preview'),
  ecashAutoJoinWrap: document.getElementById('ecash-autojoin-wrap'),
  ecashAutoJoinCheck: document.getElementById('ecash-autojoin-check'),
  ecashDepAmount: document.getElementById('ecash-dep-amount'),
  ecashDepQuoteBtn: document.getElementById('ecash-dep-quote-btn'),
  ecashDepResult: document.getElementById('ecash-dep-result'),
  ecashDepStatus: document.getElementById('ecash-dep-status'),
  ecashDepAddr: document.getElementById('ecash-dep-addr'),
  ecashDepCopyBtn: document.getElementById('ecash-dep-copy-btn'),
  ecashDepPayBtn: document.getElementById('ecash-dep-pay-btn'),
  ecashDepCheckBtn: document.getElementById('ecash-dep-check-btn'),
  ecashDepClaimBtn: document.getElementById('ecash-dep-claim-btn'),
  ecashWdTo: document.getElementById('ecash-wd-to'),
  ecashWdSelfBtn: document.getElementById('ecash-wd-self-btn'),
  ecashWdAmount: document.getElementById('ecash-wd-amount'),
  ecashWdSpeedPills: document.querySelectorAll('[data-wd-speed]'),
  ecashWdBtn: document.getElementById('ecash-wd-btn'),
  ecashWdResult: document.getElementById('ecash-wd-result'),
  ecashRefreshBtn: document.getElementById('ecash-refresh-btn'),
  ecashMintsList: document.getElementById('ecash-mints-list'),
  ecashActivityList: document.getElementById('ecash-activity-list'),
  msVaultCard: document.getElementById('ms-vault-card'),
  msVaultBadge: document.getElementById('ms-vault-badge'),
  msVaultAddr: document.getElementById('ms-vault-addr'),
  msCopyAddrBtn: document.getElementById('ms-copy-addr-btn'),
  msHeroToggle: document.getElementById('ms-hero-toggle'),
  msBalanceSpendable: document.getElementById('ms-balance-spendable'),
  msBalanceUnit: document.getElementById('ms-balance-unit'),
  msBalanceMeta: document.getElementById('ms-balance-meta'),
  msRefreshBtn: document.getElementById('ms-refresh-btn'),
  msOpenProposeBtn: document.getElementById('ms-open-propose-btn'),
  msOpenCosignBtn: document.getElementById('ms-open-cosign-btn'),
  msOpenSetupBtn: document.getElementById('ms-open-setup-btn'),
  msPanelSetup: document.getElementById('ms-panel-setup'),
  msPanelPropose: document.getElementById('ms-panel-propose'),
  msPanelCosign: document.getElementById('ms-panel-cosign'),
  msStep1: document.getElementById('ms-step-1'),
  msStep2: document.getElementById('ms-step-2'),
  msStep3: document.getElementById('ms-step-3'),
  msSigMeter: document.getElementById('ms-sig-meter'),
  msSigStatus: document.getElementById('ms-sig-status'),
  msSigCount: document.getElementById('ms-sig-count'),
  msThreshold: document.getElementById('ms-threshold'),
  msPubkeys: document.getElementById('ms-pubkeys'),
  msInsertSelfBtn: document.getElementById('ms-insert-self-btn'),
  msDeriveBtn: document.getElementById('ms-derive-btn'),
  msSendTo: document.getElementById('ms-send-to'),
  msSendAmount: document.getElementById('ms-send-amount'),
  msSendMax: document.getElementById('ms-send-max'),
  msProposeBtn: document.getElementById('ms-propose-btn'),
  msPartialJson: document.getElementById('ms-partial-json'),
  msSignBtn: document.getElementById('ms-sign-btn'),
  msCopyPartialBtn: document.getElementById('ms-copy-partial-btn'),
  msFinalizeBtn: document.getElementById('ms-finalize-btn'),
  msMergeJson: document.getElementById('ms-merge-json'),
  msMergeBtn: document.getElementById('ms-merge-btn'),
  msResult: document.getElementById('ms-result'),
  exportForm: document.getElementById('export-form'),
  exportPass: document.getElementById('export-pass'),
  signMessage: document.getElementById('sign-message'),
  signBtn: document.getElementById('sign-btn'),
  signOutput: document.getElementById('sign-output'),
  signProof: document.getElementById('sign-proof'),
  copyProofBtn: document.getElementById('copy-proof-btn'),
  verifyProof: document.getElementById('verify-proof'),
  verifyBtn: document.getElementById('verify-btn'),
  verifyResult: document.getElementById('verify-result'),
  mainNet: document.getElementById('main-network'),
  mainAddr: document.getElementById('main-address'),
  copyAddrBtn: document.getElementById('copy-addr-btn'),
  l1HeroToggle: document.getElementById('l1-hero-toggle'),
  balanceSpendable: document.getElementById('balance-spendable'),
  balanceUnit: document.getElementById('balance-unit'),
  balanceMeta: document.getElementById('balance-meta'),
  statSpendableCount: document.getElementById('stat-spendable-count'),
  statImmature: document.getElementById('stat-immature'),
  statPending: document.getElementById('stat-pending'),
  refreshBalanceBtn: document.getElementById('refresh-balance-btn'),
  refreshHistoryBtn: document.getElementById('refresh-history-btn'),
  txHistoryList: document.getElementById('tx-history-list'),
  sendTo: document.getElementById('send-to'),
  sendAmount: document.getElementById('send-amount'),
  sendMax: document.getElementById('send-max'),
  sendFastFluff: document.getElementById('send-fast-fluff'),
  sendBtn: document.getElementById('send-btn'),
  sendResult: document.getElementById('send-result'),
  vaultBanner: document.getElementById('vault-banner'),
  mainVaultAddr: document.getElementById('main-vault-address'),
  copyVaultBtn: document.getElementById('copy-vault-btn'),
  sitesEmpty: document.getElementById('sites-empty'),
  sitesList: document.getElementById('sites-list'),
  setRpcUrl: document.getElementById('set-rpc-url'),
  setNetwork: document.getElementById('set-network'),
  setRpcUrlLabel: document.getElementById('set-rpc-url-label'),
  settingsNetHeading: document.getElementById('settings-net-heading'),
  setRpcCookie: document.getElementById('set-rpc-cookie'),
  saveRpcBtn: document.getElementById('save-rpc-btn'),
  setAutoLock: document.getElementById('set-autolock'),
  revealForm: document.getElementById('reveal-form'),
  revealPass: document.getElementById('reveal-pass'),
  revealBox: document.getElementById('reveal-box'),
  hidePhraseBtn: document.getElementById('hide-phrase-btn'),
  advPubkey: document.getElementById('adv-pubkey'),
  copyPkBtn: document.getElementById('copy-pk-btn'),
  advVaultInput: document.getElementById('adv-vault-input'),
  saveVaultBtn: document.getElementById('save-vault-btn'),
  resetInitBtn: document.getElementById('reset-init-btn'),
  resetConfirmBox: document.getElementById('reset-confirm-box'),
  resetConfirmInput: document.getElementById('reset-confirm-input'),
  resetConfirmBtn: document.getElementById('reset-confirm-btn'),
  resetCancelBtn: document.getElementById('reset-cancel-btn'),
};

const BYOE_PLACEHOLDERS = {
  '0': 'e.g. 1642531624512346... (1-6 only)',
  '1': 'e.g. HTTHTHHTTHHT... (H/T only)',
  '2': 'e.g. 64+ hex characters (0-9, a-f)',
  '3': 'e.g. any high-entropy custom text (min 48 chars)',
};

function sanitizeByoeInput(mode, val) {
  if (mode === '0') return val.replace(/[^1-6]/g, '');
  if (mode === '1') return val.toUpperCase().replace(/[^HT]/g, '');
  if (mode === '2') return val.replace(/[^0-9a-fA-F]/g, '');
  return val;
}

// Build 24 numbered import boxes
const importInputs = [];
for (let i = 0; i < 24; i++) {
  const cell = document.createElement('label');
  cell.className = 'import-cell';
  const num = document.createElement('span');
  num.textContent = `${i + 1}.`;
  const inp = document.createElement('input');
  inp.id = `import-word-${i + 1}`;
  inp.name = `word${i + 1}`;
  inp.setAttribute('aria-label', `Word ${i + 1}`);
  inp.type = 'text';
  inp.autocomplete = 'off';
  inp.spellcheck = false;
  inp.required = true;
  inp.addEventListener('paste', (e) => {
    const text = (e.clipboardData || window.clipboardData).getData('text');
    const words = text.trim().split(/\s+/);
    if (words.length > 1) {
      e.preventDefault();
      words.slice(0, 24 - i).forEach((w, offset) => {
        importInputs[i + offset].value = w.toLowerCase();
      });
      const nextIdx = Math.min(23, i + words.length);
      importInputs[nextIdx].focus();
    }
  });
  cell.append(num, inp);
  els.importGrid.appendChild(cell);
  importInputs.push(inp);
}

// Wire password show/hide toggles
for (const btn of document.querySelectorAll('.pw-toggle')) {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const isHidden = target.type === 'password';
    target.type = isHidden ? 'text' : 'password';
    btn.textContent = isHidden ? 'Hide' : 'Show';
  });
}

let activeViewName = 'onboard';
let inOnboardingFlow = false;

function showView(name) {
  activeViewName = name;
  for (const [k, el] of Object.entries(views)) {
    el.classList.toggle('hidden', k !== name);
  }
  els.lockBtn.classList.toggle('hidden', name !== 'app');
}

let toastContainer = null;

function showToast(ok, text) {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  const el = document.createElement('div');
  el.className = `toast ${ok ? 'ok' : 'err'}`;
  el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), ok ? 2600 : 4200);
}

function showStatus(ok, text) {
  showToast(ok, text);
}

function clearStatus() {
  if (els.status) els.status.className = 'status hidden';
}

function renderWordGrid(container, phrase) {
  container.textContent = '';
  const words = phrase.trim().split(/\s+/);
  words.forEach((word, idx) => {
    const chip = document.createElement('div');
    chip.className = 'word-chip';
    const num = document.createElement('span');
    num.textContent = `${idx + 1}.`;
    chip.append(num, document.createTextNode(word));
    container.appendChild(chip);
  });
}

const NETWORK_HRP = {
  devnet: 'dxsl',
  testnet: 'txsl',
  mainnet: 'xsl',
};

let currentNetwork = 'devnet';

function applyNetworkLabels(network) {
  const net = NETWORK_HRP[network] ? network : 'devnet';
  currentNetwork = net;
  const hrp = NETWORK_HRP[net];
  if (els.settingsNetHeading) {
    els.settingsNetHeading.textContent = `Network & Node RPC (${net})`;
  }
  if (els.setRpcUrlLabel) {
    els.setRpcUrlLabel.textContent = `RPC / Electrum URL (${net})`;
  }
  if (els.setRpcUrl) {
    els.setRpcUrl.placeholder =
      net === 'devnet' ? 'http://127.0.0.1:50001' : `https://... (${net} Electrum or RPC)`;
  }
  if (els.sendTo) {
    els.sendTo.placeholder = `${hrp}1...`;
  }
  if (els.advVaultInput) {
    els.advVaultInput.placeholder = `${hrp}1z...`;
  }
}

function updateRpcBadge(nodeStatus) {
  if (nodeStatus?.networkMismatch) {
    const actual = nodeStatus.network ? `: ${nodeStatus.network}` : '';
    els.rpcBadge.textContent = `wrong net${actual}`;
    els.rpcBadge.className = 'pill pill-off';
    return;
  }
  if (nodeStatus?.online) {
    const h = nodeStatus.info?.tip_height ?? nodeStatus.info?.tipHeight ?? nodeStatus.info?.height;
    if (nodeStatus.mode === 'read-only') {
      els.rpcBadge.textContent = h != null ? `read-only #${h}` : 'read-only';
      els.rpcBadge.className = 'pill pill-ro';
    } else {
      els.rpcBadge.textContent = h != null ? `RPC #${h}` : 'RPC online';
      els.rpcBadge.className = 'pill pill-on';
    }
  } else {
    els.rpcBadge.textContent = 'offline';
    els.rpcBadge.className = 'pill pill-off';
  }
}

function renderSites(origins = []) {
  els.sitesList.textContent = '';
  if (origins.length === 0) {
    els.sitesEmpty.classList.remove('hidden');
    return;
  }
  els.sitesEmpty.classList.add('hidden');
  for (const origin of origins) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = origin;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'disconnect';
    btn.textContent = 'Revoke';
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'popup_disconnectOrigin', origin }, (res) => {
        if (res?.ok) renderSites(res.connectedOrigins);
      });
    });
    li.append(span, btn);
    els.sitesList.appendChild(li);
  }
}

let balanceReqSeq = 0;
let historyReqSeq = 0;
let vaultReqSeq = 0;

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showStatus(true, okMsg);
  } catch (err) {
    showStatus(false, err?.message || 'Clipboard copy failed');
  }
}

let activeLayer = 'l1';
let ecashState = null;
let selectedFederationId = null;
let ecashUnit = 'xsl';
let activeDepositQuote = null;
let wdSpeed = 'batched';
let lastInspectedToken = '';
let lastInspectedResult = null;

function switchWalletLayer(layer) {
  activeLayer = layer;
  for (const p of els.layerPills) p.classList.toggle('active', p.dataset.layer === layer);
  els.tabWallet.classList.toggle('hidden', layer !== 'l1');
  els.tabEcash?.classList.toggle('hidden', layer !== 'ecash');
  els.tabMultisig?.classList.toggle('hidden', layer !== 'vaults');
  if (layer === 'vaults') refreshVaultBalance();
  if (layer === 'ecash') refreshEcashState();
}

function showEcashPanel(which) {
  const map = {
    addmint: els.ecashPanelAddMint,
    send: els.ecashPanelSend,
    receive: els.ecashPanelReceive,
    deposit: els.ecashPanelDeposit,
    withdraw: els.ecashPanelWithdraw,
  };
  for (const [k, el] of Object.entries(map)) {
    el?.classList.toggle('hidden', k !== which);
  }
}

function renderEcashHero() {
  if (!ecashState || !els.ecashBalanceVal) return;
  const feds = ecashState.federations || [];
  if (!selectedFederationId && feds.length > 0) {
    selectedFederationId = feds[0].federationId;
  } else if (selectedFederationId && !feds.some((f) => f.federationId === selectedFederationId)) {
    selectedFederationId = feds[0]?.federationId || null;
  }
  const active = feds.find((f) => f.federationId === selectedFederationId) || null;
  const availXsl = active ? active.availableXsl : ecashState.totalAvailableXsl || '0';
  const availGrains = active ? active.availableGrains : ecashState.totalAvailableGrains || '0';
  const noteCount = active ? active.noteCount : 0;

  if (ecashUnit === 'grains') {
    els.ecashBalanceVal.textContent = availGrains;
    els.ecashBalanceUnit.textContent = 'grains';
    els.ecashBalanceSub.textContent = `℈${availXsl} XSL`;
  } else {
    els.ecashBalanceVal.textContent = availXsl;
    els.ecashBalanceUnit.textContent = 'XSL';
    els.ecashBalanceSub.textContent = `${availGrains} grains`;
  }
  els.ecashNoteCount.textContent = `${noteCount} coin${noteCount === 1 ? '' : 's'}`;

  // Mint selector chips + "+ Add Mint"
  els.ecashMintChips.textContent = '';
  for (const f of feds) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mint-chip ${f.federationId === selectedFederationId ? 'active' : ''}`;
    btn.textContent = f.name;
    btn.addEventListener('click', () => {
      selectedFederationId = f.federationId;
      renderEcashHero();
      renderEcashMints();
    });
    els.ecashMintChips.appendChild(btn);
  }
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'mint-chip add';
  addBtn.textContent = '+ Add Mint';
  addBtn.addEventListener('click', () => {
    if (!els.ecashMintUrl.value && ecashState?.defaultMintUrl) {
      els.ecashMintUrl.value = ecashState.defaultMintUrl;
    }
    showEcashPanel('addmint');
  });
  els.ecashMintChips.appendChild(addBtn);

  const hasMint = Boolean(active);
  const availBig = BigInt(availGrains || '0');
  els.ecashOpenSendBtn.disabled = !hasMint || availBig <= 0n;
  els.ecashOpenDepositBtn.disabled = !hasMint;
  els.ecashOpenWithdrawBtn.disabled = !hasMint || availBig < 5000n;
}

function renderEcashMints() {
  if (!els.ecashMintsList || !ecashState) return;
  els.ecashMintsList.textContent = '';
  const feds = ecashState.federations || [];
  if (feds.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'tx-empty';
    empty.textContent = 'No eCash mints connected yet. Click "+ Add Mint" above.';
    els.ecashMintsList.appendChild(empty);
    return;
  }
  for (const f of feds) {
    const row = document.createElement('div');
    row.className = 'mint-row';
    const info = document.createElement('div');
    info.className = 'mint-row-info';
    const name = document.createElement('div');
    name.className = 'mint-row-name';
    let safePrimaryUrl = '';
    if (f.primaryUrl) {
      try {
        const parsed = new URL(f.primaryUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          safePrimaryUrl = parsed.href;
        }
      } catch {
        safePrimaryUrl = '';
      }
    }
    if (safePrimaryUrl) {
      const link = document.createElement('a');
      link.href = safePrimaryUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'tx-copy';
      link.style.color = 'var(--text)';
      link.style.fontSize = '0.85rem';
      link.style.fontWeight = '600';
      link.textContent = `${f.name} ↗`;
      link.title = `Open mint gateway: ${safePrimaryUrl}`;
      name.appendChild(link);
    } else {
      name.textContent = f.name;
    }
    if (f.federationId === selectedFederationId) {
      const pill = document.createElement('span');
      pill.className = 'tx-pill confirmed';
      pill.textContent = 'Active';
      name.appendChild(pill);
    }
    const meta = document.createElement('div');
    meta.className = 'mint-row-meta';
    const quorum = f.custodyMode === 'single_node_dev' ? 'Test mint' : `${f.threshold}-of-${f.totalGuardians} guardians`;
    const metaText = document.createElement('span');
    metaText.textContent = `${f.availableXsl} XSL · ${quorum} · `;
    const fedBtn = document.createElement('button');
    fedBtn.type = 'button';
    fedBtn.className = 'tx-copy';
    fedBtn.textContent = `fed: ${f.federationId.slice(0, 8)}…${f.federationId.slice(-6)}`;
    fedBtn.title = `Copy full federation ID: ${f.federationId}`;
    fedBtn.addEventListener('click', () => copyText(f.federationId, 'Federation ID copied!'));
    meta.append(metaText, fedBtn);
    info.append(name, meta);

    const actions = document.createElement('div');
    actions.className = 'mint-row-actions';
    const syncBtn = document.createElement('button');
    syncBtn.type = 'button';
    syncBtn.className = 'mini-btn';
    syncBtn.textContent = 'Sync';
    syncBtn.addEventListener('click', () => {
      showStatus(true, `Syncing ${f.name}...`);
      chrome.runtime.sendMessage({ type: 'popup_ecashSyncMint', federationId: f.federationId }, (res) => {
        if (!res?.ok) return showStatus(false, res?.error || 'Sync failed');
        showStatus(true, `Synced ${f.name}`);
        refreshEcashState();
      });
    });
    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'mini-btn';
    recBtn.textContent = 'Recover';
    recBtn.title = 'Recover balance from 24-word backup phrase';
    recBtn.addEventListener('click', () => {
      showStatus(true, `Scanning ${f.name} for recoverable notes...`);
      chrome.runtime.sendMessage({ type: 'popup_ecashRestoreMint', federationId: f.federationId }, (res) => {
        if (!res?.ok) return showStatus(false, res?.error || 'Recovery failed');
        showStatus(true, `Recovered ${res.recoveredXsl} XSL (${res.recoveredCount} note(s))`);
        refreshEcashState();
      });
    });
    const rmBtn = document.createElement('button');
    rmBtn.type = 'button';
    rmBtn.className = 'disconnect';
    rmBtn.textContent = 'Remove';
    rmBtn.addEventListener('click', () => {
      const warn =
        f.noteCount > 0 || BigInt(f.availableGrains || '0') > 0n
          ? `Remove ${f.name}?\n\nBalance: ${f.availableXsl} XSL (${f.noteCount} coin(s)).\nYou can recover unspent coins later using your 24-word backup phrase.`
          : `Remove ${f.name} from this wallet?`;
      if (!window.confirm(warn)) return;
      chrome.runtime.sendMessage({ type: 'popup_ecashRemoveMint', federationId: f.federationId }, (res) => {
        if (!res?.ok) return showStatus(false, res?.error || 'Failed to remove mint');
        if (selectedFederationId === f.federationId) selectedFederationId = null;
        showStatus(true, `Removed ${f.name}`);
        refreshEcashState();
      });
    });
    actions.append(syncBtn, recBtn, rmBtn);
    row.append(info, actions);
    els.ecashMintsList.appendChild(row);
  }
}

function renderEcashActivity() {
  if (!els.ecashActivityList || !ecashState) return;
  els.ecashActivityList.textContent = '';
  const items = ecashState.activity || [];
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'tx-empty';
    empty.textContent = 'No eCash activity yet.';
    els.ecashActivityList.appendChild(empty);
    return;
  }
  for (const a of items.slice(0, 10)) {
    const row = document.createElement('div');
    row.className = 'tx-row';
    const icon = document.createElement('div');
    icon.className = `tx-icon ${a.direction === 'out' ? 'out' : 'in'}`;
    icon.textContent = a.direction === 'out' ? '↗' : '↙';
    const main = document.createElement('div');
    main.className = 'tx-main';
    const top = document.createElement('div');
    top.className = 'tx-top';
    const label = document.createElement('span');
    label.textContent = a.label || a.kind;
    const pill = document.createElement('span');
    const isOk = a.status === 'confirmed' || a.status === 'ISSUED' || a.status === 'CONFIRMED';
    pill.className = `tx-pill ${isOk ? 'confirmed' : 'pending'}`;
    pill.textContent = isOk ? 'Confirmed' : String(a.status || 'Pending');
    top.append(label, pill);
    const meta = document.createElement('div');
    meta.className = 'tx-meta';
    const metaParts = [];
    const ts = formatTxTime(a.timestamp);
    if (ts) metaParts.push(ts);
    if (a.feeXsl && a.feeXsl !== '0') metaParts.push(`fee ${a.feeXsl} XSL`);
    if (a.quoteId) metaParts.push(a.quoteId);
    meta.textContent = metaParts.join(' · ');
    if (a.federationId) {
      const fedBtn = document.createElement('button');
      fedBtn.type = 'button';
      fedBtn.className = 'tx-copy';
      fedBtn.textContent = `· fed ${a.federationId.slice(0, 6)}…`;
      fedBtn.title = `Copy federation ID: ${a.federationId}`;
      fedBtn.addEventListener('click', () => copyText(a.federationId, 'Federation ID copied!'));
      meta.appendChild(fedBtn);
    }
    main.append(top, meta);
    const amt = document.createElement('div');
    amt.className = `tx-amt ${a.direction === 'out' ? 'out' : 'in'}`;
    amt.textContent = a.amountXsl ? `${a.direction === 'out' ? '-' : '+'}${a.amountXsl} XSL` : '';
    row.append(icon, main, amt);
    els.ecashActivityList.appendChild(row);
  }
}

function refreshEcashState() {
  chrome.runtime.sendMessage({ type: 'popup_ecashGetState' }, (res) => {
    if (!res?.ok) {
      if (els.ecashMintsList) {
        els.ecashMintsList.textContent = '';
        const div = document.createElement('div');
        div.className = 'tx-empty';
        div.textContent = res?.error || 'eCash unavailable';
        els.ecashMintsList.appendChild(div);
      }
      return;
    }
    ecashState = res;
    renderEcashHero();
    renderEcashMints();
    renderEcashActivity();
  });
}

function switchAppTab(which) {
  for (const t of els.appTabs) t.classList.toggle('active', t.dataset.appTab === which);
  const inWallet = which === 'wallet';
  els.layerSwitcher?.classList.toggle('hidden', !inWallet);
  els.tabSign.classList.toggle('hidden', which !== 'sign');
  els.tabSettings.classList.toggle('hidden', which !== 'settings');
  if (inWallet) {
    switchWalletLayer(activeLayer);
  } else {
    els.tabWallet.classList.add('hidden');
    els.tabEcash?.classList.add('hidden');
    els.tabMultisig?.classList.add('hidden');
  }
}

let lastVaultBalance = null;

function renderVaultHero() {
  if (!els.msBalanceSpendable || !lastVaultBalance) return;
  if (ecashUnit === 'grains') {
    els.msBalanceSpendable.textContent = lastVaultBalance.spendableGrains;
    if (els.msBalanceUnit) els.msBalanceUnit.textContent = 'grains';
  } else {
    els.msBalanceSpendable.textContent = lastVaultBalance.spendableXsl;
    if (els.msBalanceUnit) els.msBalanceUnit.textContent = 'XSL';
  }
}

function showVaultPanel(which) {
  const map = {
    setup: els.msPanelSetup,
    propose: els.msPanelPropose,
    cosign: els.msPanelCosign,
  };
  for (const [k, el] of Object.entries(map)) {
    el?.classList.toggle('hidden', k !== which);
  }
}

function updateVaultSteps() {
  const raw = (els.msPartialJson?.value || '').trim();
  let parsed = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  const threshold = Number(
    parsed?.multisig_descriptors?.[0]?.threshold ?? els.msThreshold?.value ?? 2,
  );
  const sigCount = Array.isArray(parsed?.signatures) ? parsed.signatures.length : 0;
  const hasProposal = Boolean(parsed?.spent_inputs?.length && parsed?.outputs?.length);
  const ready = hasProposal && sigCount >= threshold;

  if (els.msStep1) {
    els.msStep1.className = `v-step ${hasProposal ? 'done' : 'active'}`;
  }
  if (els.msStep2) {
    els.msStep2.textContent = `2. Sign (${sigCount}/${threshold})`;
    els.msStep2.className = `v-step ${ready ? 'done' : hasProposal ? 'active' : ''}`;
  }
  if (els.msStep3) {
    els.msStep3.className = `v-step ${ready ? 'active' : ''}`;
  }
  if (els.msSigMeter && els.msSigStatus && els.msSigCount) {
    els.msSigMeter.classList.toggle('ready', ready);
    els.msSigCount.textContent = `${sigCount} / ${threshold}`;
    if (!hasProposal) {
      els.msSigStatus.textContent = 'No proposal loaded yet';
    } else if (ready) {
      els.msSigStatus.textContent = 'Ready to finalize & broadcast!';
    } else {
      els.msSigStatus.textContent = `Need ${threshold - sigCount} more signature(s)`;
    }
  }
  if (els.msFinalizeBtn) {
    els.msFinalizeBtn.disabled = !ready;
  }
}

function refreshVaultBalance() {
  if (!els.msVaultCard || !els.msBalanceSpendable) return;
  const seq = ++vaultReqSeq;
  chrome.runtime.sendMessage({ type: 'popup_getVaultBalance' }, (res) => {
    if (seq !== vaultReqSeq) return;
    if (!res?.ok) {
      lastVaultBalance = null;
      els.msBalanceSpendable.textContent = '—';
      if (els.msBalanceUnit) els.msBalanceUnit.textContent = ecashUnit === 'grains' ? 'grains' : 'XSL';
      els.msBalanceMeta.textContent = res?.error || 'Click Setup Vault to configure';
      return;
    }
    lastVaultBalance = res;
    renderVaultHero();
    const parts = [`${res.spendableCount} spendable UTXO(s)`];
    if (res.pendingCount > 0) parts.push(`${res.pendingCount} pending`);
    els.msBalanceMeta.textContent = parts.join(' · ');
  });
}

function populateApp(state) {
  const net = state.network || 'devnet';
  applyNetworkLabels(net);
  els.mainNet.value = net;
  if (els.setNetwork) els.setNetwork.value = net;
  els.mainAddr.textContent = state.address || '';
  refreshBalance();
  els.setRpcUrl.value = state.rpcUrl || '';
  els.setRpcCookie.value = state.rpcCookie || '';
  els.setAutoLock.value = String(state.autoLockMinutes ?? 15);
  els.advPubkey.value = state.publicKeyHex || '';
  els.advVaultInput.value = state.vaultAddress || '';
  if (els.msSendTo) els.msSendTo.placeholder = `${NETWORK_HRP[net] || 'dxsl'}1...`;
  if (state.vaultAddress) {
    els.mainVaultAddr.textContent = state.vaultAddress;
    els.vaultBanner.classList.remove('hidden');
    if (els.msVaultCard) {
      els.msVaultAddr.textContent = state.vaultAddress;
      if (state.vaultDescriptor) {
        const desc = state.vaultDescriptor;
        els.msVaultBadge.textContent = `v2 ${desc.threshold}-of-${desc.pubkeys_hex.length} Multisig Vault`;
        if (!els.msPubkeys.value.trim()) {
          els.msPubkeys.value = desc.pubkeys_hex.join('\n');
        }
        els.msThreshold.value = String(desc.threshold);
      } else {
        els.msVaultBadge.textContent = 'v2 Multisig Vault (watch-only)';
      }
      refreshVaultBalance();
    }
  } else {
    lastVaultBalance = null;
    els.vaultBanner.classList.add('hidden');
    if (els.msVaultAddr) els.msVaultAddr.textContent = 'No vault configured yet — click Setup Vault below.';
    if (els.msVaultBadge) els.msVaultBadge.textContent = 'v2 Multisig Vault';
    if (els.msBalanceSpendable) els.msBalanceSpendable.textContent = '—';
    if (els.msBalanceMeta) els.msBalanceMeta.textContent = '';
  }
  updateVaultSteps();
  renderSites(state.connectedOrigins);
  if (!populateApp._hashApplied) {
    populateApp._hashApplied = true;
    if (window.location.hash === '#settings') switchAppTab('settings');
    else if (window.location.hash === '#sign') switchAppTab('sign');
    else if (window.location.hash === '#multisig') {
      activeLayer = 'vaults';
      switchAppTab('wallet');
    } else if (window.location.hash === '#ecash') {
      activeLayer = 'ecash';
      switchAppTab('wallet');
    } else if (els.tabSettings.classList.contains('hidden') && els.tabSign.classList.contains('hidden')) {
      switchAppTab('wallet');
    }
  }
}

function refresh() {
  chrome.runtime.sendMessage({ type: 'popup_getState' }, (res) => {
    if (!res?.ok) return;
    updateRpcBadge(res.nodeStatus);
    if (!res.hasVault) {
      showView('onboard');
    } else if (!res.unlocked) {
      els.unlockAddr.textContent = res.state.address || '';
      showView('unlock');
    } else {
      populateApp(res.state);
      showView('app');
    }
  });
}

for (const tab of els.onboardTabs) {
  tab.addEventListener('click', () => {
    clearStatus();
    for (const t of els.onboardTabs) t.classList.toggle('active', t === tab);
    const which = tab.dataset.onboardTab;
    els.createForm.classList.toggle('hidden', which !== 'create');
    els.importForm.classList.toggle('hidden', which !== 'import');
    els.wjForm.classList.toggle('hidden', which !== 'walletjson');
  });
}

for (const tab of els.appTabs) {
  tab.addEventListener('click', () => {
    clearStatus();
    switchAppTab(tab.dataset.appTab);
  });
}

for (const pill of els.layerPills) {
  pill.addEventListener('click', () => {
    clearStatus();
    switchWalletLayer(pill.dataset.layer);
  });
}

// eCash controls
for (const btn of document.querySelectorAll('.ecash-close-panel')) {
  btn.addEventListener('click', () => showEcashPanel(null));
}

let lastL1Balance = null;

function renderL1Hero() {
  if (!els.balanceSpendable || !lastL1Balance) return;
  if (ecashUnit === 'grains') {
    els.balanceSpendable.textContent = lastL1Balance.spendableGrains;
    if (els.balanceUnit) els.balanceUnit.textContent = 'grains';
  } else {
    els.balanceSpendable.textContent = lastL1Balance.spendableXsl;
    if (els.balanceUnit) els.balanceUnit.textContent = 'XSL';
  }
}

els.l1HeroToggle?.addEventListener('click', () => {
  ecashUnit = ecashUnit === 'xsl' ? 'grains' : 'xsl';
  renderL1Hero();
  renderEcashHero();
  renderVaultHero();
});

els.ecashHeroToggle?.addEventListener('click', () => {
  ecashUnit = ecashUnit === 'xsl' ? 'grains' : 'xsl';
  renderL1Hero();
  renderEcashHero();
  renderVaultHero();
});

els.ecashOpenSendBtn?.addEventListener('click', () => showEcashPanel('send'));
els.ecashOpenReceiveBtn?.addEventListener('click', () => showEcashPanel('receive'));
els.ecashOpenDepositBtn?.addEventListener('click', () => showEcashPanel('deposit'));
els.ecashOpenWithdrawBtn?.addEventListener('click', () => showEcashPanel('withdraw'));
els.ecashRefreshBtn?.addEventListener('click', refreshEcashState);

els.ecashJoinBtn?.addEventListener('click', () => {
  const gatewayUrl = els.ecashMintUrl.value.trim();
  const restore = els.ecashRestoreToggle.checked;
  if (!gatewayUrl) return showStatus(false, 'Enter a mint gateway URL');
  showStatus(true, restore ? 'Connecting & restoring balance...' : 'Connecting to mint...');
  chrome.runtime.sendMessage({ type: 'popup_ecashJoinMint', gatewayUrl, restore }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Failed to connect mint');
    selectedFederationId = res.federationId;
    els.ecashMintUrl.value = '';
    els.ecashRestoreToggle.checked = false;
    showEcashPanel(null);
    showStatus(
      true,
      res.recoveredXsl != null
        ? `Connected ${res.name} (recovered ${res.recoveredXsl} XSL)`
        : `Connected ${res.name}`,
    );
    refreshEcashState();
  });
});

els.ecashSendBtn?.addEventListener('click', () => {
  if (!selectedFederationId) return showStatus(false, 'Connect a mint first');
  const amountXsl = els.ecashSendAmount.value.trim();
  const memo = els.ecashSendMemo.value.trim();
  if (!amountXsl) return showStatus(false, 'Enter an amount');
  const origLabel = els.ecashSendBtn.textContent;
  els.ecashSendBtn.disabled = true;
  els.ecashSendBtn.textContent = 'Generating STARK proof...';
  showStatus(true, 'Creating eCash payment code (STARK proof may take ~10–30s)...');
  chrome.runtime.sendMessage(
    { type: 'popup_ecashSend', federationId: selectedFederationId, amountXsl, memo },
    (res) => {
      els.ecashSendBtn.disabled = false;
      els.ecashSendBtn.textContent = origLabel;
      if (!res?.ok) return showStatus(false, res?.error || 'eCash send failed');
      els.ecashSendToken.value = res.token;
      els.ecashSendResult.classList.remove('hidden');
      showStatus(true, `Payment ready (${res.amountXsl} XSL, fee ${res.feeXsl} XSL)`);
      refreshEcashState();
    },
  );
});

els.ecashCopyTokenBtn?.addEventListener('click', () => copyText(els.ecashSendToken.value, 'Payment code copied!'));

els.ecashRecvToken?.addEventListener('input', () => {
  if (els.ecashRecvToken.value.trim() !== lastInspectedToken) {
    els.ecashRecvPreview.classList.add('hidden');
    els.ecashAutoJoinWrap.classList.add('hidden');
    els.ecashAutoJoinCheck.checked = false;
    lastInspectedResult = null;
  }
});

els.ecashInspectBtn?.addEventListener('click', () => {
  const tokenStr = els.ecashRecvToken.value.trim();
  if (!tokenStr) return showStatus(false, 'Paste a payment code first');
  chrome.runtime.sendMessage({ type: 'popup_ecashInspectToken', tokenStr }, (res) => {
    if (!res?.ok) {
      lastInspectedToken = '';
      lastInspectedResult = null;
      return showStatus(false, res?.error || 'Invalid payment code');
    }
    const t = res.token;
    lastInspectedToken = tokenStr;
    lastInspectedResult = t;
    els.ecashRecvPreview.textContent = [
      `Amount: ${t.amountXsl} XSL (${t.noteCount} note(s))`,
      `Mint:   ${t.mintHost}`,
      t.memo ? `Note:   ${t.memo}` : null,
      t.alreadyJoined ? 'Mint already connected' : 'Mint not connected yet — check below to trust & join',
    ]
      .filter(Boolean)
      .join('\n');
    els.ecashRecvPreview.classList.remove('hidden');
    els.ecashAutoJoinWrap.classList.toggle('hidden', t.alreadyJoined);
    clearStatus();
  });
});

els.ecashRecvBtn?.addEventListener('click', () => {
  const tokenStr = els.ecashRecvToken.value.trim();
  if (!tokenStr) return showStatus(false, 'Paste a payment code first');
  if (!lastInspectedResult || tokenStr !== lastInspectedToken) {
    return showStatus(false, 'Click Inspect Code and review the mint, amount, and memo first');
  }
  const origLabel = els.ecashRecvBtn.textContent;
  els.ecashRecvBtn.disabled = true;
  els.ecashRecvBtn.textContent = 'Generating STARK proof...';
  showStatus(true, 'Claiming eCash payment (STARK proof may take ~10–30s)...');
  chrome.runtime.sendMessage(
    { type: 'popup_ecashReceive', tokenStr, autoJoin: els.ecashAutoJoinCheck.checked },
    (res) => {
      els.ecashRecvBtn.disabled = false;
      els.ecashRecvBtn.textContent = origLabel;
      if (!res?.ok) return showStatus(false, res?.error || 'Failed to receive eCash');
      els.ecashRecvToken.value = '';
      els.ecashRecvPreview.classList.add('hidden');
      els.ecashAutoJoinWrap.classList.add('hidden');
      els.ecashAutoJoinCheck.checked = false;
      lastInspectedToken = '';
      lastInspectedResult = null;
      selectedFederationId = res.federationId;
      showEcashPanel(null);
      showStatus(true, `Received ${res.amountXsl} XSL into eCash!`);
      refreshEcashState();
    },
  );
});

els.ecashDepQuoteBtn?.addEventListener('click', () => {
  if (!selectedFederationId) return showStatus(false, 'Connect a mint first');
  const amountXsl = els.ecashDepAmount.value.trim();
  if (!amountXsl) return showStatus(false, 'Enter deposit amount');
  showStatus(true, 'Requesting deposit address...');
  chrome.runtime.sendMessage(
    { type: 'popup_ecashRequestDeposit', federationId: selectedFederationId, amountXsl },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Deposit quote failed');
      activeDepositQuote = { federationId: selectedFederationId, ...res.quote };
      els.ecashDepAddr.value = res.quote.address;
      const conf = `${res.quote.confirmations ?? 0} of ${res.quote.requiredConfirmations ?? 6}`;
      els.ecashDepStatus.textContent = `Status: ${res.quote.state} · Confirmations: ${conf} · Send ${res.quote.amountXsl} XSL to:`;
      els.ecashDepClaimBtn.classList.toggle('hidden', res.quote.state !== 'PAID');
      els.ecashDepPayBtn?.classList.toggle('hidden', res.quote.state !== 'UNPAID');
      els.ecashDepResult.classList.remove('hidden');
      clearStatus();
      refreshEcashState();
    },
  );
});

els.ecashDepCopyBtn?.addEventListener('click', () => copyText(els.ecashDepAddr.value, 'Deposit address copied!'));

els.ecashDepPayBtn?.addEventListener('click', () => {
  if (!activeDepositQuote) return;
  els.sendMax.checked = false;
  els.sendAmount.disabled = false;
  els.sendAmount.placeholder = '0.0025';
  els.sendTo.value = activeDepositQuote.address;
  els.sendAmount.value = activeDepositQuote.amountXsl;
  switchWalletLayer('l1');
  showToast(true, 'Deposit prefilled in L1 Send — review and send!');
});

els.ecashDepCheckBtn?.addEventListener('click', () => {
  if (!activeDepositQuote) return;
  chrome.runtime.sendMessage(
    {
      type: 'popup_ecashCheckDeposit',
      federationId: activeDepositQuote.federationId,
      quoteId: activeDepositQuote.quoteId,
    },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Status check failed');
      activeDepositQuote.state = res.quote.state;
      const conf = `${res.quote.confirmations ?? 0} of ${res.quote.requiredConfirmations ?? 6}`;
      els.ecashDepStatus.textContent = `Status: ${res.quote.state} · Confirmations: ${conf} · Amount: ${res.quote.amountXsl} XSL`;
      els.ecashDepClaimBtn.classList.toggle('hidden', res.quote.state !== 'PAID');
      els.ecashDepPayBtn?.classList.toggle('hidden', res.quote.state !== 'UNPAID');
      showStatus(true, `Deposit status: ${res.quote.state} (${conf})`);
    },
  );
});

els.ecashDepClaimBtn?.addEventListener('click', () => {
  if (!activeDepositQuote) return;
  showStatus(true, 'Adding deposit to eCash balance...');
  chrome.runtime.sendMessage(
    {
      type: 'popup_ecashClaimDeposit',
      federationId: activeDepositQuote.federationId,
      quoteId: activeDepositQuote.quoteId,
    },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Claim failed');
      activeDepositQuote = null;
      els.ecashDepResult.classList.add('hidden');
      showEcashPanel(null);
      showStatus(true, `Added ${res.amountXsl} XSL to eCash!`);
      refreshEcashState();
    },
  );
});

els.ecashWdSelfBtn?.addEventListener('click', () => {
  els.ecashWdTo.value = els.mainAddr.textContent || '';
});

for (const pill of els.ecashWdSpeedPills) {
  pill.addEventListener('click', () => {
    wdSpeed = pill.dataset.wdSpeed;
    for (const p of els.ecashWdSpeedPills) p.classList.toggle('active', p === pill);
  });
}

els.ecashWdBtn?.addEventListener('click', () => {
  if (!selectedFederationId) return showStatus(false, 'Connect a mint first');
  const toAddress = els.ecashWdTo.value.trim();
  const amountXsl = els.ecashWdAmount.value.trim();
  if (!toAddress || !amountXsl) return showStatus(false, 'Enter destination address and amount');
  const origLabel = els.ecashWdBtn.textContent;
  els.ecashWdBtn.disabled = true;
  els.ecashWdBtn.textContent = 'Generating STARK proof...';
  showStatus(true, 'Proving & submitting withdrawal (may take ~10–30s)...');
  chrome.runtime.sendMessage(
    {
      type: 'popup_ecashWithdraw',
      federationId: selectedFederationId,
      toAddress,
      amountXsl,
      speed: wdSpeed,
    },
    (res) => {
      els.ecashWdBtn.disabled = false;
      els.ecashWdBtn.textContent = origLabel;
      if (!res?.ok) return showStatus(false, res?.error || 'Withdrawal failed');
      els.ecashWdResult.textContent = `Withdrawal submitted (${res.state})\nAmount: ${res.amountXsl} XSL\nFee reserve: ${res.feeReserveXsl} XSL\nQuote: ${res.quoteId}`;
      els.ecashWdResult.classList.remove('hidden');
      showStatus(true, `Withdrawal ${res.state}`);
      refreshEcashState();
    },
  );
});

els.byoeMode.addEventListener('change', () => {
  const mode = els.byoeMode.value;
  els.byoeWrap.classList.toggle('hidden', !mode);
  if (mode) {
    els.byoeInput.placeholder = BYOE_PLACEHOLDERS[mode] || 'Enter entropy';
    els.byoeInput.value = sanitizeByoeInput(mode, els.byoeInput.value);
  }
});

els.byoeInput.addEventListener('input', () => {
  const mode = els.byoeMode.value;
  if (!mode) return;
  const cleaned = sanitizeByoeInput(mode, els.byoeInput.value);
  if (cleaned !== els.byoeInput.value) {
    els.byoeInput.value = cleaned;
  }
});

let onboardNetwork = 'devnet';

function applyOnboardExtrasLabels(network) {
  const net = NETWORK_HRP[network] ? network : 'devnet';
  onboardNetwork = net;
  const hrp = NETWORK_HRP[net];
  if (els.onboardRpcHeading) {
    els.onboardRpcHeading.textContent = `1. Electrum / Node RPC for ${net} (optional)`;
  }
  if (els.onboardRpcUrlLabel) {
    els.onboardRpcUrlLabel.textContent = `RPC / Electrum URL (${net})`;
  }
  if (els.onboardRpcUrl) {
    els.onboardRpcUrl.placeholder =
      net === 'devnet'
        ? 'http://127.0.0.1:50001'
        : `https://... (${net} Electrum or RPC)`;
  }
  if (els.onboardRpcHelp) {
    els.onboardRpcHelp.textContent = `Saved for ${net}. Use an scruple-electrum URL with no cookie, or a direct scruple node RPC URL with its .cookie token.`;
  }
  if (els.onboardVaultInput) {
    els.onboardVaultInput.placeholder = `Optional: ${hrp}1z...`;
  }
}

els.createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (els.createPass.value !== els.createPassConfirm.value) {
    return showStatus(false, 'Passphrases do not match');
  }
  showStatus(true, 'Deriving SQIsign keypair & encrypting vault...');
  inOnboardingFlow = true;
  chrome.runtime.sendMessage(
    {
      type: 'popup_createWallet',
      network: els.createNet.value,
      passphrase: els.createPass.value,
      byoeMode: els.byoeMode.value === '' ? null : Number(els.byoeMode.value),
      byoeInput: els.byoeInput.value,
    },
    (res) => {
      if (!res?.ok) {
        inOnboardingFlow = false;
        return showStatus(false, res?.error || 'Failed to create wallet');
      }
      clearStatus();
      els.createPass.value = '';
      els.createPassConfirm.value = '';
      els.byoeInput.value = '';
      els.onboardPubkey.value = res.state?.publicKeyHex || '';
      applyOnboardExtrasLabels(els.createNet.value);
      renderWordGrid(els.backupGrid, res.mnemonic);
      showView('backup');
    },
  );
});

els.importForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (els.importPass.value !== els.importPassConfirm.value) {
    return showStatus(false, 'Passphrases do not match');
  }
  const mnemonic = importInputs.map((i) => i.value.trim().toLowerCase()).join(' ');
  showStatus(true, 'Recovering SQIsign keypair & encrypting vault...');
  inOnboardingFlow = true;
  chrome.runtime.sendMessage(
    {
      type: 'popup_importMnemonic',
      network: els.importNet.value,
      mnemonic,
      passphrase: els.importPass.value,
    },
    (res) => {
      if (!res?.ok) {
        inOnboardingFlow = false;
        return showStatus(false, res?.error || 'Import failed');
      }
      clearStatus();
      els.importPass.value = '';
      els.importPassConfirm.value = '';
      importInputs.forEach((inp) => { inp.value = ''; });
      els.onboardPubkey.value = res.state?.publicKeyHex || '';
      applyOnboardExtrasLabels(els.importNet.value);
      showView('extras');
    },
  );
});

let loadedWalletJsonText = '';
els.wjFile.addEventListener('change', async () => {
  const file = els.wjFile.files?.[0];
  if (!file) {
    loadedWalletJsonText = '';
    els.wjFilePassWrap.classList.add('hidden');
    return;
  }
  const text = await file.text();
  try {
    const parsed = JSON.parse(text);
    loadedWalletJsonText = text;
    els.wjFilePassWrap.classList.toggle('hidden', !parsed.encrypted);
    clearStatus();
  } catch {
    loadedWalletJsonText = '';
    els.wjFilePassWrap.classList.add('hidden');
    showStatus(false, 'Selected file is not valid JSON');
  }
});

els.wjForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!loadedWalletJsonText) return showStatus(false, 'Select a valid wallet.json file first');
  if (els.wjPass.value !== els.wjPassConfirm.value) {
    return showStatus(false, 'Passphrases do not match');
  }
  showStatus(true, 'Importing wallet.json & encrypting vault...');
  inOnboardingFlow = true;
  chrome.runtime.sendMessage(
    {
      type: 'popup_importWalletJson',
      network: els.wjNet.value,
      walletJsonText: loadedWalletJsonText,
      filePassphrase: els.wjFilePass.value,
      newPassphrase: els.wjPass.value,
    },
    (res) => {
      if (!res?.ok) {
        inOnboardingFlow = false;
        return showStatus(false, res?.error || 'wallet.json import failed');
      }
      clearStatus();
      loadedWalletJsonText = '';
      els.wjFile.value = '';
      els.wjFilePass.value = '';
      els.wjPass.value = '';
      els.wjPassConfirm.value = '';
      els.onboardPubkey.value = res.state?.publicKeyHex || '';
      applyOnboardExtrasLabels(els.wjNet.value);
      showView('extras');
    },
  );
});

els.doneBackupBtn.addEventListener('click', () => {
  clearStatus();
  showView('extras');
});

els.onboardCopyPk.addEventListener('click', () => copyText(els.onboardPubkey.value, '83-byte SQIsign pubkey copied!'));

els.skipExtrasBtn.addEventListener('click', () => {
  inOnboardingFlow = false;
  clearStatus();
  refresh();
});

els.saveExtrasBtn.addEventListener('click', () => {
  inOnboardingFlow = false;
  const rpcUrl = els.onboardRpcUrl.value.trim();
  const rpcCookie = els.onboardRpcCookie.value.trim();
  const vault = els.onboardVaultInput.value.trim();

  chrome.runtime.sendMessage({ type: 'popup_setRpc', network: onboardNetwork, rpcUrl, rpcCookie }, (rpcRes) => {
    if (!rpcRes?.ok) return showStatus(false, rpcRes?.error || 'Failed to save RPC');
    if (vault) {
      chrome.runtime.sendMessage({ type: 'popup_setVaultAddress', vaultAddress: vault }, (vRes) => {
        if (!vRes?.ok) return showStatus(false, vRes?.error || 'Invalid v2 vault address');
        clearStatus();
        refresh();
      });
    } else {
      clearStatus();
      refresh();
    }
  });
});

els.unlockForm.addEventListener('submit', (e) => {
  e.preventDefault();
  showStatus(true, 'Unlocking vault...');
  chrome.runtime.sendMessage({ type: 'popup_unlock', passphrase: els.unlockPass.value }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Unlock failed');
    els.unlockPass.value = '';
    clearStatus();
    refresh();
  });
});

els.lockBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'popup_lock' }, () => {
    els.revealBox.classList.add('hidden');
    els.revealBox.textContent = '';
    if (els.revealPass) els.revealPass.value = '';
    if (els.exportPass) els.exportPass.value = '';
    if (els.signMessage) els.signMessage.value = '';
    if (els.signProof) els.signProof.value = '';
    els.signOutput?.classList.add('hidden');
    clearStatus();
    refresh();
  });
});

function handleNetworkSwitch(network) {
  chrome.runtime.sendMessage({ type: 'popup_setNetwork', network }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Failed to switch network');
    els.sendResult?.classList.add('hidden');
    if (els.sendTo) els.sendTo.value = '';
    if (els.msSendTo) els.msSendTo.value = '';
    if (els.msPartialJson) els.msPartialJson.value = '';
    els.msResult?.classList.add('hidden');
    selectedFederationId = '';
    ecashState = null;
    activeDepositQuote = null;
    els.ecashSendResult?.classList.add('hidden');
    els.ecashRecvPreview?.classList.add('hidden');
    els.ecashAutoJoinWrap?.classList.add('hidden');
    els.ecashDepResult?.classList.add('hidden');
    els.ecashWdResult?.classList.add('hidden');
    showEcashPanel(null);
    if (res.state) populateApp(res.state);
    else {
      applyNetworkLabels(res.network);
      els.mainAddr.textContent = res.address;
      refreshBalance();
    }
    if (activeLayer === 'ecash') refreshEcashState();
    if (res.nodeStatus) updateRpcBadge(res.nodeStatus);
    if (res.nodeStatus?.networkMismatch) {
      showStatus(false, `Switched to ${res.network}, but server reports a different network`);
    } else {
      showStatus(true, `Switched to ${res.network}`);
    }
  });
}

els.mainNet.addEventListener('change', () => handleNetworkSwitch(els.mainNet.value));
els.setNetwork?.addEventListener('change', () => handleNetworkSwitch(els.setNetwork.value));

els.copyAddrBtn.addEventListener('click', () => copyText(els.mainAddr.textContent, 'Address copied!'));

els.copyVaultBtn.addEventListener('click', () => copyText(els.mainVaultAddr.textContent, 'Vault address copied!'));

els.saveRpcBtn.addEventListener('click', () => {
  const rpcUrl = els.setRpcUrl.value.trim();
  chrome.runtime.sendMessage(
    {
      type: 'popup_setRpc',
      network: currentNetwork,
      rpcUrl,
      rpcCookie: els.setRpcCookie.value,
    },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Failed to save RPC settings');
      if (res.state?.rpcUrl != null) els.setRpcUrl.value = res.state.rpcUrl;
      if (res.nodeStatus) updateRpcBadge(res.nodeStatus);
      if (res.nodeStatus?.networkMismatch) {
        showStatus(false, `Saved for ${res.network}, but server reports a different network`);
      } else if (rpcUrl && !res.nodeStatus?.online) {
        showStatus(
          false,
          `Saved for ${res.network}, but unreachable: ${res.nodeStatus?.error || 'Check URL, TLS, or permissions'}`,
        );
      } else {
        showStatus(true, `RPC settings saved for ${res.network}`);
      }
      refreshBalance();
    },
  );
});

els.setAutoLock.addEventListener('change', () => {
  chrome.runtime.sendMessage(
    { type: 'popup_setAutoLock', autoLockMinutes: Number(els.setAutoLock.value) },
    (res) => {
      if (res?.ok) showStatus(true, 'Auto-lock timer updated');
    },
  );
});

els.signBtn.addEventListener('click', () => {
  const message = els.signMessage.value;
  if (!message.trim()) return showStatus(false, 'Enter a message to sign');
  showStatus(true, 'Signing with SQIsign Round-3...');
  chrome.runtime.sendMessage({ type: 'popup_signProof', message }, (res) => {
    if (!res?.ok) {
      if (/wallet is locked/i.test(res?.error || '')) refresh();
      return showStatus(false, res?.error || 'Signing failed');
    }
    clearStatus();
    els.signProof.value = JSON.stringify(res.proof, null, 2);
    els.signOutput.classList.remove('hidden');
  });
});

els.copyProofBtn.addEventListener('click', () => copyText(els.signProof.value, 'Proof copied'));

function setVerifyResult(ok, text) {
  els.verifyResult.textContent = text;
  els.verifyResult.className = `status ${ok ? 'ok' : 'err'}`;
}

els.verifyBtn.addEventListener('click', () => {
  let proof;
  try {
    proof = JSON.parse(els.verifyProof.value);
  } catch {
    return setVerifyResult(false, 'Not valid JSON');
  }
  setVerifyResult(true, 'Verifying...');
  chrome.runtime.sendMessage({ type: 'popup_verifyProof', proof }, (res) => {
    if (!res?.ok) return setVerifyResult(false, res?.error || 'Verification failed');
    if (res.valid) {
      setVerifyResult(
        true,
        `VALID — signature verifies and public key matches ${proof.address} (${res.network}).`,
      );
    } else {
      setVerifyResult(false, `INVALID — ${res.reason || 'verification failed'}`);
    }
  });
});

els.revealForm.addEventListener('submit', (e) => {
  e.preventDefault();
  chrome.runtime.sendMessage({ type: 'popup_revealMnemonic', passphrase: els.revealPass.value }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Incorrect passphrase');
    els.revealPass.value = '';
    renderWordGrid(els.revealBox, res.mnemonic);
    els.revealBox.classList.remove('hidden');
    els.hidePhraseBtn.classList.remove('hidden');
    clearStatus();
  });
});

els.hidePhraseBtn.addEventListener('click', () => {
  els.revealBox.textContent = '';
  els.revealBox.classList.add('hidden');
  els.hidePhraseBtn.classList.add('hidden');
});

els.copyPkBtn.addEventListener('click', () => copyText(els.advPubkey.value, '83-byte SQIsign pubkey copied!'));

els.saveVaultBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage(
    { type: 'popup_setVaultAddress', vaultAddress: els.advVaultInput.value },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Invalid vault address');
      refresh();
      showStatus(true, res.vaultAddress ? 'v2 Multisig Vault attached!' : 'Vault cleared');
    },
  );
});

els.resetInitBtn.addEventListener('click', () => {
  els.resetConfirmBox.classList.remove('hidden');
  els.resetConfirmInput.value = '';
  els.resetConfirmInput.focus();
});

els.resetCancelBtn.addEventListener('click', () => {
  els.resetConfirmBox.classList.add('hidden');
  els.resetConfirmInput.value = '';
});

els.resetConfirmBtn.addEventListener('click', () => {
  if (els.resetConfirmInput.value.trim() !== 'WIPE') {
    return showStatus(false, 'Type WIPE to confirm wallet reset');
  }
  chrome.runtime.sendMessage({ type: 'popup_resetWallet' }, () => {
    els.resetConfirmBox.classList.add('hidden');
    clearStatus();
    refresh();
  });
});

function formatTxTime(unixSecs) {
  if (!unixSecs) return '';
  try {
    return new Date(Number(unixSecs) * 1000).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function renderHistory(items = [], emptyText = 'No transactions on this network yet.') {
  if (!els.txHistoryList) return;
  els.txHistoryList.textContent = '';
  if (!items || items.length === 0) {
    const div = document.createElement('div');
    div.className = 'tx-empty';
    div.textContent = emptyText;
    els.txHistoryList.appendChild(div);
    return;
  }
  for (const tx of items) {
    const row = document.createElement('div');
    row.className = 'tx-row';

    const icon = document.createElement('div');
    icon.className = `tx-icon ${tx.direction}`;
    icon.textContent = tx.direction === 'in' ? '↙' : '↗';

    const main = document.createElement('div');
    main.className = 'tx-main';

    const top = document.createElement('div');
    top.className = 'tx-top';
    const label = document.createElement('span');
    label.textContent = tx.direction === 'in' ? 'Received' : 'Sent';
    const pill = document.createElement('span');
    pill.className = `tx-pill ${tx.confirmed ? 'confirmed' : 'pending'}`;
    pill.textContent = tx.confirmed && tx.height != null ? `#${tx.height}` : 'Pending';
    top.append(label, pill);

    const meta = document.createElement('div');
    meta.className = 'tx-meta';
    const shortId = tx.txid ? `${tx.txid.slice(0, 10)}…${tx.txid.slice(-8)}` : '';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'tx-copy';
    copyBtn.textContent = shortId;
    copyBtn.title = `Copy txid: ${tx.txid}`;
    copyBtn.addEventListener('click', () => copyText(tx.txid, 'Copied txid!'));
    meta.appendChild(copyBtn);
    if (tx.txid && (currentNetwork === 'mainnet' || currentNetwork === 'testnet')) {
      const base =
        currentNetwork === 'testnet'
          ? 'https://explorer.scruple.money/testnet/tx/'
          : 'https://explorer.scruple.money/tx/';
      const link = document.createElement('a');
      link.href = `${base}${encodeURIComponent(tx.txid)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'tx-copy';
      link.textContent = '↗';
      link.title = `View on explorer (${currentNetwork})`;
      meta.appendChild(link);
    }
    if (tx.feeXsl) {
      const feeSpan = document.createElement('span');
      feeSpan.textContent = `· fee ${tx.feeXsl}`;
      meta.appendChild(feeSpan);
    }
    const ts = formatTxTime(tx.timestamp);
    if (ts) {
      const timeSpan = document.createElement('span');
      timeSpan.textContent = `· ${ts}`;
      meta.appendChild(timeSpan);
    }

    main.append(top, meta);

    const amt = document.createElement('div');
    amt.className = `tx-amt ${tx.direction}`;
    amt.textContent = `${tx.direction === 'in' ? '+' : '-'}${tx.amountXsl} XSL`;

    row.append(icon, main, amt);
    els.txHistoryList.appendChild(row);
  }
}

function refreshHistory() {
  if (!els.txHistoryList) return;
  const seq = ++historyReqSeq;
  chrome.runtime.sendMessage({ type: 'popup_getHistory', limit: 20 }, (res) => {
    if (seq !== historyReqSeq) return;
    if (!res?.ok) {
      renderHistory([], res?.error || 'History unavailable');
      return;
    }
    renderHistory(res.items);
  });
}

function refreshBalance() {
  if (!els.balanceSpendable) return;
  const seq = ++balanceReqSeq;
  els.balanceMeta.textContent = 'Checking UTXOs...';
  chrome.runtime.sendMessage({ type: 'popup_getBalance' }, (res) => {
    if (seq !== balanceReqSeq) return;
    if (!res?.ok) {
      lastL1Balance = null;
      els.balanceSpendable.textContent = '—';
      if (els.balanceUnit) els.balanceUnit.textContent = ecashUnit === 'grains' ? 'grains' : 'XSL';
      if (els.statSpendableCount) els.statSpendableCount.textContent = '—';
      if (els.statImmature) els.statImmature.textContent = '—';
      if (els.statPending) els.statPending.textContent = '—';
      els.balanceMeta.textContent = res?.error || 'Balance unavailable';
      refreshHistory();
      return;
    }
    lastL1Balance = res;
    renderL1Hero();
    if (els.statSpendableCount) els.statSpendableCount.textContent = String(res.spendableCount);
    if (els.statImmature) els.statImmature.textContent = `${res.immatureXsl} XSL`;
    if (els.statPending) els.statPending.textContent = String(res.pendingCount);
    els.balanceMeta.textContent =
      res.pendingCount > 0
        ? `${res.pendingCount} unconfirmed spend(s) in mempool`
        : res.immatureCount > 0
          ? `${res.immatureCount} immature coinbase UTXO(s)`
          : '';
    refreshHistory();
  });
}

// Export encrypted wallet.json
els.exportForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  showStatus(true, 'Encrypting wallet.json export...');
  chrome.runtime.sendMessage(
    { type: 'popup_exportWalletJson', passphrase: els.exportPass.value },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Export failed');
      els.exportPass.value = '';
      const blob = new Blob([res.walletJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename || 'scrumple-wallet.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showStatus(true, `Exported ${a.download}`);
    },
  );
});

// Multisig vault workflows
for (const btn of document.querySelectorAll('.ms-close-panel')) {
  btn.addEventListener('click', () => showVaultPanel(null));
}
els.msOpenProposeBtn?.addEventListener('click', () => showVaultPanel('propose'));
els.msOpenCosignBtn?.addEventListener('click', () => {
  showVaultPanel('cosign');
  updateVaultSteps();
});
els.msOpenSetupBtn?.addEventListener('click', () => showVaultPanel('setup'));
els.msCopyAddrBtn?.addEventListener('click', () => {
  const addr = els.msVaultAddr?.textContent?.trim();
  if (!addr || !addr.includes('1z')) return showStatus(false, 'No vault address configured yet');
  copyText(addr, 'Vault address copied!');
});
els.msHeroToggle?.addEventListener('click', () => {
  ecashUnit = ecashUnit === 'xsl' ? 'grains' : 'xsl';
  renderL1Hero();
  renderEcashHero();
  renderVaultHero();
});
els.msPartialJson?.addEventListener('input', updateVaultSteps);
els.msRefreshBtn?.addEventListener('click', refreshVaultBalance);

els.msInsertSelfBtn?.addEventListener('click', () => {
  const pk = (els.advPubkey?.value || '').trim();
  if (!pk) return showStatus(false, 'No local public key available');
  const lines = els.msPubkeys.value.split(/\s+/).map((s) => s.trim()).filter(Boolean);
  if (!lines.includes(pk)) lines.push(pk);
  els.msPubkeys.value = lines.join('\n');
  showStatus(true, 'Inserted your 83-byte pubkey');
});

els.msDeriveBtn?.addEventListener('click', () => {
  const threshold = Number(els.msThreshold.value);
  const pubkeysHex = els.msPubkeys.value.split(/\s+/).map((s) => s.trim()).filter(Boolean);
  showStatus(true, 'Deriving v2 multisig vault...');
  chrome.runtime.sendMessage({ type: 'popup_multisigDerive', threshold, pubkeysHex }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Multisig derivation failed');
    if (res.state) populateApp(res.state);
    showVaultPanel(null);
    showStatus(true, `Attached ${threshold}-of-${pubkeysHex.length} vault!`);
  });
});

els.msSendMax?.addEventListener('change', () => {
  const on = els.msSendMax.checked;
  els.msSendAmount.disabled = on;
  if (on) {
    els.msSendAmount.value = '';
    const bal = lastVaultBalance?.spendableXsl;
    els.msSendAmount.placeholder =
      bal ? `Max (${bal} XSL minus fee)` : 'Max (minus fee)';
  } else {
    els.msSendAmount.placeholder = '0.05';
  }
});

els.msProposeBtn?.addEventListener('click', () => {
  clearStatus();
  els.msResult.classList.add('hidden');
  const to = els.msSendTo.value.trim();
  const sendMax = els.msSendMax.checked;
  const amountXsl = els.msSendAmount.value.trim();
  if (!to) return showStatus(false, 'Enter a recipient address');
  if (!sendMax && !amountXsl) return showStatus(false, 'Enter an amount or toggle MAX');
  showStatus(true, 'Building PartialTx proposal...');
  chrome.runtime.sendMessage({ type: 'popup_multisigPropose', to, amountXsl, sendMax }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Failed to build proposal');
    els.msPartialJson.value = res.partialJson;
    updateVaultSteps();
    showVaultPanel('cosign');
    els.msResult.textContent = `Proposal built\ntxid:   ${res.txid}\nAmount: ${res.amountXsl} XSL\nFee:    ${res.feeXsl} XSL\nSize:   ${res.estimatedBytes} bytes`;
    els.msResult.classList.remove('hidden');
    showStatus(true, 'Step 1 done — now sign with your key!');
  });
});

els.msSignBtn?.addEventListener('click', () => {
  clearStatus();
  const partialJson = els.msPartialJson.value.trim();
  if (!partialJson) return showStatus(false, 'Paste a PartialTx JSON first');
  showStatus(true, 'Signing PartialTx with SQIsign...');
  chrome.runtime.sendMessage({ type: 'popup_multisigSignPartial', partialJson }, (res) => {
    if (!res?.ok) {
      if (/wallet is locked/i.test(res?.error || '')) refresh();
      return showStatus(false, res?.error || 'PartialTx signing failed');
    }
    els.msPartialJson.value = res.partialJson;
    updateVaultSteps();
    els.msResult.textContent = `Signed (${res.signatureCount} of ${res.threshold} required)\ntxid: ${res.txid}`;
    els.msResult.classList.remove('hidden');
    showStatus(
      true,
      res.signatureCount >= res.threshold
        ? 'All signatures collected — ready to broadcast!'
        : `Signed (${res.signatureCount}/${res.threshold}) — share JSON with cosigner`,
    );
  });
});

els.msCopyPartialBtn?.addEventListener('click', () => {
  if (!els.msPartialJson.value.trim()) return showStatus(false, 'Nothing to copy');
  copyText(els.msPartialJson.value, 'PartialTx JSON copied!');
});

els.msMergeBtn?.addEventListener('click', () => {
  const baseJson = els.msPartialJson.value.trim();
  const incomingJson = els.msMergeJson.value.trim();
  if (!baseJson || !incomingJson) return showStatus(false, 'Provide both PartialTx JSON payloads');
  chrome.runtime.sendMessage({ type: 'popup_multisigMergePartial', baseJson, incomingJson }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Merge failed');
    els.msPartialJson.value = res.partialJson;
    els.msMergeJson.value = '';
    updateVaultSteps();
    els.msResult.textContent = `Merged (${res.signatureCount} of ${res.threshold} signatures collected)`;
    els.msResult.classList.remove('hidden');
    showStatus(
      true,
      res.signatureCount >= res.threshold
        ? 'Ready to finalize & broadcast!'
        : `Merged (${res.signatureCount}/${res.threshold})`,
    );
  });
});

els.msFinalizeBtn?.addEventListener('click', () => {
  clearStatus();
  const partialJson = els.msPartialJson.value.trim();
  if (!partialJson) return showStatus(false, 'Paste a signed PartialTx JSON first');
  els.msFinalizeBtn.disabled = true;
  showStatus(true, 'Verifying signatures & preparing broadcast...');
  chrome.runtime.sendMessage(
    { type: 'popup_multisigFinalize', partialJson, broadcast: true },
    (res) => {
      els.msFinalizeBtn.disabled = false;
      if (!res?.ok) return showStatus(false, res?.error || 'Finalize failed');
      els.msResult.textContent = `Multisig transaction broadcast!\ntxid: ${res.txid}\nFee:  ${res.feeXsl} XSL\nSize: ${res.sizeBytes} bytes`;
      els.msResult.classList.remove('hidden');
      showStatus(true, 'Multisig transaction broadcast!');
      refreshVaultBalance();
    },
  );
});

els.refreshBalanceBtn?.addEventListener('click', refreshBalance);
els.refreshHistoryBtn?.addEventListener('click', refreshHistory);

els.sendMax?.addEventListener('change', () => {
  const on = els.sendMax.checked;
  els.sendAmount.disabled = on;
  if (on) {
    els.sendAmount.value = '';
    const bal = lastL1Balance?.spendableXsl;
    els.sendAmount.placeholder =
      bal ? `Max (${bal} XSL minus fee)` : 'Max (minus fee)';
  } else {
    els.sendAmount.placeholder = '0.0025';
  }
});

els.sendBtn?.addEventListener('click', () => {
  clearStatus();
  els.sendResult.classList.add('hidden');
  const to = els.sendTo.value.trim();
  const sendMax = els.sendMax.checked;
  const amountXsl = els.sendAmount.value.trim();
  if (!to) return showStatus(false, 'Enter a recipient address');
  if (!sendMax && !amountXsl) return showStatus(false, 'Enter an amount or check Send Max');
  els.sendBtn.disabled = true;
  chrome.runtime.sendMessage(
    {
      type: 'popup_send',
      to,
      amountXsl,
      sendMax,
      fastFluff: els.sendFastFluff.checked,
    },
    (res) => {
      els.sendBtn.disabled = false;
      if (!res?.ok) {
        if (/wallet is locked/i.test(res?.error || '')) refresh();
        return showStatus(false, res?.error || 'Send failed');
      }
      els.sendResult.textContent = `Sent ${res.amountXsl} XSL (fee ${res.feeXsl} XSL)\ntxid: ${res.txid}`;
      els.sendResult.classList.remove('hidden');
      showStatus(true, 'Transaction broadcast');
      refreshBalance();
    },
  );
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (inOnboardingFlow || activeViewName === 'backup' || activeViewName === 'extras') {
    return;
  }
  if (area === 'session' && changes.unlockedSecretKeyHex) {
    refresh();
    return;
  }
  if (area !== 'local') return;
  if (changes.network || changes.address || changes.networkConfigs || changes.rpcUrl || changes.vaultAddress || changes.connectedOrigins) {
    refresh();
  }
});

refresh();
