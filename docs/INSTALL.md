# Installation & Setup

## Chrome Web Store

Scrumple is being submitted to the Chrome Web Store. Once published, the listing link in the main [README](../README.md) will point directly to the live store page.

## Load Unpacked (Chrome / Brave / Chromium)

1. Clone or download this repository.
2. Open `chrome://extensions` in your browser and enable **Developer mode**.
3. Click **Load unpacked** and select the repository root folder (containing `manifest.json`).
4. Click the **Scrumple** toolbar icon to launch onboarding:
   - **Create Wallet** — generates a 24-word BIP-39 mnemonic (with optional Bring-Your-Own-Entropy modes: Dice, Coins, Hex, or Custom).
   - **Import Mnemonic** — restores an existing 24-word phrase.
   - **Import `wallet.json`** — imports a plaintext or encrypted `WalletFileEnvelope` v1 file.

> **Pinned Extension ID (unpacked):** `manifest.json` includes a public `"key"` field so unpacked developer installs stay on a deterministic extension ID (`hodlknlnppdodmiadiojinajaelfkpko`). No private key is included in the repository.

## Connecting to Electrum or Node RPC

Scrumple keeps **separate** connection settings for `devnet`, `testnet`, and `mainnet` under **Settings**:

| Mode | Required fields | Notes |
| --- | --- | --- |
| **Electrum HTTP server** (recommended) | `Electrum / RPC URL` | No cookie required. Accepts `http://` (local loopback) or `https://` (remote). |
| **Raw `scruple` node RPC** | `Electrum / RPC URL` + `RPC Cookie Hex` | Requires the 64-hex `.cookie` token from the node's data directory. |

Paste the HTTP/HTTPS base URL (do not use `ws://` or `wss://`). Scrumple checks the server's reported network and flags a mismatch warning if it differs from the selected network.

## Rebuilding the Vendored SDK / WASM

Scrumple bundles the prebuilt `@scruple/sdk` output in `vendor/scruple-sdk/` so it can be loaded unpacked with no build step. If you prefer to build it yourself instead of trusting the vendored binary:

```bash
git clone https://github.com/scruple-money/scruple-ts-sdk
cd scruple-ts-sdk
npm install
npm run build
```

Then replace `vendor/scruple-sdk/` in your Scrumple checkout:

```bash
rm -rf /path/to/scrumple/vendor/scruple-sdk/*
cp -r dist/* /path/to/scrumple/vendor/scrumple-sdk/
```

To compare your build against what is committed:

```bash
diff -rq dist/ /path/to/scrumple/vendor/scruple-sdk/
```

## Chrome Web Store Packaging Notes

When building a `.zip` archive for Chrome Web Store upload:

1. Remove the `"key"` field from your packaged copy of `manifest.json` (the store assigns its own key).
2. Exclude `.git/`, `docs/` (optional), and any local secrets.
3. Verify the archive includes `manifest.json`, all `.html`/`.css`/`.js` files, `icons/`, and `vendor/scruple-sdk/`.
