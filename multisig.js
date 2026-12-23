import {
  DUST_FLOOR_GRAINS,
  MAX_MULTISIG_KEYS,
  MAX_TX_SIZE,
  MIN_RELAY_FEE_PER_BYTE,
  SQISIGN_PK_LEN,
  SQISIGN_SIG_LEN,
  blake3DomainHash,
  bytesToHex,
  hexToBytes,
  multisigAddressHash,
  sqisignSign,
  sqisignVerify,
  verifyTransactionSignatures,
} from './vendor/scruple-sdk/index.js';

const HEX_RE = /^[0-9a-fA-F]+$/;

function assertHex(str, byteLen, label) {
  if (typeof str !== 'string' || !HEX_RE.test(str) || str.length !== byteLen * 2) {
    throw new Error(`${label} must be ${byteLen} bytes (${byteLen * 2} hex chars)`);
  }
  return str.toLowerCase();
}

export function encodeVarint(value) {
  let n = BigInt(value);
  if (n < 0n) throw new Error('varint value must be non-negative');
  const out = [];
  while (n >= 0x80n) {
    out.push(Number((n & 0x7fn) | 0x80n));
    n >>= 7n;
  }
  out.push(Number(n));
  return new Uint8Array(out);
}

function concatBytes(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

export function encodeOutPoint(op) {
  return concatBytes([
    encodeVarint(op.height),
    encodeVarint(op.tx_index ?? op.txIndex ?? 0),
    encodeVarint(op.out_index ?? op.outIndex ?? 0),
  ]);
}

export function encodeOutput(out) {
  const version = Number(out.addr_version ?? out.addrVersion);
  const hashHex = assertHex(out.addr_hash ?? out.addrHashHex, 32, 'addr_hash');
  const amount = BigInt(out.amount);
  if (amount <= 0n) throw new Error('Output amount must be > 0');
  return concatBytes([new Uint8Array([version]), hexToBytes(hashHex), encodeVarint(amount)]);
}

function compareOutPoints(a, b) {
  const ah = BigInt(a.height);
  const bh = BigInt(b.height);
  if (ah !== bh) return ah < bh ? -1 : 1;
  const at = Number(a.tx_index ?? a.txIndex ?? 0);
  const bt = Number(b.tx_index ?? b.txIndex ?? 0);
  if (at !== bt) return at - bt;
  const ao = Number(a.out_index ?? a.outIndex ?? 0);
  const bo = Number(b.out_index ?? b.outIndex ?? 0);
  return ao - bo;
}

function compareOutputs(a, b) {
  const av = Number(a.addr_version ?? a.addrVersion);
  const bv = Number(b.addr_version ?? b.addrVersion);
  if (av !== bv) return av - bv;
  const ah = String(a.addr_hash ?? a.addrHashHex).toLowerCase();
  const bh = String(b.addr_hash ?? b.addrHashHex).toLowerCase();
  if (ah !== bh) return ah < bh ? -1 : 1;
  const aa = BigInt(a.amount);
  const ba = BigInt(b.amount);
  if (aa !== ba) return aa < ba ? -1 : 1;
  return 0;
}

export function normalizePubkeys(pubkeysHex) {
  if (!Array.isArray(pubkeysHex) || pubkeysHex.length === 0) {
    throw new Error('Provide at least one public key');
  }
  if (pubkeysHex.length > MAX_MULTISIG_KEYS) {
    throw new Error(`Maximum ${MAX_MULTISIG_KEYS} multisig cosigners supported`);
  }
  const normalized = pubkeysHex.map((pk, idx) =>
    assertHex(String(pk).trim(), SQISIGN_PK_LEN, `Pubkey #${idx + 1}`),
  );
  const sorted = [...normalized].sort();
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1]) {
      throw new Error('Duplicate cosigner public key');
    }
  }
  return sorted;
}

export async function deriveMultisigVaultDescriptor(threshold, pubkeysHex) {
  const sortedPubkeys = normalizePubkeys(pubkeysHex);
  const m = Number(threshold);
  const n = sortedPubkeys.length;
  if (!Number.isInteger(m) || m < 1 || m > n) {
    throw new Error(`Threshold must be between 1 and ${n}`);
  }
  const addrHashHex = await multisigAddressHash(m, sortedPubkeys);
  return {
    threshold: m,
    pubkeys_hex: sortedPubkeys,
    addr_hash_hex: addrHashHex,
  };
}

export function encodeTxBody(inputs, outputs) {
  const parts = [new Uint8Array([0]), encodeVarint(inputs.length)];
  for (const op of inputs) parts.push(encodeOutPoint(op));
  parts.push(encodeVarint(outputs.length));
  for (const out of outputs) parts.push(encodeOutput(out));
  return concatBytes(parts);
}

export function encodeMultisigAuth(descriptor, signerPairs) {
  const threshold = Number(descriptor.threshold);
  const pubkeys = normalizePubkeys(descriptor.pubkeys_hex);
  const sortedPairs = [...signerPairs].sort((a, b) => a.signerIndex - b.signerIndex);
  if (sortedPairs.length !== threshold) {
    throw new Error(`Expected ${threshold} signatures, got ${sortedPairs.length}`);
  }
  const parts = [new Uint8Array([2, threshold, pubkeys.length])];
  for (const pk of pubkeys) parts.push(hexToBytes(pk));
  parts.push(new Uint8Array([sortedPairs.length]));
  for (const pair of sortedPairs) {
    parts.push(new Uint8Array([pair.signerIndex]));
    parts.push(hexToBytes(assertHex(pair.sigHex, SQISIGN_SIG_LEN, 'signature')));
  }
  return concatBytes(parts);
}

export function estimateMultisigAuthBytes(threshold, totalKeys) {
  // 1 (tag) + 1 (threshold) + 1 (n) + 83*N + 1 (m) + (1 + 176)*M
  return 4 + SQISIGN_PK_LEN * Number(totalKeys) + (1 + SQISIGN_SIG_LEN) * Number(threshold);
}

export function estimateMultisigTxBytes(inputs, outputs, threshold, totalKeys) {
  const bodyBytes = encodeTxBody(
    inputs.map((i) => i.outpoint ?? i),
    outputs,
  ).length;
  const authBytes = estimateMultisigAuthBytes(threshold, totalKeys);
  return bodyBytes + encodeVarint(1).length + authBytes;
}

export async function computePartialTxId(partial) {
  const inputs = partial.spent_inputs.map((si) => si.outpoint);
  const body = encodeTxBody(inputs, partial.outputs);
  return blake3DomainHash('scruple-txid-v1', bytesToHex(body));
}

export async function computePartialSighash(partial) {
  const txidHex = await computePartialTxId(partial);
  const parts = [hexToBytes(txidHex)];
  for (const si of partial.spent_inputs) {
    const utxoTxidHex = assertHex(si.utxo.txid, 32, 'utxo.txid');
    parts.push(hexToBytes(utxoTxidHex));
    parts.push(encodeOutput(si.utxo.output));
  }
  return blake3DomainHash('scruple-sighash-v1', bytesToHex(concatBytes(parts)));
}

export async function buildMultisigPartialTx({
  utxos,
  descriptor,
  toAddrVersion,
  toAddrHashHex,
  amountGrains,
  sendMax = false,
  feeRatePerByte = MIN_RELAY_FEE_PER_BYTE,
  dustFloor = DUST_FLOOR_GRAINS,
}) {
  const m = Number(descriptor.threshold);
  const pubkeys = normalizePubkeys(descriptor.pubkeys_hex);
  const vaultHash = assertHex(descriptor.addr_hash_hex, 32, 'vault addr_hash_hex');
  const destHash = assertHex(toAddrHashHex, 32, 'recipient addr_hash_hex');
  const feeRate = BigInt(feeRatePerByte) >= MIN_RELAY_FEE_PER_BYTE ? BigInt(feeRatePerByte) : MIN_RELAY_FEE_PER_BYTE;

  const eligible = [...utxos]
    .filter((u) => u.mature && !u.spentInMempool && u.addrVersion === 2 && u.addrHashHex.toLowerCase() === vaultHash)
    .sort((a, b) => {
      if (a.amount !== b.amount) return a.amount > b.amount ? -1 : 1;
      return compareOutPoints(a.outpoint, b.outpoint);
    });
  if (eligible.length === 0) {
    throw new Error('No spendable mature v2 UTXOs in vault');
  }

  let selected = [];
  let feeGrains = 0n;
  let sendAmount = 0n;
  let changeGrains = 0n;

  if (sendMax) {
    selected = eligible;
    const totalIn = selected.reduce((acc, u) => acc + u.amount, 0n);
    const estOut = [{ addr_version: toAddrVersion, addr_hash: destHash, amount: totalIn }];
    const estBytes = estimateMultisigTxBytes(selected, estOut, m, pubkeys.length);
    if (estBytes > MAX_TX_SIZE) {
      throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
    }
    feeGrains = BigInt(estBytes) * feeRate;
    sendAmount = totalIn - feeGrains;
    if (sendAmount > 0n) {
      const finalBytes = estimateMultisigTxBytes(
        selected,
        [{ addr_version: toAddrVersion, addr_hash: destHash, amount: sendAmount }],
        m,
        pubkeys.length,
      );
      if (finalBytes > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      feeGrains = BigInt(finalBytes) * feeRate;
      sendAmount = totalIn - feeGrains;
    }
    if (sendAmount < dustFloor) {
      throw new Error(`Insufficient vault funds after fee (minimum ${dustFloor} grains)`);
    }
  } else {
    const target = BigInt(amountGrains);
    if (target < dustFloor) {
      throw new Error(`Amount must be at least ${dustFloor} grains`);
    }
    let totalIn = 0n;
    for (const u of eligible) {
      selected.push(u);
      totalIn += u.amount;
      const noChangeOuts = [{ addr_version: toAddrVersion, addr_hash: destHash, amount: target }];
      const bytesNoChange = estimateMultisigTxBytes(selected, noChangeOuts, m, pubkeys.length);
      if (bytesNoChange > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      const feeNoChange = BigInt(bytesNoChange) * feeRate;
      if (totalIn >= target + feeNoChange) {
        const leftover = totalIn - target - feeNoChange;
        if (leftover >= dustFloor) {
          const withChangeOuts = [
            { addr_version: toAddrVersion, addr_hash: destHash, amount: target },
            { addr_version: 2, addr_hash: vaultHash, amount: leftover },
          ];
          const bytesWithChange = estimateMultisigTxBytes(selected, withChangeOuts, m, pubkeys.length);
          if (bytesWithChange > MAX_TX_SIZE) {
            throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
          }
          const feeWithChange = BigInt(bytesWithChange) * feeRate;
          if (totalIn >= target + feeWithChange + dustFloor) {
            feeGrains = feeWithChange;
            changeGrains = totalIn - target - feeWithChange;
          } else {
            feeGrains = totalIn - target;
            changeGrains = 0n;
          }
        } else {
          feeGrains = totalIn - target;
          changeGrains = 0n;
        }
        sendAmount = target;
        break;
      }
    }
    if (sendAmount === 0n) {
      throw new Error('Insufficient spendable funds in vault');
    }
  }

  const spentInputs = selected
    .map((u) => ({
      outpoint: {
        height: Number(u.outpoint.height),
        tx_index: Number(u.outpoint.txIndex),
        out_index: Number(u.outpoint.outIndex),
      },
      utxo: {
        txid: assertHex(u.txid, 32, 'utxo.txid'),
        output: {
          addr_version: 2,
          addr_hash: vaultHash,
          amount: u.amount.toString(),
        },
        is_coinbase: Boolean(u.isCoinbase),
      },
    }))
    .sort((a, b) => compareOutPoints(a.outpoint, b.outpoint));

  const outputs = [
    { addr_version: Number(toAddrVersion), addr_hash: destHash, amount: sendAmount.toString() },
  ];
  if (changeGrains > 0n) {
    outputs.push({ addr_version: 2, addr_hash: vaultHash, amount: changeGrains.toString() });
  }
  outputs.sort(compareOutputs);

  const partial = {
    spent_inputs: spentInputs,
    outputs,
    multisig_descriptors: [
      {
        addr_hash_hex: vaultHash,
        threshold: m,
        pubkeys_hex: pubkeys,
      },
    ],
    signatures: [],
  };
  const txid = await computePartialTxId(partial);
  const sighash = await computePartialSighash(partial);

  return {
    partial,
    txid,
    sighash,
    sendAmount,
    feeGrains,
    changeGrains,
    estimatedBytes: estimateMultisigTxBytes(spentInputs, outputs, m, pubkeys.length),
  };
}

export function validatePartialTx(partial) {
  if (!partial || typeof partial !== 'object') throw new Error('Invalid PartialTx JSON');
  if (!Array.isArray(partial.spent_inputs) || partial.spent_inputs.length === 0) {
    throw new Error('PartialTx must have at least one spent_input');
  }
  if (!Array.isArray(partial.outputs) || partial.outputs.length === 0) {
    throw new Error('PartialTx must have at least one output');
  }
  if (!Array.isArray(partial.multisig_descriptors) || partial.multisig_descriptors.length !== 1) {
    throw new Error('PartialTx must contain exactly one multisig_descriptor (v2 vault)');
  }
  const desc = partial.multisig_descriptors[0];
  const pubkeys = normalizePubkeys(desc.pubkeys_hex);
  const threshold = Number(desc.threshold);
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > pubkeys.length) {
    throw new Error(`Invalid multisig threshold ${desc.threshold} for ${pubkeys.length} keys`);
  }
  const addrHash = assertHex(desc.addr_hash_hex, 32, 'descriptor.addr_hash_hex');
  const sigs = Array.isArray(partial.signatures) ? partial.signatures : [];
  return {
    spent_inputs: [...partial.spent_inputs].sort((a, b) => compareOutPoints(a.outpoint, b.outpoint)),
    outputs: [...partial.outputs].sort(compareOutputs),
    multisig_descriptors: [{ addr_hash_hex: addrHash, threshold, pubkeys_hex: pubkeys }],
    signatures: sigs,
  };
}

export async function signPartialTx(partialInput, { pubkeyHex, secretKeyHex }) {
  const partial = validatePartialTx(partialInput);
  const desc = partial.multisig_descriptors[0];
  const pk = assertHex(pubkeyHex, SQISIGN_PK_LEN, 'pubkeyHex');
  if (!desc.pubkeys_hex.includes(pk)) {
    throw new Error('Your signing key is not one of the cosigners for this multisig vault');
  }
  const sighash = await computePartialSighash(partial);
  const sigHex = await sqisignSign(secretKeyHex, sighash);
  const ok = await sqisignVerify(pk, sighash, sigHex);
  if (!ok) throw new Error('Generated SQIsign signature failed self-verification');

  const filtered = partial.signatures.filter(
    (s) => !(s.addr_hash_hex?.toLowerCase() === desc.addr_hash_hex && s.pubkey_hex?.toLowerCase() === pk),
  );
  filtered.push({
    addr_hash_hex: desc.addr_hash_hex,
    pubkey_hex: pk,
    sig_hex: sigHex,
  });

  return {
    partial: { ...partial, signatures: filtered },
    txid: await computePartialTxId(partial),
    sighash,
    signatureCount: filtered.length,
    threshold: desc.threshold,
  };
}

export function mergePartialTxs(baseInput, incomingInput) {
  const base = validatePartialTx(baseInput);
  const incoming = validatePartialTx(incomingInput);
  const baseDesc = base.multisig_descriptors[0];
  const incDesc = incoming.multisig_descriptors[0];
  if (baseDesc.addr_hash_hex !== incDesc.addr_hash_hex) {
    throw new Error('PartialTx files are for different multisig vaults');
  }
  const sameTx =
    JSON.stringify(base.spent_inputs.map((si) => si.outpoint)) ===
      JSON.stringify(incoming.spent_inputs.map((si) => si.outpoint)) &&
    JSON.stringify(
      base.outputs.map((o) => [o.addr_version, String(o.addr_hash).toLowerCase(), String(o.amount)]),
    ) ===
      JSON.stringify(
        incoming.outputs.map((o) => [
          o.addr_version,
          String(o.addr_hash).toLowerCase(),
          String(o.amount),
        ]),
      );
  if (!sameTx) {
    throw new Error('PartialTx files are for different transactions (inputs or outputs differ)');
  }
  const allowedPks = new Set(baseDesc.pubkeys_hex.map((pk) => pk.toLowerCase()));
  const byPk = new Map();
  for (const s of [...base.signatures, ...incoming.signatures]) {
    const pk = s?.pubkey_hex?.toLowerCase();
    if (pk && s?.sig_hex && allowedPks.has(pk)) {
      byPk.set(pk, {
        addr_hash_hex: baseDesc.addr_hash_hex,
        pubkey_hex: pk,
        sig_hex: s.sig_hex.toLowerCase(),
      });
    }
  }
  return { ...base, signatures: [...byPk.values()] };
}

export async function finalizePartialTx(partialInput) {
  const partial = validatePartialTx(partialInput);
  const desc = partial.multisig_descriptors[0];
  const sighash = await computePartialSighash(partial);

  const validPairs = [];
  const seenIdx = new Set();
  for (const s of partial.signatures) {
    if (!s?.pubkey_hex || !s?.sig_hex) continue;
    if (s.addr_hash_hex && s.addr_hash_hex.toLowerCase() !== desc.addr_hash_hex) continue;
    const pk = s.pubkey_hex.toLowerCase();
    const idx = desc.pubkeys_hex.indexOf(pk);
    if (idx < 0 || seenIdx.has(idx)) continue;
    let sigHex;
    try {
      sigHex = assertHex(s.sig_hex, SQISIGN_SIG_LEN, 'sig_hex');
    } catch {
      continue;
    }
    const ok = await sqisignVerify(pk, sighash, sigHex);
    if (!ok) continue;
    seenIdx.add(idx);
    validPairs.push({ signerIndex: idx, sigHex });
    if (validPairs.length === desc.threshold) break;
  }

  if (validPairs.length < desc.threshold) {
    throw new Error(`Need ${desc.threshold} valid signatures to finalize, found ${validPairs.length}`);
  }

  const body = encodeTxBody(
    partial.spent_inputs.map((si) => si.outpoint),
    partial.outputs,
  );
  const auth = encodeMultisigAuth(desc, validPairs);
  const raw = concatBytes([body, encodeVarint(1), auth]);
  if (raw.length > MAX_TX_SIZE) {
    throw new Error(`Finalized multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
  }
  const txHex = bytesToHex(raw);
  const txid = await blake3DomainHash('scruple-txid-v1', bytesToHex(body));

  const spentUtxosForVerify = partial.spent_inputs.map((si) => ({
    txidHex: assertHex(si.utxo.txid, 32, 'utxo.txid'),
    addrVersion: Number(si.utxo.output.addr_version),
    addrHashHex: assertHex(si.utxo.output.addr_hash, 32, 'utxo.output.addr_hash'),
    amount: BigInt(si.utxo.output.amount),
    isCoinbase: Boolean(si.utxo.is_coinbase),
  }));
  const consensusOk = await verifyTransactionSignatures(txHex, spentUtxosForVerify);
  if (!consensusOk) {
    throw new Error('Finalized multisig transaction failed WASM consensus signature verification');
  }

  const totalIn = spentUtxosForVerify.reduce((a, u) => a + u.amount, 0n);
  const totalOut = partial.outputs.reduce((a, o) => a + BigInt(o.amount), 0n);
  return {
    txHex,
    txid,
    sizeBytes: raw.length,
    feeGrains: totalIn - totalOut,
    signatureCount: validPairs.length,
    threshold: desc.threshold,
  };
}
