const params = new URLSearchParams(window.location.search);
const reqId = params.get('reqId');

const els = {
  originText: document.getElementById('origin-text'),
  badge: document.getElementById('action-badge'),
  title: document.getElementById('action-title'),
  desc: document.getElementById('action-desc'),
  addrPreview: document.getElementById('addr-preview'),
  addrPreviewLabel: document.getElementById('addr-preview-label'),
  previewAddr: document.getElementById('preview-addr'),
  msgPreview: document.getElementById('msg-preview'),
  msgPreviewLabel: document.getElementById('msg-preview-label'),
  previewMsg: document.getElementById('preview-msg'),
  rememberWrap: document.getElementById('remember-wrap'),
  rememberCheck: document.getElementById('remember-check'),
  rejectBtn: document.getElementById('reject-btn'),
  approveBtn: document.getElementById('approve-btn'),
};

function escapeInvisible(value, { preserveNewlines = false } = {}) {
  const text = String(value ?? '');
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (preserveNewlines && ch === '\n') {
      out += '\n';
      continue;
    }
    if (preserveNewlines && ch === '\t') {
      out += '\t';
      continue;
    }
    const invisible =
      code < 0x20 ||
      code === 0x7f ||
      (code >= 0x80 && code <= 0x9f) ||
      (code >= 0x200b && code <= 0x200f) ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2060 && code <= 0x206f) ||
      code === 0xfeff;
    out += invisible ? `\\u${code.toString(16).padStart(4, '0')}` : ch;
  }
  return out;
}

function outputLines(outputs, fallbackTo, amountXsl) {
  if (Array.isArray(outputs) && outputs.length > 0) {
    return outputs.map(
      (o, idx) =>
        `${outputs.length > 1 ? `Recipient ${idx + 1}:` : 'To:     '} ${escapeInvisible(o.address)}\nAmount: ${escapeInvisible(o.amountXsl)} XSL`,
    );
  }
  return [
    `To:     ${escapeInvisible(fallbackTo)}`,
    `Amount: ${escapeInvisible(amountXsl)} XSL`,
  ];
}

chrome.runtime.sendMessage({ type: 'approve_getRequest', reqId }, (res) => {
  if (!res?.ok) {
    window.close();
    return;
  }
  const {
    origin,
    method,
    kind,
    address,
    network,
    message,
    to,
    amountXsl,
    feeXsl,
    totalXsl,
    sendMax,
    outputs,
    signatureCount,
    threshold,
  } = res.request;

  els.originText.textContent = escapeInvisible(origin || 'unknown origin');

  const isSend = kind === 'SEND' || kind === 'SIGN_MULTISIG';
  const isSignMessage = kind === 'SIGN_MESSAGE' || method === 'scruple_signMessage';
  const isPublicKey = kind === 'PUBLIC_KEY' || method === 'scruple_getPublicKey';
  const isNodeInfo = kind === 'NODE_INFO' || method === 'scruple_getNodeInfo';

  if (isSend) {
    const list = Array.isArray(outputs) ? outputs : [];
    const recipientDisplay =
      list.length === 1
        ? escapeInvisible(list[0].address)
        : list.length > 1
          ? `${list.length} recipients`
          : escapeInvisible(to || '');
    els.previewAddr.textContent = `${recipientDisplay} (${network || ''})`;
    els.addrPreview.classList.remove('hidden');
    els.addrPreviewLabel.textContent = list.length > 1 ? 'Recipients' : 'Recipient';
    els.msgPreviewLabel.textContent = 'Transaction Details';
    const lines = [...outputLines(list, to, amountXsl)];
    if (kind === 'SIGN_MULTISIG') {
      lines.push(`Signatures: ${signatureCount}-of-${threshold}`);
      els.badge.textContent = 'SIGN TX';
      els.title.textContent = 'Sign Multisig Transaction';
      els.desc.textContent =
        'Review the vault transaction inputs and outputs before signing with your SQIsign key.';
      els.approveBtn.textContent = 'Sign';
    } else {
      els.badge.textContent = 'SEND XSL';
      els.title.textContent = 'Confirm Transaction';
      els.desc.textContent = sendMax
        ? 'Review and sign a Send-Max transaction.'
        : 'Review and sign this Scruple transaction.';
      els.approveBtn.textContent = 'Approve';
    }
    lines.push(`Fee:    ${escapeInvisible(feeXsl)} XSL`);
    lines.push(`Total:  ${escapeInvisible(totalXsl)} XSL`);
    els.previewMsg.textContent = lines.join('\n');
    els.msgPreview.classList.remove('hidden');
    els.rememberWrap.classList.add('hidden');
  } else if (isSignMessage) {
    els.previewAddr.textContent = `${escapeInvisible(address)} (${network || ''})`;
    els.addrPreview.classList.remove('hidden');
    const byteLen = new TextEncoder().encode(String(message || '')).length;
    els.badge.textContent = 'SIGN MESSAGE';
    els.title.textContent = 'Signature Request';
    els.desc.textContent =
      'This site is requesting a post-quantum SQIsign signature over the exact message bytes below.';
    els.msgPreviewLabel.textContent = `Message to Sign (SQIsign Round-3 • ${byteLen} bytes)`;
    els.previewMsg.textContent = escapeInvisible(message || '', { preserveNewlines: true });
    els.msgPreview.classList.remove('hidden');
    els.rememberWrap.classList.add('hidden');
    els.approveBtn.textContent = 'Sign';
  } else if (isPublicKey) {
    els.previewAddr.textContent = `${escapeInvisible(address)} (${network || ''})`;
    els.addrPreview.classList.remove('hidden');
    els.addrPreviewLabel.textContent = 'Account';
    els.badge.textContent = 'PUBLIC KEY';
    els.title.textContent = 'Share Public Key';
    els.desc.textContent =
      'This site wants to read your 83-byte SQIsign public key, active address, and network.';
    els.msgPreview.classList.add('hidden');
    els.approveBtn.textContent = 'Approve';
  } else if (isNodeInfo) {
    els.previewAddr.textContent = `${escapeInvisible(address)} (${network || ''})`;
    els.addrPreview.classList.remove('hidden');
    els.addrPreviewLabel.textContent = 'Account';
    els.badge.textContent = 'NODE INFO';
    els.title.textContent = 'Share Node Status';
    els.desc.textContent =
      'This site wants to read chain status from your configured RPC / Electrum node.';
    els.msgPreview.classList.add('hidden');
    els.approveBtn.textContent = 'Approve';
  } else {
    els.previewAddr.textContent = `${escapeInvisible(address || to || '')} (${network || ''})`;
    els.addrPreview.classList.remove('hidden');
    els.addrPreviewLabel.textContent = 'Account';
    els.badge.textContent = 'CONNECT';
    els.title.textContent = 'Connect Scruple Wallet';
    els.desc.textContent =
      'This site wants to view your active Scruple receiving address, public key, and network.';
    els.msgPreview.classList.add('hidden');
    els.approveBtn.textContent = 'Approve';
  }
});

els.approveBtn.addEventListener('click', () => {
  els.approveBtn.disabled = true;
  els.rejectBtn.disabled = true;
  chrome.runtime.sendMessage(
    {
      type: 'approve_resolve',
      reqId,
      approved: true,
      remember: els.rememberCheck.checked,
    },
    () => window.close(),
  );
});

els.rejectBtn.addEventListener('click', () => {
  els.approveBtn.disabled = true;
  els.rejectBtn.disabled = true;
  chrome.runtime.sendMessage(
    {
      type: 'approve_resolve',
      reqId,
      approved: false,
      remember: false,
    },
    () => window.close(),
  );
});
