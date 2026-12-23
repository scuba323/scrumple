const views = {
  unlock: document.getElementById('view-unlock'),
  main: document.getElementById('view-main'),
  settings: document.getElementById('view-settings'),
};

const els = {
  rpcBadge: document.getElementById('rpc-badge'),
  expandBtn: document.getElementById('expand-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  lockBtn: document.getElementById('lock-btn'),
  status: document.getElementById('status'),
  unlockAddr: document.getElementById('unlock-addr'),
  unlockForm: document.getElementById('unlock-form'),
  unlockPass: document.getElementById('unlock-pass'),
  mainNet: document.getElementById('main-network'),
  mainAddr: document.getElementById('main-address'),
  copyAddrBtn: document.getElementById('copy-addr-btn'),
  vaultBanner: document.getElementById('vault-banner'),
  mainVaultAddr: document.getElementById('main-vault-address'),
  copyVaultBtn: document.getElementById('copy-vault-btn'),
  sitesEmpty: document.getElementById('sites-empty'),
  sitesList: document.getElementById('sites-list'),
  backBtn: document.getElementById('back-btn'),
  fullSettingsBtn: document.getElementById('full-settings-btn'),
  setAutoLock: document.getElementById('set-autolock'),
  advRpcUrl: document.getElementById('adv-rpc-url'),
  rpcUrlLabel: document.getElementById('rpc-url-label'),
  advRpcCookie: document.getElementById('adv-rpc-cookie'),
  saveRpcBtn: document.getElementById('save-rpc-btn'),
  revealForm: document.getElementById('reveal-form'),
  revealPass: document.getElementById('reveal-pass'),
  revealBox: document.getElementById('reveal-box'),
  hidePhraseBtn: document.getElementById('hide-phrase-btn'),
  advPubkey: document.getElementById('adv-pubkey'),
  copyPkBtn: document.getElementById('copy-pk-btn'),
  advVaultInput: document.getElementById('adv-vault-input'),
  saveVaultBtn: document.getElementById('save-vault-btn'),
  resetInitBtn: document.getElementById('reset-init-btn'),
  resetConfirmBox: document.getElementById('reset-confirm-box'),
  resetConfirmInput: document.getElementById('reset-confirm-input'),
  resetConfirmBtn: document.getElementById('reset-confirm-btn'),
  resetCancelBtn: document.getElementById('reset-cancel-btn'),
};

for (const btn of document.querySelectorAll('.pw-toggle')) {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const isHidden = target.type === 'password';
    target.type = isHidden ? 'text' : 'password';
    btn.textContent = isHidden ? 'Hide' : 'Show';
  });
}

function showView(name) {
  for (const [k, el] of Object.entries(views)) {
    el.classList.toggle('hidden', k !== name);
  }
  const unlockedView = name === 'main' || name === 'settings';
  els.expandBtn.classList.toggle('hidden', !unlockedView && name !== 'unlock');
  els.settingsBtn.classList.toggle('hidden', name !== 'main');
  els.lockBtn.classList.toggle('hidden', !unlockedView);
}

function showStatus(ok, text) {
  els.status.textContent = text;
  els.status.className = `status ${ok ? 'ok' : 'err'}`;
}

function clearStatus() {
  els.status.className = 'status hidden';
}

const NETWORK_HRP = {
  devnet: 'dxsl',
  testnet: 'txsl',
  mainnet: 'xsl',
};

let currentNetwork = 'devnet';

function applyNetworkLabels(network) {
  const net = NETWORK_HRP[network] ? network : 'devnet';
  currentNetwork = net;
  const hrp = NETWORK_HRP[net];
  if (els.rpcUrlLabel) {
    els.rpcUrlLabel.textContent = `Electrum / RPC URL (${net})`;
  }
  if (els.advRpcUrl) {
    els.advRpcUrl.placeholder =
      net === 'devnet' ? 'http://127.0.0.1:50001' : `https://... (${net} Electrum or RPC)`;
  }
  if (els.advVaultInput) {
    els.advVaultInput.placeholder = `Optional v2 vault (${hrp}1z...)`;
  }
}

function updateRpcBadge(nodeStatus) {
  if (nodeStatus?.networkMismatch) {
    const actual = nodeStatus.network ? `: ${nodeStatus.network}` : '';
    els.rpcBadge.textContent = `wrong net${actual}`;
    els.rpcBadge.className = 'pill pill-off';
    return;
  }
  if (nodeStatus?.online) {
    const h = nodeStatus.info?.tip_height ?? nodeStatus.info?.tipHeight ?? nodeStatus.info?.height;
    if (nodeStatus.mode === 'read-only') {
      els.rpcBadge.textContent = h != null ? `read-only #${h}` : 'read-only';
      els.rpcBadge.className = 'pill pill-ro';
    } else {
      els.rpcBadge.textContent = h != null ? `RPC #${h}` : 'RPC online';
      els.rpcBadge.className = 'pill pill-on';
    }
  } else {
    els.rpcBadge.textContent = 'offline';
    els.rpcBadge.className = 'pill pill-off';
  }
}

function renderSites(origins = []) {
  els.sitesList.textContent = '';
  if (origins.length === 0) {
    els.sitesEmpty.classList.remove('hidden');
    return;
  }
  els.sitesEmpty.classList.add('hidden');
  for (const origin of origins) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = origin;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'disconnect';
    btn.textContent = 'Revoke';
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'popup_disconnectOrigin', origin }, (res) => {
        if (res?.ok) renderSites(res.connectedOrigins);
      });
    });
    li.append(span, btn);
    els.sitesList.appendChild(li);
  }
}

function populateMain(state) {
  const net = state.network || 'devnet';
  applyNetworkLabels(net);
  els.mainNet.value = net;
  els.mainAddr.textContent = state.address || '';
  els.setAutoLock.value = String(state.autoLockMinutes ?? 15);
  els.advPubkey.value = state.publicKeyHex || '';
  els.advVaultInput.value = state.vaultAddress || '';
  els.advRpcUrl.value = state.rpcUrl || '';
  els.advRpcCookie.value = state.rpcCookie || '';
  if (state.vaultAddress) {
    els.mainVaultAddr.textContent = state.vaultAddress;
    els.vaultBanner.classList.remove('hidden');
  } else {
    els.vaultBanner.classList.add('hidden');
  }
  renderSites(state.connectedOrigins);
}

function openFullPage(hash = '') {
  chrome.tabs.create({ url: chrome.runtime.getURL(`app.html${hash}`) });
  window.close();
}

function refresh() {
  chrome.runtime.sendMessage({ type: 'popup_getState' }, (res) => {
    if (!res?.ok) return;
    updateRpcBadge(res.nodeStatus);
    if (!res.hasVault) {
      openFullPage();
      return;
    }
    if (!res.unlocked) {
      els.unlockAddr.textContent = res.state.address || '';
      showView('unlock');
      return;
    }
    populateMain(res.state);
    refreshPopupBalance();
    showView('main');
  });
}

els.expandBtn.addEventListener('click', () => openFullPage());
els.fullSettingsBtn.addEventListener('click', () => openFullPage('#settings'));
document.getElementById('send-open-btn').addEventListener('click', () => openFullPage('#wallet'));
document.getElementById('sign-verify-btn').addEventListener('click', () => openFullPage('#sign'));
document.getElementById('refresh-balance-btn').addEventListener('click', refreshPopupBalance);

let popupBalanceSeq = 0;

function refreshPopupBalance() {
  const balEl = document.getElementById('popup-balance');
  const metaEl = document.getElementById('popup-balance-meta');
  if (!balEl) return;
  const seq = ++popupBalanceSeq;
  metaEl.textContent = 'Checking...';
  chrome.runtime.sendMessage({ type: 'popup_getBalance' }, (res) => {
    if (seq !== popupBalanceSeq) return;
    if (!res?.ok) {
      balEl.textContent = '— XSL';
      metaEl.textContent = res?.error || 'Unavailable';
      return;
    }
    balEl.textContent = `${res.spendableXsl} XSL`;
    const parts = [`${res.spendableCount} spendable`];
    if (res.immatureCount > 0) parts.push(`${res.immatureXsl} XSL immature`);
    if (res.pendingCount > 0) parts.push(`${res.pendingCount} pending`);
    metaEl.textContent = parts.join(' · ');
  });
}
els.settingsBtn.addEventListener('click', () => {
  clearStatus();
  showView('settings');
});
els.backBtn.addEventListener('click', () => {
  clearStatus();
  showView('main');
});

els.unlockForm.addEventListener('submit', (e) => {
  e.preventDefault();
  showStatus(true, 'Unlocking vault...');
  chrome.runtime.sendMessage({ type: 'popup_unlock', passphrase: els.unlockPass.value }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Unlock failed');
    els.unlockPass.value = '';
    clearStatus();
    refresh();
  });
});

els.lockBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'popup_lock' }, () => {
    els.revealBox.classList.add('hidden');
    els.revealBox.textContent = '';
    if (els.revealPass) els.revealPass.value = '';
    clearStatus();
    refresh();
  });
});

els.mainNet.addEventListener('change', () => {
  chrome.runtime.sendMessage({ type: 'popup_setNetwork', network: els.mainNet.value }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Failed to switch network');
    if (res.state) populateMain(res.state);
    else {
      applyNetworkLabels(res.network);
      els.mainAddr.textContent = res.address;
    }
    if (res.nodeStatus) updateRpcBadge(res.nodeStatus);
    refreshPopupBalance();
    if (res.nodeStatus?.networkMismatch) {
      showStatus(false, `Switched to ${res.network}, but server reports a different network`);
    } else {
      showStatus(true, `Switched to ${res.network}`);
    }
  });
});

async function copyPopupText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showStatus(true, okMsg);
  } catch (err) {
    showStatus(false, err?.message || 'Clipboard copy failed');
  }
}

els.copyAddrBtn.addEventListener('click', () => copyPopupText(els.mainAddr.textContent, 'Address copied!'));

els.copyVaultBtn.addEventListener('click', () => copyPopupText(els.mainVaultAddr.textContent, 'Vault address copied!'));

els.setAutoLock.addEventListener('change', () => {
  chrome.runtime.sendMessage(
    { type: 'popup_setAutoLock', autoLockMinutes: Number(els.setAutoLock.value) },
    (res) => {
      if (res?.ok) showStatus(true, 'Auto-lock timer updated');
    },
  );
});

els.saveRpcBtn.addEventListener('click', () => {
  const rpcUrl = els.advRpcUrl.value.trim();
  chrome.runtime.sendMessage(
    {
      type: 'popup_setRpc',
      network: currentNetwork,
      rpcUrl,
      rpcCookie: els.advRpcCookie.value,
    },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Failed to save RPC settings');
      if (res.state?.rpcUrl != null) els.advRpcUrl.value = res.state.rpcUrl;
      if (res.nodeStatus) updateRpcBadge(res.nodeStatus);
      if (res.nodeStatus?.networkMismatch) {
        showStatus(false, `Saved for ${res.network}, but server reports a different network`);
      } else if (rpcUrl && !res.nodeStatus?.online) {
        showStatus(
          false,
          `Saved for ${res.network}, but unreachable: ${res.nodeStatus?.error || 'Check URL, TLS, or permissions'}`,
        );
      } else {
        showStatus(true, `RPC settings saved for ${res.network}`);
      }
      refreshPopupBalance();
    },
  );
});

els.revealForm.addEventListener('submit', (e) => {
  e.preventDefault();
  chrome.runtime.sendMessage({ type: 'popup_revealMnemonic', passphrase: els.revealPass.value }, (res) => {
    if (!res?.ok) return showStatus(false, res?.error || 'Incorrect passphrase');
    els.revealPass.value = '';
    els.revealBox.textContent = res.mnemonic;
    els.revealBox.classList.remove('hidden');
    els.hidePhraseBtn.classList.remove('hidden');
    clearStatus();
  });
});

els.hidePhraseBtn.addEventListener('click', () => {
  els.revealBox.textContent = '';
  els.revealBox.classList.add('hidden');
  els.hidePhraseBtn.classList.add('hidden');
});

els.copyPkBtn.addEventListener('click', () => copyPopupText(els.advPubkey.value, '83-byte SQIsign pubkey copied!'));

els.saveVaultBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage(
    { type: 'popup_setVaultAddress', vaultAddress: els.advVaultInput.value },
    (res) => {
      if (!res?.ok) return showStatus(false, res?.error || 'Invalid vault address');
      refresh();
      showStatus(true, res.vaultAddress ? 'v2 Multisig Vault attached!' : 'Vault cleared');
    },
  );
});

els.resetInitBtn.addEventListener('click', () => {
  els.resetConfirmBox.classList.remove('hidden');
  els.resetConfirmInput.value = '';
  els.resetConfirmInput.focus();
});

els.resetCancelBtn.addEventListener('click', () => {
  els.resetConfirmBox.classList.add('hidden');
  els.resetConfirmInput.value = '';
});

els.resetConfirmBtn.addEventListener('click', () => {
  if (els.resetConfirmInput.value.trim() !== 'WIPE') {
    return showStatus(false, 'Type WIPE to confirm');
  }
  chrome.runtime.sendMessage({ type: 'popup_resetWallet' }, () => {
    openFullPage();
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.unlockedSecretKeyHex) {
    refresh();
    return;
  }
  if (area !== 'local') return;
  if (changes.network || changes.address || changes.networkConfigs || changes.rpcUrl || changes.vaultAddress || changes.connectedOrigins) {
    refresh();
  }
});

refresh();
