# SIP-0002 Federated eCash

Scrumple includes an experimental **eCash** layer tab implementing SIP-0002 federated eCash via `@scruple/sdk`.

## Features

- **Encrypted local storage:** eCash wallet state, notes, and quotes are stored per network in `chrome.storage.local`, encrypted with a key derived from the unlocked wallet's master seed (`blake3DomainHash('scrumple-ecash-storage-v1', ...)`).
- **Connected mints:** View guardian gateway links, copy full federation IDs, sync balances, recover from seed, or remove a mint.
- **Deposits (L1 → eCash):** Request a mint quote, view confirmation progress (`X of Y`), and pay directly from the L1 wallet in one click.
- **Send & Receive:** Create and claim `scash...` payment codes with optional memos. STARK proving runs locally in WASM (buttons lock with a progress indicator while proving).
- **Withdrawals (eCash → L1):** Melt eCash back to an L1 Scruple address with fee reserve display.
- **Unit toggle:** Click the balance hero to switch between `XSL` and `grains` (synced across L1, eCash, and Vaults).

## Mint URL Format

Enter the mint's HTTP/HTTPS gateway URL:

- Loopback development mints: `http://127.0.0.1:3338` or `http://localhost:3338` (IPv6 `http://[::1]:...` is also permitted).
- Remote mints: `https://mint.example.com`.

## Recovery

Because blinded notes are deterministically derived from your wallet's master seed, you can toggle **Restore balance** when joining a mint or click **Recover** on a connected mint to scan for unspent notes after re-importing your 24-word phrase.
