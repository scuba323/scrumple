# Scrumple — Scruple Browser Wallet (`window.scruple`)

<p align="left">
  <img src="icons/icon-128.png" width="72" alt="Scrumple icon" />
</p>

Manifest V3 browser wallet powered by `@scruple/sdk` (SQIsign Round-3 post-quantum WASM signing), supporting single-sig (`v1`), native M-of-N multisig (`v2`), and SIP-0002 federated eCash on the Scruple network (`XSL` / `℈`).

## Install

- **Chrome Web Store:** *Coming soon — submission pending review* <!-- Replace with live URL: https://chromewebstore.google.com/detail/scrumple/<EXTENSION_ID> -->
- **Load Unpacked (Chrome / Brave / Chromium):**
  1. Open `chrome://extensions` and enable **Developer mode**.
  2. Click **Load unpacked** and select this repository folder.
  3. Click the **Scrumple** icon to create a wallet (with optional BYOE entropy), import a 24-word BIP-39 phrase, or import a `wallet.json`.
  4. Configure per-network Electrum or node RPC URLs under **Settings** (`devnet` / `testnet` / `mainnet`).

See **[docs/INSTALL.md](docs/INSTALL.md)** for full setup, rebuilding `vendor/scruple-sdk/` WASM from source, and Web Store packaging details.

## Features

- **Per-network isolation:** Separate Electrum/RPC URL, `.cookie`, and v2 vault config for `devnet`, `testnet`, and `mainnet` with server network-mismatch detection.
- **On-chain L1 wallet:** Live spendable/immature/pending balances, **Send XSL**, **Send Max**, `Fast-fluff` toggle, approval popups, `XSL` ↔ `grains` unit toggle, and **Recent Transactions** with click-to-copy txids.
- **v2 M-of-N Multisig Vaults:** Derive vaults from cosigner pubkeys, view balances, and run a guided 3-step CLI-compatible `PartialTx` workflow (**Propose → Sign/Merge → Broadcast**).
- **SIP-0002 Federated eCash:** Connect mints, deposit from L1, send/receive `scash` payment codes with memos, withdraw back to L1, and restore balances from seed — encrypted at rest.
- **Backup & interoperability:** Passphrase-gated **Reveal 24-word phrase**, **Export Encrypted `wallet.json`**, and **Import `wallet.json`** (plaintext or encrypted `WalletFileEnvelope` v1).
- **SQIsign Message Proofs:** Sign and verify standalone JSON proofs.

## Injected Provider API (`window.scruple`)

```js
await window.scruple.connect();            // -> { address, network, kind }
await window.scruple.getAddress();         // -> { address, network, kind }
await window.scruple.getPublicKey();       // -> { publicKey, address, network }
await window.scruple.getNetwork();         // -> { network }
await window.scruple.getNodeInfo();        // -> node / Electrum chain info (requires approval)
await window.scruple.signMessage(message); // -> { address, publicKey, signature }
window.scruple.on('accountsChanged', (addrs) => { ... });
window.scruple.on('networkChanged', (net) => { ... });
```

## Documentation

- [Documentation Index](docs/README.md)
- [Installation & Setup](docs/INSTALL.md)
- [Provider API (`window.scruple`)](docs/PROVIDER_API.md)
- [v2 M-of-N Multisig Vaults](docs/MULTISIG.md)
- [SIP-0002 Federated eCash](docs/ECASH.md)
- [Security & Permissions](docs/SECURITY.md)

## Contributing

Issues and pull requests are welcome!
