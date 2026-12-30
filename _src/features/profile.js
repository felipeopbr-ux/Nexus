(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  function sync() {
    var vis = function (i) {
        return $(i) && !$(i).classList.contains('hidden');
      },
      on = vis('tab-settings') || vis('tab-analysis');
    if (vis('tab-settings')) window.nxProfile?.();
    if (window.hideYear)
      try {
        window.hideYear(!!on);
      } catch (e) {}
    var mb = $('ffFilterRow');
    if (mb) mb.style.display = on ? 'none' : '';
  }
  function watchSections() {
    const observer = new MutationObserver(sync);
    for (const id of ['tab-analysis', 'tab-settings']) {
      const tab = $(id);
      if (tab) observer.observe(tab, { attributes: true, attributeFilter: ['class'] });
    }
    sync();
  }
  window.addEventListener('load', watchSections, { once: true });
  window.addEventListener('nexus:loaded', sync);
  afterEdit(sync, 120);
})();
