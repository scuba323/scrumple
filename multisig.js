import {
  ADDR_VERSION_MULTISIG_SQISIGN_L1,
  ADDR_VERSION_SQISIGN_L1,
  DUST_FLOOR_GRAINS,
  MAX_MULTISIG_KEYS,
  MAX_STANDARD_TX_OUTPUTS,
  MAX_TX_IO,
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
const DECIMAL_RE = /^\d+$/;
const MAX_SIGNATURES_IN_PARTIAL = 256;

function assertHex(str, byteLen, label) {
  if (typeof str !== 'string' || !HEX_RE.test(str) || str.length !== byteLen * 2) {
    throw new Error(`${label} must be ${byteLen} bytes (${byteLen * 2} hex chars)`);
  }
  return str.toLowerCase();
}

function toBigIntNonNegative(value, label) {
  let n;
  if (typeof value === 'bigint') {
    n = value;
  } else if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      throw new Error(`${label} must be a safe integer`);
    }
    n = BigInt(value);
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!DECIMAL_RE.test(trimmed)) {
      throw new Error(`${label} must be a non-negative decimal integer`);
    }
    n = BigInt(trimmed);
  } else {
    throw new Error(`${label} must be an integer`);
  }
  if (n < 0n) throw new Error(`${label} must be non-negative`);
  return n;
}

function toSafeInteger(value, label) {
  const n = toBigIntNonNegative(value, label);
  if (n > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`${label} exceeds safe integer range`);
  }
  return Number(n);
}

function toBigIntPositive(value, label) {
  const n = toBigIntNonNegative(value, label);
  if (n <= 0n) throw new Error(`${label} must be > 0`);
  return n;
}

function assertAddrVersion(value, label) {
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new Error(`${label} must be 1 or 2`);
  }
  const v = Number(value);
  if (
    !Number.isInteger(v) ||
    (v !== ADDR_VERSION_SQISIGN_L1 && v !== ADDR_VERSION_MULTISIG_SQISIGN_L1)
  ) {
    throw new Error(`${label} must be 1 or 2`);
  }
  return v;
}

function field(obj, snake, camel) {
  if (obj == null || typeof obj !== 'object') return undefined;
  return obj[snake] !== undefined ? obj[snake] : obj[camel];
}

function canonicalOutPoint(op, label = 'outpoint') {
  if (!op || typeof op !== 'object') throw new Error(`${label} must be an object`);
  const height = toSafeInteger(op.height, `${label}.height`);
  const txIndex = toSafeInteger(field(op, 'tx_index', 'txIndex') ?? 0, `${label}.tx_index`);
  const outIndex = toSafeInteger(field(op, 'out_index', 'outIndex') ?? 0, `${label}.out_index`);
  return { height, tx_index: txIndex, out_index: outIndex };
}

function outpointKeyString(op) {
  const height = toBigIntNonNegative(op.height, 'outpoint.height');
  const txIndex = toBigIntNonNegative(field(op, 'tx_index', 'txIndex') ?? 0, 'outpoint.tx_index');
  const outIndex = toBigIntNonNegative(field(op, 'out_index', 'outIndex') ?? 0, 'outpoint.out_index');
  return `${height}:${txIndex}:${outIndex}`;
}

export function encodeVarint(value) {
  let n;
  if (typeof value === 'bigint') {
    n = value;
  } else if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new Error('varint value must be a safe integer');
    n = BigInt(value);
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!DECIMAL_RE.test(trimmed)) throw new Error('varint value must be a non-negative integer');
    n = BigInt(trimmed);
  } else {
    throw new Error('varint value must be an integer');
  }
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
  const p = canonicalOutPoint(op, 'outpoint');
  return concatBytes([
    encodeVarint(p.height),
    encodeVarint(p.tx_index),
    encodeVarint(p.out_index),
  ]);
}

export function encodeOutput(out) {
  if (!out || typeof out !== 'object') throw new Error('Output must be an object');
  const version = assertAddrVersion(field(out, 'addr_version', 'addrVersion'), 'output.addr_version');
  const hashHex = assertHex(field(out, 'addr_hash', 'addrHashHex'), 32, 'output.addr_hash');
  const amount = toBigIntPositive(out.amount, 'output.amount');
  return concatBytes([new Uint8Array([version]), hexToBytes(hashHex), encodeVarint(amount)]);
}

function compareOutPoints(a, b) {
  const ah = toBigIntNonNegative(a.height, 'outpoint.height');
  const bh = toBigIntNonNegative(b.height, 'outpoint.height');
  if (ah !== bh) return ah < bh ? -1 : 1;
  const at = toBigIntNonNegative(field(a, 'tx_index', 'txIndex') ?? 0, 'outpoint.tx_index');
  const bt = toBigIntNonNegative(field(b, 'tx_index', 'txIndex') ?? 0, 'outpoint.tx_index');
  if (at !== bt) return at < bt ? -1 : 1;
  const ao = toBigIntNonNegative(field(a, 'out_index', 'outIndex') ?? 0, 'outpoint.out_index');
  const bo = toBigIntNonNegative(field(b, 'out_index', 'outIndex') ?? 0, 'outpoint.out_index');
  if (ao !== bo) return ao < bo ? -1 : 1;
  return 0;
}

function compareOutputs(a, b) {
  const av = Number(field(a, 'addr_version', 'addrVersion'));
  const bv = Number(field(b, 'addr_version', 'addrVersion'));
  if (av !== bv) return av - bv;
  const ah = String(field(a, 'addr_hash', 'addrHashHex')).toLowerCase();
  const bh = String(field(b, 'addr_hash', 'addrHashHex')).toLowerCase();
  if (ah !== bh) return ah < bh ? -1 : 1;
  const aa = toBigIntNonNegative(a.amount, 'output.amount');
  const ba = toBigIntNonNegative(b.amount, 'output.amount');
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
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new Error('Transaction requires at least one input');
  }
  if (!Array.isArray(outputs) || outputs.length === 0) {
    throw new Error('Transaction requires at least one output');
  }
  if (inputs.length > MAX_TX_IO) {
    throw new Error(`Transaction input count ${inputs.length} exceeds MAX_TX_IO (${MAX_TX_IO})`);
  }
  if (outputs.length > MAX_STANDARD_TX_OUTPUTS) {
    throw new Error(
      `Transaction output count ${outputs.length} exceeds MAX_STANDARD_TX_OUTPUTS (${MAX_STANDARD_TX_OUTPUTS})`,
    );
  }
  const parts = [new Uint8Array([0]), encodeVarint(inputs.length)];
  for (const op of inputs) parts.push(encodeOutPoint(op));
  parts.push(encodeVarint(outputs.length));
  for (const out of outputs) parts.push(encodeOutput(out));
  return concatBytes(parts);
}

export function encodeMultisigAuth(descriptor, signerPairs) {
  const threshold = Number(descriptor.threshold);
  const pubkeys = normalizePubkeys(descriptor.pubkeys_hex);
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > pubkeys.length) {
    throw new Error(`Invalid multisig threshold ${descriptor.threshold}`);
  }
  if (!Array.isArray(signerPairs) || signerPairs.length !== threshold) {
    throw new Error(`Expected ${threshold} signatures, got ${Array.isArray(signerPairs) ? signerPairs.length : 0}`);
  }
  const seen = new Set();
  const sortedPairs = [...signerPairs].sort((a, b) => Number(a.signerIndex) - Number(b.signerIndex));
  for (const pair of sortedPairs) {
    const idx = Number(pair?.signerIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= pubkeys.length) {
      throw new Error(`Invalid signerIndex ${pair?.signerIndex}`);
    }
    if (seen.has(idx)) throw new Error(`Duplicate signerIndex ${idx}`);
    seen.add(idx);
  }
  const parts = [
    new Uint8Array([
      ADDR_VERSION_MULTISIG_SQISIGN_L1,
      threshold,
      pubkeys.length,
    ]),
  ];
  for (const pk of pubkeys) parts.push(hexToBytes(pk));
  parts.push(new Uint8Array([sortedPairs.length]));
  for (const pair of sortedPairs) {
    parts.push(new Uint8Array([Number(pair.signerIndex)]));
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
  pendingOutpoints = null,
}) {
  const m = Number(descriptor.threshold);
  const pubkeys = normalizePubkeys(descriptor.pubkeys_hex);
  if (!Number.isInteger(m) || m < 1 || m > pubkeys.length) {
    throw new Error(`Invalid multisig threshold ${descriptor.threshold}`);
  }
  const vaultHash = assertHex(descriptor.addr_hash_hex, 32, 'vault addr_hash_hex');
  const derivedVaultHash = await multisigAddressHash(m, pubkeys);
  if (derivedVaultHash.toLowerCase() !== vaultHash) {
    throw new Error('Multisig descriptor addr_hash_hex does not commit to threshold/pubkeys');
  }
  const destVersion = assertAddrVersion(toAddrVersion, 'toAddrVersion');
  const destHash = assertHex(toAddrHashHex, 32, 'recipient addr_hash_hex');
  const minFeeRate = BigInt(MIN_RELAY_FEE_PER_BYTE);
  const parsedFeeRate = toBigIntNonNegative(feeRatePerByte, 'feeRatePerByte');
  const feeRate = parsedFeeRate >= minFeeRate ? parsedFeeRate : minFeeRate;
  const parsedDustFloor = toBigIntNonNegative(dustFloor, 'dustFloor');
  const pending = pendingOutpoints instanceof Set ? pendingOutpoints : new Set();

  const eligible = [...utxos]
    .filter(
      (u) =>
        u.mature &&
        !u.spentInMempool &&
        u.addrVersion === ADDR_VERSION_MULTISIG_SQISIGN_L1 &&
        String(u.addrHashHex).toLowerCase() === vaultHash &&
        !pending.has(outpointKeyString(u.outpoint)),
    )
    .sort((a, b) => {
      if (a.amount !== b.amount) return a.amount > b.amount ? -1 : 1;
      return compareOutPoints(a.outpoint, b.outpoint);
    });
  if (eligible.length === 0) {
    throw new Error('No spendable mature v2 UTXOs in vault');
  }
  if (eligible.length > MAX_TX_IO) {
    throw new Error(`Vault UTXO count ${eligible.length} exceeds MAX_TX_IO (${MAX_TX_IO})`);
  }

  let selected = [];
  let feeGrains = 0n;
  let sendAmount = 0n;
  let changeGrains = 0n;

  if (sendMax) {
    selected = eligible;
    const totalIn = selected.reduce((acc, u) => acc + u.amount, 0n);
    let amount = totalIn;
    let fee = 0n;
    let converged = false;
    for (let i = 0; i < 8; i++) {
      const estOut = [{ addr_version: destVersion, addr_hash: destHash, amount }];
      const estBytes = estimateMultisigTxBytes(selected, estOut, m, pubkeys.length);
      if (estBytes > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      fee = BigInt(estBytes) * feeRate;
      const nextAmount = totalIn - fee;
      if (nextAmount === amount) {
        converged = true;
        break;
      }
      amount = nextAmount;
      if (amount <= 0n) break;
    }
    if (amount > 0n) {
      const finalBytes = estimateMultisigTxBytes(
        selected,
        [{ addr_version: destVersion, addr_hash: destHash, amount }],
        m,
        pubkeys.length,
      );
      if (finalBytes > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      fee = BigInt(finalBytes) * feeRate;
      amount = totalIn - fee;
    }
    if (!converged && amount > 0n) {
      // One final convergence check after the exact byte estimate.
      const finalBytes = estimateMultisigTxBytes(
        selected,
        [{ addr_version: destVersion, addr_hash: destHash, amount }],
        m,
        pubkeys.length,
      );
      if (finalBytes > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      fee = BigInt(finalBytes) * feeRate;
      amount = totalIn - fee;
    }
    feeGrains = fee;
    sendAmount = amount;
    if (sendAmount < parsedDustFloor) {
      throw new Error(`Insufficient vault funds after fee (minimum ${parsedDustFloor} grains)`);
    }
  } else {
    const target = toBigIntPositive(amountGrains, 'amountGrains');
    if (target < parsedDustFloor) {
      throw new Error(`Amount must be at least ${parsedDustFloor} grains`);
    }
    let totalIn = 0n;
    for (const u of eligible) {
      selected.push(u);
      totalIn += u.amount;
      const noChangeOuts = [{ addr_version: destVersion, addr_hash: destHash, amount: target }];
      const bytesNoChange = estimateMultisigTxBytes(selected, noChangeOuts, m, pubkeys.length);
      if (bytesNoChange > MAX_TX_SIZE) {
        throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
      }
      const feeNoChange = BigInt(bytesNoChange) * feeRate;
      if (totalIn >= target + feeNoChange) {
        const leftover = totalIn - target - feeNoChange;
        if (leftover >= parsedDustFloor) {
          const withChangeOuts = [
            { addr_version: destVersion, addr_hash: destHash, amount: target },
            { addr_version: ADDR_VERSION_MULTISIG_SQISIGN_L1, addr_hash: vaultHash, amount: leftover },
          ];
          const bytesWithChange = estimateMultisigTxBytes(selected, withChangeOuts, m, pubkeys.length);
          if (bytesWithChange > MAX_TX_SIZE) {
            throw new Error(`Multisig transaction exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
          }
          const feeWithChange = BigInt(bytesWithChange) * feeRate;
          if (totalIn >= target + feeWithChange + parsedDustFloor) {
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
    .map((u) => {
      const outpoint = canonicalOutPoint(u.outpoint, 'utxo.outpoint');
      return {
        outpoint,
        utxo: {
          txid: assertHex(u.txid, 32, 'utxo.txid'),
          output: {
            addr_version: ADDR_VERSION_MULTISIG_SQISIGN_L1,
            addr_hash: vaultHash,
            amount: toBigIntPositive(u.amount, 'utxo.amount').toString(),
          },
          is_coinbase: Boolean(u.isCoinbase),
        },
      };
    })
    .sort((a, b) => compareOutPoints(a.outpoint, b.outpoint));

  const outputs = [
    {
      addr_version: destVersion,
      addr_hash: destHash,
      amount: toBigIntPositive(sendAmount, 'sendAmount').toString(),
    },
  ];
  if (changeGrains > 0n) {
    outputs.push({
      addr_version: ADDR_VERSION_MULTISIG_SQISIGN_L1,
      addr_hash: vaultHash,
      amount: changeGrains.toString(),
    });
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

export async function validatePartialTx(
  partial,
  {
    dustFloor = DUST_FLOOR_GRAINS,
    feeRatePerByte = MIN_RELAY_FEE_PER_BYTE,
    enforceFee = true,
  } = {},
) {
  if (!partial || typeof partial !== 'object') throw new Error('Invalid PartialTx JSON');
  if (!Array.isArray(partial.spent_inputs) || partial.spent_inputs.length === 0) {
    throw new Error('PartialTx must have at least one spent_input');
  }
  if (!Array.isArray(partial.outputs) || partial.outputs.length === 0) {
    throw new Error('PartialTx must have at least one output');
  }
  if (partial.spent_inputs.length > MAX_TX_IO) {
    throw new Error(`PartialTx input count exceeds MAX_TX_IO (${MAX_TX_IO})`);
  }
  if (partial.outputs.length > MAX_STANDARD_TX_OUTPUTS) {
    throw new Error(
      `PartialTx output count exceeds MAX_STANDARD_TX_OUTPUTS (${MAX_STANDARD_TX_OUTPUTS})`,
    );
  }
  if (!Array.isArray(partial.multisig_descriptors) || partial.multisig_descriptors.length !== 1) {
    throw new Error('PartialTx must contain exactly one multisig_descriptor (v2 vault)');
  }
  const desc = partial.multisig_descriptors[0];
  if (!desc || typeof desc !== 'object') {
    throw new Error('PartialTx multisig_descriptor is invalid');
  }
  const pubkeys = normalizePubkeys(desc.pubkeys_hex);
  const threshold = Number(desc.threshold);
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > pubkeys.length) {
    throw new Error(`Invalid multisig threshold ${desc.threshold} for ${pubkeys.length} keys`);
  }
  const addrHash = assertHex(desc.addr_hash_hex, 32, 'descriptor.addr_hash_hex');
  const derivedHash = await multisigAddressHash(threshold, pubkeys);
  if (derivedHash.toLowerCase() !== addrHash) {
    throw new Error(
      'PartialTx descriptor addr_hash_hex does not match threshold/pubkeys_hex',
    );
  }

  const seenOutpoints = new Set();
  const spentInputs = partial.spent_inputs.map((si, idx) => {
    if (!si || typeof si !== 'object') {
      throw new Error(`spent_inputs[${idx}] must be an object`);
    }
    const outpoint = canonicalOutPoint(si.outpoint, `spent_inputs[${idx}].outpoint`);
    const key = outpointKeyString(outpoint);
    if (seenOutpoints.has(key)) {
      throw new Error(`Duplicate spent_input outpoint ${key}`);
    }
    seenOutpoints.add(key);
    const utxo = si.utxo;
    if (!utxo || typeof utxo !== 'object') {
      throw new Error(`spent_inputs[${idx}].utxo must be an object`);
    }
    const txid = assertHex(utxo.txid, 32, `spent_inputs[${idx}].utxo.txid`);
    const rawOutput = utxo.output;
    if (!rawOutput || typeof rawOutput !== 'object') {
      throw new Error(`spent_inputs[${idx}].utxo.output must be an object`);
    }
    const version = assertAddrVersion(
      field(rawOutput, 'addr_version', 'addrVersion'),
      `spent_inputs[${idx}].utxo.output.addr_version`,
    );
    if (version !== ADDR_VERSION_MULTISIG_SQISIGN_L1) {
      throw new Error(`spent_inputs[${idx}].utxo.output.addr_version must be 2 for a v2 vault`);
    }
    const outputHash = assertHex(
      field(rawOutput, 'addr_hash', 'addrHashHex'),
      32,
      `spent_inputs[${idx}].utxo.output.addr_hash`,
    );
    if (outputHash !== addrHash) {
      throw new Error(
        `spent_inputs[${idx}].utxo.output.addr_hash does not match descriptor vault`,
      );
    }
    const amount = toBigIntPositive(
      rawOutput.amount,
      `spent_inputs[${idx}].utxo.output.amount`,
    );
    return {
      outpoint,
      utxo: {
        txid,
        output: {
          addr_version: ADDR_VERSION_MULTISIG_SQISIGN_L1,
          addr_hash: outputHash,
          amount: amount.toString(),
        },
        is_coinbase: Boolean(utxo.is_coinbase),
      },
    };
  });

  const parsedDustFloor = toBigIntNonNegative(dustFloor, 'dustFloor');
  const outputs = partial.outputs.map((o, idx) => {
    if (!o || typeof o !== 'object') {
      throw new Error(`outputs[${idx}] must be an object`);
    }
    const version = assertAddrVersion(
      field(o, 'addr_version', 'addrVersion'),
      `outputs[${idx}].addr_version`,
    );
    const hash = assertHex(field(o, 'addr_hash', 'addrHashHex'), 32, `outputs[${idx}].addr_hash`);
    const amount = toBigIntPositive(o.amount, `outputs[${idx}].amount`);
    if (amount < parsedDustFloor) {
      throw new Error(
        `outputs[${idx}].amount ${amount} is below dust floor (${parsedDustFloor} grains)`,
      );
    }
    return { addr_version: version, addr_hash: hash, amount: amount.toString() };
  });

  spentInputs.sort((a, b) => compareOutPoints(a.outpoint, b.outpoint));
  outputs.sort(compareOutputs);

  const totalIn = spentInputs.reduce((acc, si) => acc + BigInt(si.utxo.output.amount), 0n);
  const totalOut = outputs.reduce((acc, o) => acc + BigInt(o.amount), 0n);
  if (totalOut >= totalIn) {
    throw new Error('PartialTx outputs must be less than total input amount (positive fee required)');
  }
  const feeGrains = totalIn - totalOut;
  const estimatedBytes = estimateMultisigTxBytes(spentInputs, outputs, threshold, pubkeys.length);
  if (estimatedBytes > MAX_TX_SIZE) {
    throw new Error(`PartialTx exceeds MAX_TX_SIZE (${MAX_TX_SIZE} bytes)`);
  }
  if (enforceFee) {
    const minFeeRate = BigInt(MIN_RELAY_FEE_PER_BYTE);
    const parsedFeeRate = toBigIntNonNegative(feeRatePerByte, 'feeRatePerByte');
    const feeRate = parsedFeeRate >= minFeeRate ? parsedFeeRate : minFeeRate;
    const minFee = BigInt(estimatedBytes) * feeRate;
    if (feeGrains < minFee) {
      throw new Error(
        `PartialTx fee ${feeGrains} grains is below minimum relay fee ${minFee} grains`,
      );
    }
  }

  const rawSigs = partial.signatures === undefined ? [] : partial.signatures;
  if (!Array.isArray(rawSigs)) {
    throw new Error('PartialTx signatures must be an array');
  }
  if (rawSigs.length > MAX_SIGNATURES_IN_PARTIAL) {
    throw new Error(`PartialTx has too many signature entries (max ${MAX_SIGNATURES_IN_PARTIAL})`);
  }
  const sigs = rawSigs.map((s, idx) => {
    if (!s || typeof s !== 'object') {
      throw new Error(`signatures[${idx}] must be an object`);
    }
    const normalized = {};
    if (typeof s.addr_hash_hex === 'string') normalized.addr_hash_hex = s.addr_hash_hex.toLowerCase();
    if (typeof s.pubkey_hex === 'string') normalized.pubkey_hex = s.pubkey_hex.toLowerCase();
    if (typeof s.sig_hex === 'string') normalized.sig_hex = s.sig_hex.toLowerCase();
    return normalized;
  });

  return {
    spent_inputs: spentInputs,
    outputs,
    multisig_descriptors: [{ addr_hash_hex: addrHash, threshold, pubkeys_hex: pubkeys }],
    signatures: sigs,
  };
}

export async function signPartialTx(partialInput, { pubkeyHex, secretKeyHex }) {
  const partial = await validatePartialTx(partialInput);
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
    (s) => !(s.addr_hash_hex === desc.addr_hash_hex && s.pubkey_hex === pk),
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

export async function mergePartialTxs(baseInput, incomingInput) {
  const base = await validatePartialTx(baseInput);
  const incoming = await validatePartialTx(incomingInput);
  const baseDesc = base.multisig_descriptors[0];
  const incDesc = incoming.multisig_descriptors[0];
  if (baseDesc.addr_hash_hex !== incDesc.addr_hash_hex) {
    throw new Error('PartialTx files are for different multisig vaults');
  }
  if (
    baseDesc.threshold !== incDesc.threshold ||
    JSON.stringify(baseDesc.pubkeys_hex) !== JSON.stringify(incDesc.pubkeys_hex)
  ) {
    throw new Error('PartialTx files contain different multisig descriptors');
  }
  const sameTx =
    JSON.stringify(base.spent_inputs.map((si) => si.outpoint)) ===
      JSON.stringify(incoming.spent_inputs.map((si) => si.outpoint)) &&
    JSON.stringify(
      base.spent_inputs.map((si) => [
        si.utxo.txid,
        si.utxo.output.addr_version,
        si.utxo.output.addr_hash,
        si.utxo.output.amount,
        si.utxo.is_coinbase,
      ]),
    ) ===
      JSON.stringify(
        incoming.spent_inputs.map((si) => [
          si.utxo.txid,
          si.utxo.output.addr_version,
          si.utxo.output.addr_hash,
          si.utxo.output.amount,
          si.utxo.is_coinbase,
        ]),
      ) &&
    JSON.stringify(
      base.outputs.map((o) => [o.addr_version, o.addr_hash, o.amount]),
    ) ===
      JSON.stringify(
        incoming.outputs.map((o) => [o.addr_version, o.addr_hash, o.amount]),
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
  const partial = await validatePartialTx(partialInput);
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
  if (totalIn <= totalOut) {
    throw new Error('Finalized multisig transaction has a non-positive fee');
  }
  return {
    txHex,
    txid,
    sizeBytes: raw.length,
    feeGrains: totalIn - totalOut,
    totalInGrains: totalIn,
    totalOutGrains: totalOut,
    outputs: partial.outputs.map((o) => ({
      addr_version: o.addr_version,
      addr_hash: o.addr_hash,
      amount: o.amount,
    })),
    spentOutpoints: partial.spent_inputs.map((si) => ({
      height: si.outpoint.height,
      txIndex: si.outpoint.tx_index,
      outIndex: si.outpoint.out_index,
    })),
    signatureCount: validPairs.length,
    threshold: desc.threshold,
  };
}
