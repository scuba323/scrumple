(() => {
  if (window.scruple) return;

  const pending = new Map();
  const listeners = new Map();

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    for (const cb of set) {
      try {
        cb(payload);
      } catch {
        // ignore listener errors
      }
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.source !== 'scruple-ext-res') {
      return;
    }
    const { id, ok, result, error, pushEvent, payload } = event.data;
    if (pushEvent) {
      emit(pushEvent, payload);
      return;
    }
    const entry = pending.get(id);
    if (!entry) return;
    pending.delete(id);
    if (ok) entry.resolve(result);
    else entry.reject(new Error(error || 'Scruple provider error'));
  });

  function targetOrigin() {
    const origin = window.location.origin;
    return origin && origin !== 'null' ? origin : '*';
  }

  function request({ method, params = {} }) {
    const postOrigin = targetOrigin();
    return new Promise((resolve, reject) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      pending.set(id, { resolve, reject });
      window.postMessage(
        { source: 'scruple-inpage-req', id, method, params },
        postOrigin,
      );
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error('Scruple wallet request timed out'));
        }
      }, 120_000);
    });
  }

  window.scruple = {
    isScruple: true,
    version: '0.1.0',
    request,
    connect: () => request({ method: 'scruple_connect' }),
    getAddress: () => request({ method: 'scruple_getAddress' }),
    getPublicKey: () => request({ method: 'scruple_getPublicKey' }),
    getNetwork: () => request({ method: 'scruple_getNetwork' }),
    getNodeInfo: () => request({ method: 'scruple_getNodeInfo' }),
    signMessage: (message) => request({ method: 'scruple_signMessage', params: { message } }),
    on(event, cb) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(cb);
    },
    off(event, cb) {
      listeners.get(event)?.delete(cb);
    },
  };

  window.dispatchEvent(new CustomEvent('scruple#initialized'));
})();
