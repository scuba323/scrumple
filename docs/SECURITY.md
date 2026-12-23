# Security & Permissions

## Key Material & Encryption at Rest

- **Encrypted vault:** Your 24-word BIP-39 mnemonic and SQIsign Round-3 secret key are encrypted at rest in `chrome.storage.local` using your vault passphrase (`WalletFileEnvelope` / `encryptWalletEnvelope`).
- **Session-only unlock:** While unlocked, ephemeral key material lives only in `chrome.storage.session` (memory-only, cleared on lock, auto-lock timer, reset, or browser restart). The mnemonic is never kept in session storage.
- **eCash encryption:** SIP-0002 eCash notes and quotes are encrypted at rest in `chrome.storage.local` using a BLAKE3 domain-separated key derived from the master seed.
- **Reset / Wipe:** Wiping the wallet clears core wallet state, `connectedOrigins`, pending spend tracking, and all `scrumple-ecash-*` / `ecashActivity_*` storage entries.

## Message & Sender Verification

- **Internal handlers:** All wallet, settings, multisig, and eCash messages enforce `assertSenderIsExtensionPage(sender)` (`chrome-extension://<id>/`).
- **In-page dApp RPC:** Authoritative `sender.origin` / `sender.url` is used instead of page-supplied values. `window.postMessage` uses `window.location.origin` rather than `'*'`.
- **Approval gating:** `getPublicKey` and `getNodeInfo` require an approved origin; `signMessage` and transactions always trigger a confirmation popup.
- **External URL hygiene:** Mint gateway links are validated to allow only `http:` / `https:` schemes.

## Permissions Breakdown (`manifest.json`)

| Permission | Reason |
| --- | --- |
| `storage` | Persist the encrypted vault, per-network RPC/vault settings, connected sites, and ephemeral unlock state (`storage.session`). |
| `http://127.0.0.1/*`, `http://localhost/*`, `http://[::1]/*` | Connect to local Electrum servers, raw Scruple node RPC, and local eCash mints during self-hosting or development. |
| `https://*/*` | Connect to user-configured remote HTTPS Electrum servers, node RPC endpoints, and federated eCash mint gateways. |
| `content_scripts` (`<all_urls>`) | Inject the `window.scruple` provider bridge on sites where users interact with Scruple web apps. |
| `wasm-unsafe-eval` (CSP) | Execute the vendored SQIsign Round-3 and eCash STARK WebAssembly module (`@scruple/sdk`) strictly offline inside the extension. |

## Reporting Issues

Do **not** include mnemonics, secret keys, `.cookie` tokens, or wallet export files in bug reports. Open an issue on GitHub or Gitea with your extension version, browser version, network (`mainnet`/`testnet`/`devnet`), and console error text.
