(() => {
  const TARGET_ORIGIN =
    window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';

  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('inpage.js');
  script.async = false;
  (document.head || document.documentElement).appendChild(script);
  script.onload = () => script.remove();

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.source !== 'scruple-inpage-req') {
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
        TARGET_ORIGIN,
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
              TARGET_ORIGIN,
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
            TARGET_ORIGIN,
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
        TARGET_ORIGIN,
      );
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'scruple_event') {
      window.postMessage(
        { source: 'scruple-ext-res', pushEvent: msg.event, payload: msg.payload },
        TARGET_ORIGIN,
      );
    }
  });
})();
