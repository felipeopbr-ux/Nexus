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
    if (typeof mb.showPopover === 'function') {
      const button = document.createElement('button');
      button.id = 'nxPeriod';
      button.type = 'button';
      button.setAttribute('popovertarget', 'monthBar');
      button.innerHTML =
        '<i aria-hidden="true" class="fa-regular fa-calendar"></i><span></span><i aria-hidden="true" class="fa-solid fa-chevron-down"></i>';
      w.prepend(button);
      const place = () => {
        const rect = button.getBoundingClientRect();
        const width = Math.min(296, innerWidth - 24);
        mb.style.left = Math.max(12, Math.min(innerWidth - width - 12, rect.left)) + 'px';
        mb.style.top = Math.max(8, Math.min(innerHeight - 246, rect.bottom + 7)) + 'px';
      };
      button.addEventListener('click', place);
      mb.addEventListener('click', (event) => {
        if (event.target.closest('[data-m]')) mb.hidePopover();
      });
      const close = () => {
        if (mb.matches(':popover-open')) mb.hidePopover();
      };
      window.addEventListener('resize', close);
      row.closest('main').addEventListener('scroll', close, { passive: true });
    }
    row.appendChild(mb);
    window.nxSyncPeriod?.(document.querySelector('main > .tab-content:not(.hidden)')?.id.slice(4));
  }
  function appbar() {
    var pt = $('pageTitle'),
      ps = $('pageSubtitle'),
      mh = $('mobileHeader');
    if (!pt || !mh) return;
    var row = pt.closest('.cf-page-head');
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
