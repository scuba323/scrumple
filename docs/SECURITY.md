# Security & Permissions

## Key Material & Encryption at Rest

- **Encrypted vault:** Your 24-word BIP-39 mnemonic and SQIsign Round-3 secret key are encrypted at rest in `chrome.storage.local` using your vault passphrase (`WalletFileEnvelope` / `encryptWalletEnvelope`). New vaults require a passphrase of at least 8 characters with basic repeat checks.
- **Session unlock state:** While unlocked, ephemeral key material lives in `chrome.storage.session` (memory-only, cleared on lock, auto-lock timer, reset, or browser restart) with trusted-context access level. It includes the unlocked SQIsign secret key and master-seed hex needed for eCash derivation; the mnemonic itself is never kept in session storage. A `chrome.alarms` timer evaluates auto-lock even when no runtime messages arrive.
- **eCash encryption:** SIP-0002 eCash notes, quotes, and recent activity are encrypted at rest in `chrome.storage.local` using a network-bound BLAKE3 domain-separated key derived from the master seed (`scrumple-ecash-storage-v2`); legacy `v1` blobs migrate automatically on unlock.
- **RPC cookies:** Node RPC `.cookie` tokens are stored per network in `chrome.storage.local` (plaintext at rest) and are sent masked (`••••••••`) to extension UI pages; sanitized UI state uses an explicit allowlist. Leaving the masked value unchanged preserves the stored cookie; clearing the field removes it.
- **Reset / Wipe:** Wiping the wallet clears core wallet state, `connectedOrigins`, persisted pending spend tracking, and all `scrumple-ecash-*` / `ecashActivity_*` storage entries.

## Message & Sender Verification

- **Internal handlers:** All wallet, settings, multisig, and eCash messages enforce `assertSenderIsExtensionPage(sender)` (`chrome-extension://<id>/`).
- **In-page dApp RPC:** Authoritative `sender.origin` / `sender.url` is used instead of page-supplied values. Normal origins are stored/shortened exactly. Opaque origins (`"null"` for `file:`, `data:`, sandboxed documents) are keyed by `opaque:<sha256(full URL)>` so they do not share one approval bucket; the approval popup displays a truncated opaque URL. `window.postMessage` uses the page origin where available and falls back to `'*'` only in opaque contexts.
- **Approval gating:** `getPublicKey` and `getNodeInfo` require an approved origin and use distinct confirmation screens; `signMessage` and transactions always trigger a confirmation popup. Approval requests expire after 5 minutes. Pending approvals are rejected if the popup closes.
- **Message signatures:** SQIsign message/proof signatures are domain-separated (`blake3DomainHash('scrumple-signmessage-v1', utf8Hex(message))`) and labelled `sqisign-r3-l1-message-v1`, preventing reuse as transaction sighash signatures. Legacy raw-message proofs remain verifiable in the verify UI.
- **Multisig safety:** `PartialTx` validation re-derives the vault descriptor hash, canonicalizes/validates vault UTXOs, outputs, dust floor, input/output limits, and minimum relay fee. Signing and final broadcast approvals display actual recipient output(s), amounts, fee, and total value.
- **External URL hygiene:** Mint gateway links are validated to allow only `http:` / `https:` schemes (plain HTTP only for loopback mints; no embedded credentials); untrusted token auto-join requires a public HTTPS gateway URL.

## Permissions Breakdown (`manifest.json`)

| Permission | Reason |
| --- | --- |
| `storage` | Persist the encrypted vault, per-network RPC/vault settings, connected sites, encrypted eCash state/activity, and ephemeral unlock state (`storage.session`). |
| `alarms` | Enforce auto-lock even while the MV3 service worker is idle. |
| `http://127.0.0.1/*`, `http://localhost/*`, `http://[::1]/*` | Connect to local Electrum servers, raw Scruple node RPC, and local eCash mints during self-hosting or development. |
| `https://*/*` | Connect to user-configured remote HTTPS Electrum servers, node RPC endpoints, and federated eCash mint gateways. |
| `content_scripts` (`<all_urls>`) | Inject the `window.scruple` provider bridge on sites where users interact with Scruple web apps. |
| `wasm-unsafe-eval` (CSP) | Execute the vendored SQIsign Round-3 and eCash STARK WebAssembly module (`@scruple/sdk`) strictly offline inside the extension. |

## Reporting Issues

Do **not** include mnemonics, secret keys, `.cookie` tokens, or wallet export files in bug reports. Open an issue on GitHub or Gitea with your extension version, browser version, network (`mainnet`/`testnet`/`devnet`), and console error text.
