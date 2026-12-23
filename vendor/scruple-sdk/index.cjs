'use strict';

var chunk4GHSHQWP_cjs = require('./chunk-4GHSHQWP.cjs');
var chunkFEUPGDUT_cjs = require('./chunk-FEUPGDUT.cjs');
var chunkICDI3PJ3_cjs = require('./chunk-ICDI3PJ3.cjs');
var chunkOBROW72O_cjs = require('./chunk-OBROW72O.cjs');
require('./chunk-O6ZJMOQG.cjs');
var chunkEZI3VWBF_cjs = require('./chunk-EZI3VWBF.cjs');
var chunkUE3OO3TM_cjs = require('./chunk-UE3OO3TM.cjs');
var chunkZZGIBYBL_cjs = require('./chunk-ZZGIBYBL.cjs');
var chunkUVM3SFKJ_cjs = require('./chunk-UVM3SFKJ.cjs');

// src/wallet/scruple-wallet.ts
var ScrupleWallet = class _ScrupleWallet {
  network;
  onchain;
  ecash;
  constructor(network, onchain, ecash) {
    this.network = network;
    this.onchain = onchain;
    this.ecash = ecash;
  }
  /** Create a brand-new unified Scruple wallet with a fresh 24-word BIP-39 mnemonic. */
  static async create(options) {
    const mnemonic = await chunkZZGIBYBL_cjs.generateMnemonic();
    const wallet = await _ScrupleWallet.fromMnemonic(mnemonic, options);
    return { wallet, mnemonic };
  }
  /** Restore or initialize a unified Scruple wallet from a single 24-word BIP-39 mnemonic. */
  static async fromMnemonic(mnemonic, options) {
    const storage = options.storage ?? new chunkUE3OO3TM_cjs.MemoryStorageAdapter();
    const prefix = options.storagePrefix ?? "wallet";
    const onchain = await chunk4GHSHQWP_cjs.OnChainWallet.fromMnemonic(mnemonic, {
      network: options.network,
      provider: options.provider,
      storage,
      storageKey: `${prefix}:onchain:${options.network}`,
      gapLimit: options.gapLimit
    });
    const ecash = await chunkFEUPGDUT_cjs.EcashWallet.fromMasterSeed(onchain.getMasterSeedHex(), {
      network: options.network,
      storage,
      storageKey: `${prefix}:ecash:${options.network}`,
      fetch: options.fetch
    });
    return new _ScrupleWallet(options.network, onchain, ecash);
  }
  /** Load an existing unified wallet from its `StorageAdapter` (returns `null` if absent). */
  static async load(options) {
    const storage = options.storage ?? new chunkUE3OO3TM_cjs.MemoryStorageAdapter();
    const prefix = options.storagePrefix ?? "wallet";
    const onchain = await chunk4GHSHQWP_cjs.OnChainWallet.load({
      network: options.network,
      provider: options.provider,
      storage,
      storageKey: `${prefix}:onchain:${options.network}`,
      gapLimit: options.gapLimit
    });
    if (!onchain) return null;
    let ecash = await chunkFEUPGDUT_cjs.EcashWallet.load({
      network: options.network,
      storage,
      storageKey: `${prefix}:ecash:${options.network}`,
      fetch: options.fetch
    });
    if (!ecash) {
      ecash = await chunkFEUPGDUT_cjs.EcashWallet.fromMasterSeed(onchain.getMasterSeedHex(), {
        network: options.network,
        storage,
        storageKey: `${prefix}:ecash:${options.network}`,
        fetch: options.fetch
      });
    }
    return new _ScrupleWallet(options.network, onchain, ecash);
  }
  /** Return the 24-word BIP-39 recovery phrase if stored. */
  async getMnemonic() {
    return this.onchain.getMnemonic();
  }
  /** Combined on-chain + eCash balance summary. */
  getBalance() {
    const onchain = this.onchain.getBalance();
    const ecashByFederation = this.ecash.getBalances();
    const ecashTotal = ecashByFederation.reduce((acc, f) => acc + f.unspentGrains, 0n);
    return {
      onchain,
      ecashTotal,
      ecashByFederation,
      totalSpendable: onchain.spendable + ecashTotal
    };
  }
  /** Sync both on-chain UTXOs and all joined eCash federations (plus pending melt reconciliation). */
  async syncAll(options) {
    await this.onchain.sync({ discover: options?.discoverOnChain });
    for (const fed of this.ecash.listFederations()) {
      await this.ecash.syncFederation(fed.federation_id);
    }
    await this.ecash.recoverPending();
    return this.getBalance();
  }
  /**
   * Bridge on-chain XSL -> eCash in a single call:
   * 1. Requests an ML-DSA-65 verified mint quote from `federationId`.
   * 2. Sends the exact deposit amount from `wallet.onchain` to the quote's `xsl2:` vault address.
   *
   * Call `wallet.ecash.watchMintQuote(federationId, quote.quote_id)` afterwards to claim once confirmed.
   */
  async depositToMint(federationId, amountGrains, options) {
    const quote = await this.ecash.requestMintQuote(federationId, amountGrains);
    const l1Tx = await this.onchain.send(
      { address: quote.address, amount: amountGrains },
      options
    );
    return { quote, l1Tx };
  }
  /**
   * Bridge eCash -> on-chain XSL in a single call:
   * 1. Allocates a fresh on-chain receiving address (or uses `options.toAddress`).
   * 2. Requests a melt quote and submits the Winterfell FRI STARK melt request.
   */
  async withdrawFromMint(federationId, amountGrains, options) {
    const address = options?.toAddress ?? (await this.onchain.getNewReceiveAddress("eCash Melt")).address;
    const quote = await this.ecash.requestMeltQuote(
      federationId,
      address,
      amountGrains,
      options?.speed ?? "batched"
    );
    const melt = await this.ecash.melt(federationId, quote, {
      refundMode: options?.refundMode
    });
    return { address, quote, melt };
  }
};

Object.defineProperty(exports, "DEFAULT_MAX_ONCHAIN_FEE_RATE", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.DEFAULT_MAX_ONCHAIN_FEE_RATE; }
});
Object.defineProperty(exports, "OnChainWallet", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.OnChainWallet; }
});
Object.defineProperty(exports, "SINGLE_SIG_AUTH_BYTES", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.SINGLE_SIG_AUTH_BYTES; }
});
Object.defineProperty(exports, "estimateSingleSigTxBytes", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.estimateSingleSigTxBytes; }
});
Object.defineProperty(exports, "outpointKey", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.outpointKey; }
});
Object.defineProperty(exports, "outpointWireLength", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.outpointWireLength; }
});
Object.defineProperty(exports, "outputWireLength", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.outputWireLength; }
});
Object.defineProperty(exports, "selectCoins", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.selectCoins; }
});
Object.defineProperty(exports, "varintLength", {
  enumerable: true,
  get: function () { return chunk4GHSHQWP_cjs.varintLength; }
});
Object.defineProperty(exports, "BEARER_LOCK_HASH_HEX", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.BEARER_LOCK_HASH_HEX; }
});
Object.defineProperty(exports, "CHECKSTATE_PADDING_MULTIPLE", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.CHECKSTATE_PADDING_MULTIPLE; }
});
Object.defineProperty(exports, "DEFAULT_RESTORE_GAP_LIMIT", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.DEFAULT_RESTORE_GAP_LIMIT; }
});
Object.defineProperty(exports, "EcashWallet", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.EcashWallet; }
});
Object.defineProperty(exports, "MAX_MINT_RESPONSE_BYTES", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.MAX_MINT_RESPONSE_BYTES; }
});
Object.defineProperty(exports, "MAX_REASONABLE_SWAP_FEE_GRAINS", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.MAX_REASONABLE_SWAP_FEE_GRAINS; }
});
Object.defineProperty(exports, "MAX_SWAP_INPUTS", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.MAX_SWAP_INPUTS; }
});
Object.defineProperty(exports, "MAX_SWAP_OUTPUTS", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.MAX_SWAP_OUTPUTS; }
});
Object.defineProperty(exports, "MIN_HTLC_LOCKTIME_MARGIN_SECS", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.MIN_HTLC_LOCKTIME_MARGIN_SECS; }
});
Object.defineProperty(exports, "RESTORE_PADDING_MULTIPLE", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.RESTORE_PADDING_MULTIPLE; }
});
Object.defineProperty(exports, "RESTORE_SAFETY_MARGIN", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.RESTORE_SAFETY_MARGIN; }
});
Object.defineProperty(exports, "SUBTREE_BUCKET_SIZE", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.SUBTREE_BUCKET_SIZE; }
});
Object.defineProperty(exports, "ScrupleMintClient", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.ScrupleMintClient; }
});
Object.defineProperty(exports, "verifyHtlcLocktimeMargin", {
  enumerable: true,
  get: function () { return chunkFEUPGDUT_cjs.verifyHtlcLocktimeMargin; }
});
Object.defineProperty(exports, "ScrupleElectrumClient", {
  enumerable: true,
  get: function () { return chunkICDI3PJ3_cjs.ScrupleElectrumClient; }
});
Object.defineProperty(exports, "MAX_RPC_ADDR_BATCH", {
  enumerable: true,
  get: function () { return chunkOBROW72O_cjs.MAX_RPC_ADDR_BATCH; }
});
Object.defineProperty(exports, "MAX_RPC_BODY_BYTES", {
  enumerable: true,
  get: function () { return chunkOBROW72O_cjs.MAX_RPC_BODY_BYTES; }
});
Object.defineProperty(exports, "ScrupleRpcClient", {
  enumerable: true,
  get: function () { return chunkOBROW72O_cjs.ScrupleRpcClient; }
});
Object.defineProperty(exports, "ADDR_VERSION_MULTISIG_SQISIGN_L1", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.ADDR_VERSION_MULTISIG_SQISIGN_L1; }
});
Object.defineProperty(exports, "ADDR_VERSION_SQISIGN_L1", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.ADDR_VERSION_SQISIGN_L1; }
});
Object.defineProperty(exports, "AsyncMutex", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.AsyncMutex; }
});
Object.defineProperty(exports, "DEFAULT_GAP_LIMIT", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.DEFAULT_GAP_LIMIT; }
});
Object.defineProperty(exports, "DUST_FLOOR_GRAINS", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.DUST_FLOOR_GRAINS; }
});
Object.defineProperty(exports, "GRAINS_PER_XSL", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.GRAINS_PER_XSL; }
});
Object.defineProperty(exports, "MAX_MULTISIG_KEYS", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.MAX_MULTISIG_KEYS; }
});
Object.defineProperty(exports, "MAX_STANDARD_TX_OUTPUTS", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.MAX_STANDARD_TX_OUTPUTS; }
});
Object.defineProperty(exports, "MAX_TX_IO", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.MAX_TX_IO; }
});
Object.defineProperty(exports, "MAX_TX_SIZE", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.MAX_TX_SIZE; }
});
Object.defineProperty(exports, "MIN_RELAY_FEE_PER_BYTE", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.MIN_RELAY_FEE_PER_BYTE; }
});
Object.defineProperty(exports, "NETWORK_CONFIGS", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.NETWORK_CONFIGS; }
});
Object.defineProperty(exports, "SCRUPLE_SYMBOL", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.SCRUPLE_SYMBOL; }
});
Object.defineProperty(exports, "SCRUPLE_TICKER", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.SCRUPLE_TICKER; }
});
Object.defineProperty(exports, "SQISIGN_PK_LEN", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.SQISIGN_PK_LEN; }
});
Object.defineProperty(exports, "SQISIGN_SIG_LEN", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.SQISIGN_SIG_LEN; }
});
Object.defineProperty(exports, "TypedEventEmitter", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.TypedEventEmitter; }
});
Object.defineProperty(exports, "bytesToHex", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.bytesToHex; }
});
Object.defineProperty(exports, "formatXsl", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.formatXsl; }
});
Object.defineProperty(exports, "getNetworkConfig", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.getNetworkConfig; }
});
Object.defineProperty(exports, "hexToBytes", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.hexToBytes; }
});
Object.defineProperty(exports, "parseXsl", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.parseXsl; }
});
Object.defineProperty(exports, "randomBytes", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.randomBytes; }
});
Object.defineProperty(exports, "randomHex", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.randomHex; }
});
Object.defineProperty(exports, "toBigInt", {
  enumerable: true,
  get: function () { return chunkEZI3VWBF_cjs.toBigInt; }
});
Object.defineProperty(exports, "ChromeStorageAdapter", {
  enumerable: true,
  get: function () { return chunkUE3OO3TM_cjs.ChromeStorageAdapter; }
});
Object.defineProperty(exports, "EncryptedStorageAdapter", {
  enumerable: true,
  get: function () { return chunkUE3OO3TM_cjs.EncryptedStorageAdapter; }
});
Object.defineProperty(exports, "IndexedDbStorageAdapter", {
  enumerable: true,
  get: function () { return chunkUE3OO3TM_cjs.IndexedDbStorageAdapter; }
});
Object.defineProperty(exports, "JsonFileStorageAdapter", {
  enumerable: true,
  get: function () { return chunkUE3OO3TM_cjs.JsonFileStorageAdapter; }
});
Object.defineProperty(exports, "MemoryStorageAdapter", {
  enumerable: true,
  get: function () { return chunkUE3OO3TM_cjs.MemoryStorageAdapter; }
});
Object.defineProperty(exports, "addressHashFromPubkey", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.addressHashFromPubkey; }
});
Object.defineProperty(exports, "blake3DomainHash", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.blake3DomainHash; }
});
Object.defineProperty(exports, "blake3Hash", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.blake3Hash; }
});
Object.defineProperty(exports, "buildAndSignRbfBump", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.buildAndSignRbfBump; }
});
Object.defineProperty(exports, "buildAndSignTx", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.buildAndSignTx; }
});
Object.defineProperty(exports, "computeContextSecret", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeContextSecret; }
});
Object.defineProperty(exports, "computeEpochAttestationDigest", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeEpochAttestationDigest; }
});
Object.defineProperty(exports, "computeFederationId", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeFederationId; }
});
Object.defineProperty(exports, "computeHtlcDigest", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeHtlcDigest; }
});
Object.defineProperty(exports, "computeMintQuoteAttestationDigest", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeMintQuoteAttestationDigest; }
});
Object.defineProperty(exports, "computeNotePrimitives", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.computeNotePrimitives; }
});
Object.defineProperty(exports, "decodeEcashToken", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decodeEcashToken; }
});
Object.defineProperty(exports, "decodeLockDescriptor", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decodeLockDescriptor; }
});
Object.defineProperty(exports, "decodeTransaction", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decodeTransaction; }
});
Object.defineProperty(exports, "decodeTxBump", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decodeTxBump; }
});
Object.defineProperty(exports, "decryptRecoveryHint", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decryptRecoveryHint; }
});
Object.defineProperty(exports, "decryptWalletEnvelope", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.decryptWalletEnvelope; }
});
Object.defineProperty(exports, "deriveEcashNoteSecret", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveEcashNoteSecret; }
});
Object.defineProperty(exports, "deriveHdKey", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveHdKey; }
});
Object.defineProperty(exports, "deriveHdKeysBatch", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveHdKeysBatch; }
});
Object.defineProperty(exports, "deriveMintClaimKeypair", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveMintClaimKeypair; }
});
Object.defineProperty(exports, "deriveMultisigHdKey", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveMultisigHdKey; }
});
Object.defineProperty(exports, "deriveUserLockKeypair", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.deriveUserLockKeypair; }
});
Object.defineProperty(exports, "encodeEcashToken", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.encodeEcashToken; }
});
Object.defineProperty(exports, "encodeLockDescriptor", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.encodeLockDescriptor; }
});
Object.defineProperty(exports, "encryptRecoveryHint", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.encryptRecoveryHint; }
});
Object.defineProperty(exports, "encryptWalletEnvelope", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.encryptWalletEnvelope; }
});
Object.defineProperty(exports, "entropyToMnemonic", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.entropyToMnemonic; }
});
Object.defineProperty(exports, "formatAddressBech32m", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.formatAddressBech32m; }
});
Object.defineProperty(exports, "formatAddressLegacy", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.formatAddressLegacy; }
});
Object.defineProperty(exports, "generateMnemonic", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.generateMnemonic; }
});
Object.defineProperty(exports, "initScrupleCrypto", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.initScrupleCrypto; }
});
Object.defineProperty(exports, "isScrupleCryptoInitialized", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.isScrupleCryptoInitialized; }
});
Object.defineProperty(exports, "mldsa65Keygen", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.mldsa65Keygen; }
});
Object.defineProperty(exports, "mldsa65SignBft", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.mldsa65SignBft; }
});
Object.defineProperty(exports, "mldsa65VerifyBft", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.mldsa65VerifyBft; }
});
Object.defineProperty(exports, "mnemonicToSeed", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.mnemonicToSeed; }
});
Object.defineProperty(exports, "multisigAddressHash", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.multisigAddressHash; }
});
Object.defineProperty(exports, "parseAddress", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.parseAddress; }
});
Object.defineProperty(exports, "parseLegacyAddress", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.parseLegacyAddress; }
});
Object.defineProperty(exports, "parsePlaintextWalletEnvelope", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.parsePlaintextWalletEnvelope; }
});
Object.defineProperty(exports, "prepareAndProveMelt", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.prepareAndProveMelt; }
});
Object.defineProperty(exports, "prepareAndProveSwap", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.prepareAndProveSwap; }
});
Object.defineProperty(exports, "signMintClaim", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.signMintClaim; }
});
Object.defineProperty(exports, "sqisignSign", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.sqisignSign; }
});
Object.defineProperty(exports, "sqisignVerify", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.sqisignVerify; }
});
Object.defineProperty(exports, "validateAddress", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.validateAddress; }
});
Object.defineProperty(exports, "validateMnemonic", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.validateMnemonic; }
});
Object.defineProperty(exports, "verifyAndExtractSubtreePath", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyAndExtractSubtreePath; }
});
Object.defineProperty(exports, "verifyFederationInfo", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyFederationInfo; }
});
Object.defineProperty(exports, "verifyMerklePath", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyMerklePath; }
});
Object.defineProperty(exports, "verifyMerkleRootAttestation", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyMerkleRootAttestation; }
});
Object.defineProperty(exports, "verifyMintQuoteAttestation", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyMintQuoteAttestation; }
});
Object.defineProperty(exports, "verifyMintResponseAttestation", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyMintResponseAttestation; }
});
Object.defineProperty(exports, "verifyStarkProof", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyStarkProof; }
});
Object.defineProperty(exports, "verifySwapResponseAttestation", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifySwapResponseAttestation; }
});
Object.defineProperty(exports, "verifyTransactionSignatures", {
  enumerable: true,
  get: function () { return chunkZZGIBYBL_cjs.verifyTransactionSignatures; }
});
Object.defineProperty(exports, "AttestationError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.AttestationError; }
});
Object.defineProperty(exports, "CryptoError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.CryptoError; }
});
Object.defineProperty(exports, "ElectrumError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.ElectrumError; }
});
Object.defineProperty(exports, "InsufficientFundsError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.InsufficientFundsError; }
});
Object.defineProperty(exports, "InvalidAddressError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.InvalidAddressError; }
});
Object.defineProperty(exports, "MintApiError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.MintApiError; }
});
Object.defineProperty(exports, "MintErrorCode", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.MintErrorCode; }
});
Object.defineProperty(exports, "NetworkError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.NetworkError; }
});
Object.defineProperty(exports, "RpcError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.RpcError; }
});
Object.defineProperty(exports, "ScrupleError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.ScrupleError; }
});
Object.defineProperty(exports, "StorageError", {
  enumerable: true,
  get: function () { return chunkUVM3SFKJ_cjs.StorageError; }
});
exports.ScrupleWallet = ScrupleWallet;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map