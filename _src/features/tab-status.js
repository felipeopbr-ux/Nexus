(function () {
  'use strict';
  var $ = function (id) {
    return document.getElementById(id);
  };
  var GROUPS = [
    ['Visão geral', ['dashboard', 'incomes', 'expenses', 'history']],
    ['Planejamento', ['piggybanks', 'accounts']],
    ['Patrimônio', ['fxnw', 'fxcr']],
    ['Sistema', ['settings']]
  ];
  var KEYS = [
    'dashboard',
    'incomes',
    'expenses',
    'history',
    'piggybanks',
    'accounts',
    'analysis',
    'settings'
  ];
  function build() {
    var nav = document.querySelector('#sidebar nav');
    if (!nav) return;
    GROUPS.forEach(function (g, gi) {
      var box = $('ng-' + gi);
      if (!box) {
        box = document.createElement('div');
        box.id = 'ng-' + gi;
        box.className = 'nav-group';
        box.innerHTML = '<div class="nav-group-title">' + g[0] + '</div>';
        nav.appendChild(box);
      }
      g[1].forEach(function (id) {
        var b = $('nav-' + id);
        if (b) {
          if (KEYS.indexOf(id) >= 0) b.title = 'Atalho: ' + (KEYS.indexOf(id) + 1);
          box.appendChild(b);
        }
      });
    });
  }
  function ago(t) {
    var m = Math.floor((Date.now() - t) / 6e4);
    if (m < 1) return 'agora mesmo';
    if (m < 60) return 'há ' + m + ' min';
    var h = Math.floor(m / 60);
    if (h < 24) return 'há ' + h + ' h';
    return 'há ' + Math.floor(h / 24) + ' d';
  }
  function syncSub() {
    var b = $('nvBtn'),
      sub = $('nvSub');
    if (!b || !sub) return;
    var txt = '';
    try {
      var i = window.__nvInfo && window.__nvInfo();
      var t = i && i.at ? (typeof i.at === 'number' ? i.at : Date.parse(i.at)) : 0;
      if (i && i.logged && t && b.getAttribute('data-nv') !== 'busy') txt = 'Última: ' + ago(t);
    } catch (e) {}
    if (sub.textContent !== txt) sub.textContent = txt;
  }
  function eye() {
    var b = $('hideValsBtn');
    if (!b) return;
    var on = document.body.classList.contains('hide-vals');
    b.querySelector('i').className = 'fa-solid ' + (on ? 'fa-eye' : 'fa-eye-slash');
    b.querySelector('span').textContent = on ? 'Mostrar valores' : 'Ocultar valores';
  }
  function mark(id) {
    var on = false;
    document.querySelectorAll('#bottomNav .bn-btn[data-tab]').forEach(function (b) {
      var is = b.getAttribute('data-tab') === id;
      b.classList.toggle('on', is);
      if (is) on = true;
    });
    var m = $('bnMore');
    if (m) m.classList.toggle('on', !on && !!id);
  }
  window.addEventListener('load', function () {
    var run = function () {
      build();
      syncSub();
      eye();
    };
    setTimeout(run, 0);
    setTimeout(run, 1200);
    setInterval(function () {
      if (!document.hidden) syncSub();
    }, 30000);
    var nv = $('nvBtn');
    if (nv) {
      new MutationObserver(syncSub).observe(nv, { attributes: true, attributeFilter: ['data-nv'] });
      var l = $('nvLabel');
      if (l)
        new MutationObserver(syncSub).observe(l, { childList: true, characterData: true, subtree: true });
    }
    new MutationObserver(eye).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var sw = window.switchTab;
    if (typeof sw === 'function') {
      window.switchTab = function (id) {
        var r = sw.apply(this, arguments);
        mark(id);
        return r;
      };
    } else {
      console.error(
        '[Navegação] switchTab não está disponível; atualização da barra inferior foi desativada.'
      );
    }
    mark('dashboard');
    var sidebar = $('sidebar');
    if (sidebar)
      sidebar.addEventListener('click', function (e) {
        var b = e.target.closest('.nav-btn, .sb-item');
        if (!b || window.innerWidth >= 768) return;
        $('sidebar').classList.add('-translate-x-full');
        $('sidebarOverlay').classList.add('hidden');
        var menuButton = $('mobileMenuBtn');
        if (menuButton) {
          menuButton.setAttribute('aria-expanded', 'false');
          menuButton.setAttribute('aria-label', 'Abrir menu');
        }
      });
    document.addEventListener('keydown', function (e) {
      var a = document.activeElement;
      if (
        (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) ||
        (a && a.isContentEditable) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      if (document.querySelector('#pinLock, #nvOv, #txEditModal, [role=dialog]')) return;
      var i = '12345678'.indexOf(e.key);
      if (e.key.length !== 1 || i < 0) return;
      e.preventDefault();
      try {
        switchTab(KEYS[i]);
      } catch (x) {}
    });
  });
})();
