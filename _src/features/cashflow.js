(function () {
  'use strict';
  var $ = function (i) {
      return document.getElementById(i);
    },
    N = function (v) {
      return Number(v) || 0;
    },
    E = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    $$ = function (v) {
      return typeof formatCurr === 'function' ? formatCurr(v) : 'R$ ' + v.toFixed(2);
    },
    PAL = ['#5B8DEF', '#B07CF0', '#F2A93B', '#2EC4B6', '#EF6F8B', '#7AA2B8', '#9BB84A'];
  function P() {
    var p = (appState.pro = appState.pro || {});
    p.recurring = Array.isArray(p.recurring) ? p.recurring : [];
    p.recDis = Array.isArray(p.recDis) ? p.recDis : [];
    return p;
  }
  window.ffSankey = function (s, I, C, lbl) {
    var rows = Object.keys(C)
        .map(function (k) {
          return { n: k, v: C[k] };
        })
        .sort(function (a, b) {
          return b.v - a.v;
        }),
      Ex = rows.reduce(function (x, y) {
        return x + y.v;
      }, 0),
      sv = Math.max(0, I - Ex),
      tot = Math.max(I, Ex);
    var W = s.clientWidth - 40 || 320,
      key = JSON.stringify([rows, I, W, lbl]);
    if (s.dataset.k === key) return;
    s.dataset.k = key;
    var head =
      '<h3>Para onde vai o dinheiro</h3><div class="sb">' +
      (I > 0 ? 'Receitas' : 'Gastos') +
      ' · ' +
      lbl +
      ' (' +
      $$(tot) +
      ') distribuídos por categoria</div>';
    if (!Ex) {
      s.innerHTML = head + '<div class="sb" style="margin:1rem 0">Sem gastos em ' + lbl + '.</div>';
      return;
    }
    var items = [],
      oth = 0,
      top = rows.slice(0, 5);
    rows.slice(5).forEach(function (x) {
      oth += x.v;
    });
    top.forEach(function (x, i) {
      items.push({ n: x.n, v: x.v, c: window.ffCatColor ? ffCatColor(x.n) : PAL[i % PAL.length] });
    });
    if (oth > 0) items.push({ n: 'Outros', v: oth, c: '#8793ab' });
    if (sv > 0) items.push({ n: 'Sobrou', v: sv, c: 'rgb(var(--g5))' });
    var narrow = W < 420,
      LW = narrow ? 112 : 170,
      nw = 10,
      gap = 10,
      pd = 6,
      n = items.length,
      base = Math.max(150, n * 30),
      avail = base - gap * (n - 1),
      y = pd,
      cum = pd,
      Rx = W - LW - nw;
    items.forEach(function (it) {
      var h = Math.max(6, (it.v / tot) * avail);
      it.h = h;
      it.ly = cum;
      cum += h;
      var sl = Math.max(h, 28);
      it.ry = y + (sl - h) / 2;
      it.sy = y;
      y += sl + gap - (sl > h ? 0 : 0);
    });
    var H = y - gap + pd,
      lh = cum - pd,
      svg =
        '<svg viewBox="0 0 ' +
        W +
        ' ' +
        H +
        '" height="' +
        H +
        '" role="img" aria-label="Distribuição dos gastos por categoria"><defs>' +
        items
          .map(function (it, i) {
            return (
              '<linearGradient id="fg' +
              i +
              '" x1="0" x2="1"><stop offset="0" stop-color="' +
              it.c +
              '" stop-opacity=".12"/><stop offset="1" stop-color="' +
              it.c +
              '" stop-opacity=".7"/></linearGradient>'
            );
          })
          .join('') +
        '</defs><g>';
    items.forEach(function (it, i) {
      var x0 = nw,
        x1 = Rx,
        xm = (x0 + x1) / 2,
        a = it.ly,
        b = it.ly + it.h,
        c = it.ry,
        d = it.ry + it.h;
      svg +=
        '<path class="fl" data-i="' +
        i +
        '" fill="url(#fg' +
        i +
        ')" d="M' +
        x0 +
        ' ' +
        a +
        'C' +
        xm +
        ' ' +
        a +
        ' ' +
        xm +
        ' ' +
        c +
        ' ' +
        x1 +
        ' ' +
        c +
        'L' +
        x1 +
        ' ' +
        d +
        'C' +
        xm +
        ' ' +
        d +
        ' ' +
        xm +
        ' ' +
        b +
        ' ' +
        x0 +
        ' ' +
        b +
        'Z"/>';
    });
    svg +=
      '<rect class="nd" x="0" y="' +
      pd +
      '" width="' +
      nw +
      '" height="' +
      lh +
      '" rx="4" fill="rgb(var(--c-text))" opacity=".85"/>';
    items.forEach(function (it, i) {
      svg +=
        '<rect class="nd" data-i="' +
        i +
        '" x="' +
        Rx +
        '" y="' +
        it.ry +
        '" width="' +
        nw +
        '" height="' +
        it.h +
        '" rx="3" fill="' +
        it.c +
        '"/>' +
        '<g class="lb" data-i="' +
        i +
        '"><text x="' +
        (Rx + nw + 8) +
        '" y="' +
        (it.ry + it.h / 2 - 3) +
        '" font-size="12" font-weight="650">' +
        E(it.n.length > 16 ? it.n.slice(0, 15) + '…' : it.n) +
        '</text><text x="' +
        (Rx + nw + 8) +
        '" y="' +
        (it.ry + it.h / 2 + 11) +
        '" font-size="10.5" opacity=".62">' +
        E($$(it.v)) +
        ' · ' +
        Math.round((it.v / tot) * 100) +
        '%</text></g>';
    });
    svg += '</g></svg>';
    s.innerHTML = head + svg;
    var sv_ = s.querySelector('svg');
    function hv(e) {
      var t = e.target.closest && e.target.closest('[data-i]');
      [].forEach.call(sv_.querySelectorAll('.on'), function (x) {
        x.classList.remove('on');
      });
      if (!t) {
        sv_.classList.remove('hv');
        return;
      }
      sv_.classList.add('hv');
      [].forEach.call(sv_.querySelectorAll('[data-i="' + t.dataset.i + '"]'), function (x) {
        x.classList.add('on');
      });
    }
    sv_.addEventListener('pointerover', hv);
    sv_.addEventListener('pointerdown', hv);
    sv_.addEventListener('pointerleave', function () {
      hv({ target: document });
    });
  };
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\(\d+\/\d+\)/g, '')
      .replace(/[^a-z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function detect() {
    var p = P(),
      have = {},
      G = {},
      now = new Date(),
      cur = now.getFullYear() * 12 + now.getMonth(),
      out = [];
    p.recurring.forEach(function (r) {
      have[r.type + '|' + norm(r.desc)] = 1;
    });
    p.recDis.forEach(function (k) {
      have[k] = 1;
    });
    (appState.transactions || []).forEach(function (t) {
      if (
        !t.date ||
        t.recId ||
        (t.type !== 'income' && t.type !== 'expense') ||
        /Recorrente|Parcelado/.test(t.method || '')
      )
        return;
      var nm = norm(t.desc);
      if (nm.length < 3) return;
      var k = t.type + '|' + nm,
        mk = +t.date.slice(0, 4) * 12 + (+t.date.slice(5, 7) - 1);
      (G[k] = G[k] || {})[mk] = (G[k][mk] || []).concat(t);
    });
    Object.keys(G).forEach(function (k) {
      if (have[k]) return;
      var ms = Object.keys(G[k])
          .map(Number)
          .sort(function (a, b) {
            return a - b;
          }),
        run = [ms[ms.length - 1]];
      for (var i = ms.length - 2; i >= 0; i--) {
        if (ms[i] === run[0] - 1) run.unshift(ms[i]);
        else break;
      }
      if (run.length < 3 || cur - run[run.length - 1] > 1) return;
      var txs = run.map(function (m) {
          return G[k][m][0];
        }),
        am = txs
          .map(function (t) {
            return N(t.amount);
          })
          .sort(function (a, b) {
            return a - b;
          }),
        med = am[Math.floor(am.length / 2)],
        days = txs.map(function (t) {
          return +t.date.slice(8, 10);
        }),
        ok =
          med > 0 &&
          am.every(function (a) {
            return Math.abs(a - med) / med <= 0.2;
          }) &&
          Math.max.apply(0, days) - Math.min.apply(0, days) <= 6;
      if (!ok) return;
      var L = txs[txs.length - 1];
      out.push({
        key: k,
        type: L.type,
        desc: String(L.desc).replace(/\s*\(\d+\/\d+\)/, ''),
        amount: med,
        category: L.category,
        day: days.slice().sort(function (a, b) {
          return a - b;
        })[Math.floor(days.length / 2)],
        last: L.date.slice(0, 7),
        account: L.account,
        n: run.length
      });
    });
    return out
      .sort(function (a, b) {
        return b.n - a.n || b.amount - a.amount;
      })
      .slice(0, 3);
  }
  function sug() {
    var q = document.querySelector('.vd-quick'),
      el = $('ffSug');
    if (!q || typeof appState === 'undefined') return;
    var L = detect();
    if (!L.length) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('section');
      el.id = 'ffSug';
      q.parentNode.insertBefore(el, q);
    }
    var h =
      '<h3>Contas fixas detectadas</h3><div class="sb">Encontramos lançamentos que se repetem todo mês. Cadastre para o app lançar sozinho.</div>' +
      L.map(function (x, i) {
        return (
          '<div class="sg-it"><div class="sg-m"><b>' +
          E(x.desc) +
          '</b><small>' +
          (x.type === 'income' ? 'Entrada' : 'Gasto') +
          ' · ' +
          $$(x.amount) +
          ' · por volta do dia ' +
          x.day +
          ' · ' +
          x.n +
          ' meses seguidos</small></div><button class="sg-no" data-no="' +
          i +
          '">Ignorar</button><button class="sg-ok" data-ok="' +
          i +
          '">Cadastrar</button></div>'
        );
      }).join('');
    if (el.dataset.h === h) return;
    el.dataset.h = h;
    el.innerHTML = h;
    el.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var p = P(),
        x = L[+(b.dataset.ok != null ? b.dataset.ok : b.dataset.no)];
      if (!x) return;
      if (b.dataset.ok != null) {
        var r = {
          id: uid(),
          type: x.type,
          desc: x.desc,
          amount: x.amount,
          category: x.category,
          day: x.day,
          start: x.last,
          last: x.last
        };
        if (x.account) r.account = x.account;
        p.recurring.push(r);
        showToast('Recorrência cadastrada!');
        try {
          navigator.vibrate && navigator.vibrate(12);
        } catch (_) {}
      } else p.recDis.push(x.key);
      saveData();
      el.dataset.h = '';
      sug();
      window.ffRefRender?.();
    };
  }
  function all() {
    try {
      sug();
      var f = $('ffFlow');
      if (f) f.remove();
    } catch (e) {
      console.warn(e);
    }
  }
  if (window.__registerDashboardEnhancer) window.__registerDashboardEnhancer(all);

  document.addEventListener('DOMContentLoaded', all);
  setTimeout(all, 700);
})();
