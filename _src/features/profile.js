// A restauração da sessão pode preceder a montagem da barra.
(function () {
  function sync() {
    const page = document.querySelector('main > .tab-content:not(.hidden)');
    if (page) window.nxSyncPeriod?.(page.id.slice(4));
  }
  window.addEventListener('load', sync, { once: true });
  window.addEventListener('nexus:loaded', sync);
})();
