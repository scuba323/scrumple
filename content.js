(() => {
  function targetOrigin() {
    const origin = window.location.origin;
    return origin && origin !== 'null' ? origin : '*';
  }

  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('inpage.js');
  script.async = false;
  (document.head || document.documentElement).appendChild(script);
  script.onload = () => script.remove();

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.source !== 'scruple-inpage-req') {
      return;
    }
    const pageOrigin = window.location.origin;
    if (pageOrigin && pageOrigin !== 'null' && event.origin !== pageOrigin) {
      return;
    }
    const { id, method, params } = event.data;

    if (!chrome.runtime?.id) {
      window.postMessage(
        {
          source: 'scruple-ext-res',
          id,
          ok: false,
          error: 'Scrumple extension was reloaded — please refresh this page.',
        },
        targetOrigin(),
      );
      return;
    }

    try {
      chrome.runtime.sendMessage(
        { type: 'scruple_rpc', method, params },
        (response) => {
          const err = chrome.runtime.lastError;
          if (err) {
            window.postMessage(
              { source: 'scruple-ext-res', id, ok: false, error: err.message },
              targetOrigin(),
            );
            return;
          }
          window.postMessage(
            {
              source: 'scruple-ext-res',
              id,
              ok: Boolean(response?.ok),
              result: response?.result,
              error: response?.error,
            },
            targetOrigin(),
          );
        },
      );
    } catch {
      window.postMessage(
        {
          source: 'scruple-ext-res',
          id,
          ok: false,
          error: 'Scrumple extension was reloaded — please refresh this page.',
        },
        targetOrigin(),
      );
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'scruple_event') {
      window.postMessage(
        { source: 'scruple-ext-res', pushEvent: msg.event, payload: msg.payload },
        targetOrigin(),
      );
    }
  });
})();
