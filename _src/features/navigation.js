(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var X = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var norm = function (s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  };
  var ST = { tab: 'dashboard', depth: 0, ignore: 0, popping: false };
  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  function curTab() {
    var t = document.querySelector('.tab-content:not(.hidden)');
    return t ? t.id.replace('tab-', '') : 'dashboard';
  }
  window.shortcutBlocked = function (event) {
    const active = document.activeElement;
    return (
      !window.nexusReady ||
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      active?.matches('input, textarea, select') ||
      active?.isContentEditable ||
      overlays().length > 0
    );
  };
  var g = 0;
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || shortcutBlocked(e)) {
      g = 0;
      return;
    }
    var k = e.key.toLowerCase();
    if (g && Date.now() - g < 1500) {
      var map = {
        d: 'dashboard',
        e: 'incomes',
        g: 'expenses',
        c: 'piggybanks',
        h: 'history',
        t: 'accounts',
        s: 'settings'
      };
      g = 0;
      if (map[k]) {
        e.preventDefault();
        switchTab(map[k]);
      }
      return;
    }
    if (k === 'n') {
      e.preventDefault();
      quickAdd();
    } else if (k === 'g') g = Date.now();
  });
  function overlays() {
    var out = [].slice
      .call(document.querySelectorAll('.ffd-ov,#txEditModal,#ffSearchOv,[class*="inset-0"].fixed'))
      .filter(function (e) {
        if (e.id === 'sidebarOverlay' || e.id === 'toast' || e.classList.contains('hidden')) return false;
        var cs = getComputedStyle(e);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
      });
    var sb = $('sidebar');
    if (sb && innerWidth < 768 && !sb.classList.contains('-translate-x-full')) out.push(sb);
    return out;
  }
  function closeTop() {
    var o = overlays();
    if (!o.length) return;
    var e = o[o.length - 1];
    if (e.id === 'sidebar') {
      var ov = $('sidebarOverlay');
      if (ov) ov.click();
      return;
    }
    if (e.id === 'txEditModal' && typeof window.closeTxEdit === 'function') {
      window.closeTxEdit();
      return;
    }
    if (e.id === 'ffSearchOv') {
      e.remove();
      return;
    }
    var cancel = e.querySelector('.ffd-b:not(.p)');
    if (cancel) {
      cancel.click();
      return;
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    if (document.contains(e) && !e.classList.contains('hidden')) {
      if (e.classList.contains('ffd-ov')) e.remove();
      else e.classList.add('hidden');
    }
  }
  var tmr = 0;
  function syncOverlays() {
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      var n = overlays().length;
      while (n > ST.depth) {
        history.pushState({ tab: ST.tab, ov: ST.depth + 1 }, '');
        ST.depth++;
      }
      while (n < ST.depth) {
        ST.depth--;
        ST.ignore++;
        history.back();
      }
    }, 60);
  }
  function installBack() {
    if (typeof window.switchTab !== 'function' || window.__ffBack) return false;
    window.__ffBack = 1;
    ST.tab = curTab();
    try {
      history.replaceState({ tab: ST.tab }, '');
    } catch (e) {}
    var sw = window.switchTab;
    window.switchTab = function (id) {
      var r = sw.apply(this, arguments);
      if (!ST.popping && id !== ST.tab) {
        try {
          history.pushState({ tab: id }, '');
        } catch (e) {}
      }
      ST.tab = id;
      return r;
    };
    window.addEventListener('popstate', function (ev) {
      if (ST.ignore > 0) {
        ST.ignore--;
        return;
      }
      if (ST.depth > 0) {
        ST.depth--;
        closeTop();
        return;
      }
      var s = ev.state;
      if (s && s.tab && s.tab !== ST.tab && $('tab-' + s.tab)) {
        ST.popping = true;
        try {
          window.switchTab(s.tab);
        } finally {
          ST.popping = false;
        }
        ST.tab = s.tab;
      }
    });
    new MutationObserver(syncOverlays).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    return true;
  }
  function stepMonth(d) {
    var fm = $('filterMonth'),
      fy = $('filterYear');
    if (!fm || !fy) return;
    var now = new Date(),
      y = +fy.value,
      m = fm.value === 'all' ? (y === now.getFullYear() ? now.getMonth() : d > 0 ? -1 : 12) : +fm.value;
    if (fm.value !== 'all' || y !== now.getFullYear()) m += d;
    if (m < 0) {
      m = 11;
      y--;
    }
    if (m > 11) {
      m = 0;
      y++;
    }
    if (
      ![].some.call(fy.options, function (o) {
        return +o.value === y;
      })
    )
      return;
    fy.value = String(y);
    fm.value = String(m);
    if (typeof window.updateDashboard === 'function') window.updateDashboard();
  }
  function installArrows() {
    var row = $('ffFilterRow'),
      mb = $('monthBar');
    if (!row || !mb || row.querySelector('.sk-arr')) return !!(row && row.querySelector('.sk-arr'));
    var mk = function (t, d, l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sk-arr';
      b.textContent = t;
      b.setAttribute('aria-label', l);
      b.onclick = function () {
        stepMonth(d);
      };
      return b;
    };
    row.insertBefore(mk('‹', -1, 'Mês anterior'), mb);
    row.appendChild(mk('›', 1, 'Próximo mês'));
    return true;
  }
  function openSearch() {
    if ($('ffSearchOv')) {
      $('ffSearchOv').querySelector('input').focus();
      return;
    }
    var ov = document.createElement('div');
    ov.id = 'ffSearchOv';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Buscar');
    ov.innerHTML =
      '<div class="bx"><input type="search" id="ffQ" placeholder="Buscar lançamentos, cofrinhos, contas…" autocomplete="off" enterkeyhint="search"><div class="rs" id="ffRs"><div class="nf">Digite para buscar</div></div></div>';
    ov.addEventListener('mousedown', function (e) {
      if (e.target === ov) ov.remove();
    });
    document.body.appendChild(ov);
    var q = ov.querySelector('input');
    q.focus();
    q.addEventListener('input', function () {
      runSearch(q.value);
    });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') ov.remove();
      if (e.key === 'Enter') {
        var f = ov.querySelector('.it');
        if (f) f.click();
      }
    });
  }
  function runSearch(raw) {
    var q = norm(raw).trim(),
      rs = $('ffRs');
    if (!rs) return;
    if (!q) {
      rs.innerHTML = '<div class="nf">Digite para buscar</div>';
      return;
    }
    var terms = q.split(/\s+/),
      has = function (s) {
        s = norm(s);
        return terms.every(function (t) {
          return s.indexOf(t) >= 0;
        });
      };
    var tx = (appState.transactions || [])
      .filter(function (t) {
        return has(
          [
            t.desc,
            t.category,
            t.method,
            (t.tags || []).join(' '),
            t.date,
            String(t.amount).replace('.', ',')
          ].join(' ')
        );
      })
      .sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      })
      .slice(0, 30);
    var pg = (appState.piggybanks || []).filter(function (p) {
      return has(p.name + ' ' + (p.desc || ''));
    });
    var ac = (appState.accounts || []).filter(function (a) {
      return has(a.name);
    });
    var h = '';
    if (tx.length)
      h +=
        '<div class="gt">Lançamentos</div>' +
        tx
          .map(function (t) {
            var inc = t.type === 'income';
            return (
              '<button class="it" data-k="tx" data-id="' +
              X(t.id) +
              '"><div><b>' +
              X(t.desc) +
              '</b><span>' +
              X(t.category || '') +
              ' · ' +
              formatDate(t.date) +
              '</span></div><em style="color:' +
              (inc ? '#30D158' : '#FF453A') +
              '">' +
              (inc ? '+ ' : '− ') +
              formatCurr(t.amount) +
              '</em></button>'
            );
          })
          .join('');
    if (pg.length)
      h +=
        '<div class="gt">Cofrinhos</div>' +
        pg
          .map(function (p) {
            return (
              '<button class="it" data-k="pg"><div><b>' +
              X(p.name) +
              '</b><span>Cofrinho</span></div><em>' +
              formatCurr(p.amount) +
              '</em></button>'
            );
          })
          .join('');
    if (ac.length)
      h +=
        '<div class="gt">Contas</div>' +
        ac
          .map(function (a) {
            return (
              '<button class="it" data-k="ac"><div><b>' +
              X(a.name) +
              '</b><span>Conta</span></div><em>' +
              formatCurr(typeof accBalance === 'function' ? accBalance(a) : a.initial) +
              '</em></button>'
            );
          })
          .join('');
    rs.innerHTML = h || '<div class="nf">Nada encontrado para "' + X(raw) + '"</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#ffSearchOv .it');
    if (!b) return;
    var k = b.getAttribute('data-k'),
      id = b.getAttribute('data-id'),
      ov = $('ffSearchOv');
    if (ov) ov.remove();
    if (k === 'tx') {
      setTimeout(function () {
        if (typeof window.editTransaction === 'function') window.editTransaction(id);
      }, 80);
    } else if (k === 'pg') window.switchTab('piggybanks');
    else if (k === 'ac') window.switchTab('accounts');
  });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '',
      typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
    if (
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
      (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)
    ) {
      if (!window.nexusReady || e.isComposing || e.repeat || overlays().length) return;
      e.preventDefault();
      openSearch();
    }
  });
  function installSearchBtns() {
    var mh = $('mobileHeader'),
      sb = $('sidebar');
    if (mh && !mh.querySelector('.sk-sbtn')) {
      var box = mh.querySelector('.flex.items-center.gap-1');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sk-sbtn';
      b.setAttribute('aria-label', 'Buscar');
      b.innerHTML = ICON;
      b.onclick = openSearch;
      if (box) box.insertBefore(b, box.firstChild);
    }
    if (sb && !sb.querySelector('.sk-sbtn')) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'sk-sbtn hidden md:inline-flex';
      d.innerHTML = ICON + '<span>Buscar</span><kbd>Ctrl K</kbd>';
      d.onclick = openSearch;
      var br = $('brand');
      if (br) br.insertAdjacentElement('afterend', d);
    }
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'INPUT') return;
    if (t.type === 'number' && !t.getAttribute('inputmode'))
      t.setAttribute('inputmode', /\.\d/.test(t.getAttribute('step') || '') ? 'decimal' : 'numeric');
    if (!t.getAttribute('enterkeyhint')) {
      var box = t.closest('form,#txEditModal,.ffd-box');
      var f = box ? fields(box) : [];
      t.setAttribute('enterkeyhint', f.length && f[f.length - 1] === t ? 'done' : 'next');
    }
  });
  function fields(box) {
    return [].slice.call(box.querySelectorAll('input,select')).filter(function (e) {
      return (
        e.type !== 'hidden' &&
        e.type !== 'checkbox' &&
        e.type !== 'radio' &&
        !e.disabled &&
        e.offsetParent !== null
      );
    });
  }
  document.addEventListener(
    'keydown',
    function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      var t = e.target;
      if (!t || t.tagName !== 'INPUT' || /button|submit|checkbox|radio|search/.test(t.type)) return;
      var box = t.closest('form,#txEditModal,.ffd-box');
      if (!box) return;
      var f = fields(box),
        i = f.indexOf(t);
      if (i >= 0 && i < f.length - 1) {
        e.preventDefault();
        f[i + 1].focus();
        if (f[i + 1].select && /text|number/.test(f[i + 1].type))
          try {
            f[i + 1].select();
          } catch (x) {}
      }
    },
    true
  );
  (function () {
    var S = null,
      TH = 88;
    function rowBtn(tr, what) {
      return [].slice.call(tr.querySelectorAll('button[onclick]')).filter(function (b) {
        return (b.getAttribute('onclick') || '').indexOf(what) >= 0;
      })[0];
    }
    document.addEventListener(
      'touchstart',
      function (e) {
        var tr =
          e.target.closest &&
          e.target.closest('#incomeTableBody>tr,#expenseTableBody>tr,#historyTableBody>tr');
        if (!tr || e.touches.length !== 1 || e.target.closest('button,a,input,select')) {
          S = null;
          return;
        }
        S = { tr: tr, x: e.touches[0].clientX, y: e.touches[0].clientY, lock: 0, dx: 0 };
      },
      { passive: true }
    );
    document.addEventListener(
      'touchmove',
      function (e) {
        if (!S) return;
        var dx = e.touches[0].clientX - S.x,
          dy = e.touches[0].clientY - S.y;
        if (!S.lock) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            S = null;
            return;
          }
          if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) {
            S.lock = 1;
            S.tr.classList.add('sw');
          } else return;
        }
        e.preventDefault();
        S.dx = dx;
        var v = Math.max(-140, Math.min(140, dx * 0.7));
        S.tr.style.transform = 'translateX(' + v + 'px)';
        S.tr.style.backgroundColor =
          dx < -TH * 0.6 ? 'rgba(255,69,58,.16)' : dx > TH * 0.6 ? 'rgba(143,233,169,.16)' : '';
      },
      { passive: false }
    );
    function end() {
      if (!S) return;
      var s = S;
      S = null;
      if (!s.lock) return;
      var tr = s.tr;
      tr.classList.remove('sw');
      tr.style.transform = '';
      tr.style.backgroundColor = '';
      var b =
        s.dx <= -TH ? rowBtn(tr, 'deleteTransaction') : s.dx >= TH ? rowBtn(tr, 'editTransaction') : null;
      if (b) b.click();
    }
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
  })();
  function net() {
    document.body.classList.toggle('ff-off', !navigator.onLine);
  }
  function themeColor() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) return;
    var c = getComputedStyle(document.body).backgroundColor;
    if (c && c !== 'rgba(0, 0, 0, 0)') m.setAttribute('content', c);
  }
  function boot() {
    var a = installBack(),
      b = installArrows();
    installSearchBtns();
    if (!$('ffOff')) {
      var o = document.createElement('div');
      o.id = 'ffOff';
      o.textContent = 'Sem conexão. Mantenha a página aberta até a confirmação do banco.';
      document.body.appendChild(o);
    }
    net();
    themeColor();
    return a && b;
  }
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  new MutationObserver(themeColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-accent']
  });
  window.addEventListener('load', boot, { once: true });
})();
