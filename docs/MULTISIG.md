# v2 M-of-N Multisig Vaults

Scrumple supports native post-quantum SQIsign **v2** multisig vaults (`...1z...` addresses) using a pure-JS, CLI-compatible `PartialTx` format (`multisig.js`). Finalized transactions are self-verified via `@scruple/sdk` WASM consensus signature checks before broadcast.

## Workflow Overview

The **Vaults** tab guides cosigners through three steps:

1. **Propose** — Build an unsigned `PartialTx` JSON spending from the vault.
2. **Sign / Merge (X/M)** — Each cosigner signs with their key or merges incoming `PartialTx` JSON payloads.
3. **Broadcast** — Once `M` valid signatures are collected, finalize and broadcast with approval.

## Setup a Vault

1. Open the full-page wallet view (**Wallet → Vaults**).
2. Click **Setup Vault**.
3. Set the **Threshold** (`M` required signatures).
4. Paste each cosigner's 83-byte (166 hex char) SQIsign public key (one per line). Use **+ Insert My Pubkey** to include your browser key.
5. Click **Derive & Attach v2 Vault**.

Vaults are stored per network (`mainnet`, `testnet`, `devnet`).

## Creating & Co-Signing Transactions

- **Propose:** Enter a recipient address and amount (or toggle **MAX**). Leading-dot decimals like `.005` are accepted.
- **Sign:** Paste a `PartialTx` JSON and click **Sign with My Key**. Scrumple validates the descriptor hash, vault inputs, outputs, dust floor, and fee, then shows a confirmation summary before signing. Share the updated JSON with the next cosigner.
- **Merge:** Paste a cosigner's `PartialTx` JSON into the merge box and click **Merge Cosigner JSON**. Scrumple verifies that both files reference the same vault **and** identical inputs/outputs before combining signatures.
- **Finalize & Broadcast:** When the progress bar reaches `M/M`, click **Finalize & Broadcast**. A confirmation popup displays the actual recipient output(s), amount, fee, and total value before sending to the network.

## CLI Compatibility

`PartialTx` JSON produced by Scrumple is interoperable with the `scruple multisig` CLI (`derive`, `propose`, `sign`, `merge`, `finalize`).
