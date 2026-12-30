(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  function budget() {
    var o = document.querySelector('.sk-bud');
    if (o) o.remove();
  }
  function layoutFilters() {
    if ($('ffFilterRow')) return;
    var y = $('filterYear'),
      mb = $('monthBar');
    if (!y || !mb) return;
    var w = y.parentElement;
    if (!w || !mb.parentElement) return;
    var row = document.createElement('div');
    row.id = 'ffFilterRow';
    mb.parentElement.insertBefore(row, mb);
    row.appendChild(w);
    row.appendChild(mb);
  }
  function appbar() {
    var pt = $('pageTitle'),
      ps = $('pageSubtitle'),
      mh = $('mobileHeader');
    if (!pt || !mh) return;
    if (!pt.closest('main > div') || pt.closest('main > div').classList.contains('sk-pghead')) {
      /* ok */
    }
    var row = pt.closest('main > div');
    if (row) row.classList.add('sk-pghead');
    var h = mh.querySelector('h1'),
      p = mh.querySelector('p');
    if (!h || !p) return;
    var apply = function () {
      if (h.textContent !== pt.textContent) h.textContent = pt.textContent;
      if (ps && p.textContent !== ps.textContent) p.textContent = ps.textContent;
    };
    apply();
    if (!window.__skBar) {
      window.__skBar = 1;
      var mo = new MutationObserver(apply);
      mo.observe(pt, { childList: true, characterData: true, subtree: true });
      if (ps) mo.observe(ps, { childList: true, characterData: true, subtree: true });
    }
  }
  function go() {
    try {
      budget();
    } catch (e) {}
    try {
      layoutFilters();
    } catch (e) {}
    try {
      appbar();
    } catch (e) {}
  }
  window.addEventListener('load', function () {
    go();
    window.__registerDashboardEnhancer?.(go);
  });
})();
