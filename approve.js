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

chrome.runtime.sendMessage({ type: 'approve_getRequest', reqId }, (res) => {
  if (!res?.ok) {
    window.close();
    return;
  }
  const { origin, method, kind, address, network, message, to, amountXsl, feeXsl, totalXsl, sendMax } =
    res.request;
  els.originText.textContent = origin || 'unknown origin';
  els.previewAddr.textContent = `${address || to || ''} (${network || ''})`;
  els.addrPreview.classList.remove('hidden');

  if (kind === 'SEND') {
    els.badge.textContent = 'SEND XSL';
    els.title.textContent = 'Confirm Transaction';
    els.desc.textContent = sendMax
      ? 'Review and sign a Send-Max transaction.'
      : 'Review and sign this Scruple transaction.';
    if (els.addrPreviewLabel) els.addrPreviewLabel.textContent = 'Recipient';
    if (els.msgPreviewLabel) els.msgPreviewLabel.textContent = 'Transaction Details';
    els.previewMsg.textContent = [
      `To:     ${to}`,
      `Amount: ${amountXsl} XSL`,
      `Fee:    ${feeXsl} XSL`,
      `Total:  ${totalXsl} XSL`,
    ].join('\n');
    els.msgPreview.classList.remove('hidden');
    els.rememberWrap.classList.add('hidden');
  } else if (method === 'scruple_signMessage') {
    els.badge.textContent = 'SIGN MESSAGE';
    els.title.textContent = 'Signature Request';
    els.desc.textContent = 'This site is requesting a post-quantum SQIsign signature to prove address ownership.';
    els.previewMsg.textContent = message || '';
    els.msgPreview.classList.remove('hidden');
    els.rememberWrap.classList.add('hidden');
  } else {
    els.badge.textContent = 'CONNECT';
    els.title.textContent = 'Connect Scruple Wallet';
    els.desc.textContent = 'This site wants to view your active Scruple receiving address and network.';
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
