(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var N = function (v) {
    v = Number(v);
    return isFinite(v) ? v : 0;
  };
  var X = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var pad = function (n) {
    return String(n).padStart(2, '0');
  };
  var MN = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];
  var VIEWS = [
    ['cof', 'Cofrinhos'],
    ['mov', 'Movimentações'],
    ['evo', 'Evolução']
  ];
  var now = new Date(),
    ST = { view: 'cof', y: now.getFullYear(), m: now.getMonth(), ey: now.getFullYear() };
  try {
    var sv = volatileUI.getItem('ff_pig2_view');
    if (sv && /^(cof|mov|evo)$/.test(sv)) ST.view = sv;
  } catch (e) {}
  var P = function () {
    return appState.piggybanks || [];
  };
  var L = function () {
    return appState.piggyLogs || [];
  };
  var isIn = function (l) {
    return l.type === 'deposit' || l.type === 'transfer_in';
  };
  var isOut = function (l) {
    return l.type === 'withdraw' || l.type === 'transfer_out';
  };
  var money = function (v) {
    return '<span class="acc-val">' + formatCurr(v) + '</span>';
  };
  window.ffPg = function (k, v) {
    if (k === 'view') {
      ST.view = v;
      try {
        volatileUI.setItem('ff_pig2_view', v);
      } catch (e) {}
    } else if (k === 'mm') {
      ST.m += v;
      if (ST.m < 0) {
        ST.m = 11;
        ST.y--;
      }
      if (ST.m > 11) {
        ST.m = 0;
        ST.y++;
      }
    } else if (k === 'ey') ST.ey += v;
    render();
  };
  function monthsLeft(dl) {
    var t = new Date(),
      d = new Date(dl + 'T00:00:00');
    if (isNaN(d)) return 0;
    var m = (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth();
    return Math.max(1, m);
  }
  function card(p) {
    var amt = N(p.amount),
      tg = N(p.target),
      has = tg > 0,
      pct = has ? Math.min(100, (amt / tg) * 100) : 0,
      falta = Math.max(0, tg - amt),
      done = has && amt >= tg;
    var lines = '';
    if (has) {
      lines +=
        '<div class="nb-bar" style="margin:0"><i style="width:' +
        pct.toFixed(1) +
        '%' +
        (done ? ';background:#30D158' : '') +
        '"></i></div>';
      lines +=
        '<div class="pg-row"><span>' +
        (done ? '<span class="pg-ok">Meta atingida ✓</span>' : 'Meta <b>' + formatCurr(tg) + '</b>') +
        '</span><span>' +
        Math.round(pct) +
        '%</span></div>';
      if (!done) lines += '<div class="pg-row"><span>Faltam</span><b>' + formatCurr(falta) + '</b></div>';
    } else lines += '<div class="pg-row"><span>Sem meta definida</span></div>';
    if (p.deadline) {
      var ml = monthsLeft(p.deadline),
        late = !done && p.deadline < localToday();
      lines +=
        '<div class="pg-row"><span>Prazo ' +
        formatDate(p.deadline) +
        '</span>' +
        (done
          ? ''
          : late
            ? '<span class="pg-late">vencido</span>'
            : ml > 0 && has
              ? '<span>≈ <b>' + formatCurr(falta / ml) + '</b>/mês</span>'
              : '') +
        '</div>';
    }
    return (
      '<div class="pg-card">' +
      (p.coverImage
        ? '<div class="pg-cov" style="background-image:url(&quot;' + X(p.coverImage) + '&quot;)"></div>'
        : '') +
      '<div class="pg-top"><div class="pg-ic"><i class="fa-solid ' +
      X(p.icon || 'fa-piggy-bank') +
      '"></i></div><div><div class="pg-nm">' +
      X(p.name) +
      '</div>' +
      (p.desc ? '<div class="pg-ds">' + X(p.desc) + '</div>' : '') +
      '</div></div>' +
      '<div class="pg-val">' +
      money(amt) +
      '</div>' +
      lines +
      '<div class="pg-act"><button class="nb-b p" onclick="openPiggyTxModal(\'' +
      X(p.id) +
      '\')">Movimentar</button>' +
      '<button class="nb-b pg-i" title="Histórico" aria-label="Histórico" onclick="openPiggyHistModal(\'' +
      X(p.id) +
      '\')"><i class="fa-solid fa-clock-rotate-left"></i></button>' +
      '<button class="nb-b pg-i" title="Editar" aria-label="Editar" onclick="editPiggy(\'' +
      X(p.id) +
      '\')"><i class="fa-solid fa-pen"></i></button>' +
      '<button class="nb-b pg-i" title="Excluir" aria-label="Excluir" onclick="deletePiggy(\'' +
      X(p.id) +
      '\')"><i class="fa-solid fa-trash"></i></button></div></div>'
    );
  }
  function hero() {
    var ps = P(),
      tot = ps.reduce(function (s, p) {
        return s + N(p.amount);
      }, 0);
    var withT = ps.filter(function (p) {
        return N(p.target) > 0;
      }),
      tt = withT.reduce(function (s, p) {
        return s + N(p.target);
      }, 0),
      tc = withT.reduce(function (s, p) {
        return s + Math.min(N(p.amount), N(p.target));
      }, 0);
    var pct = tt > 0 ? (tc / tt) * 100 : 0;
    return (
      '<div class="pg-hero"><div class="pg-hero-top"><div><small>Total guardado</small><div class="v acc-val">' +
      formatCurr(tot) +
      '</div><div class="s">' +
      ps.length +
      (ps.length === 1 ? ' cofrinho' : ' cofrinhos') +
      (tt > 0
        ? ' · ' + pct.toFixed(0) + '% das metas (' + formatCurr(tc) + ' de ' + formatCurr(tt) + ')'
        : '') +
      '</div></div>' +
      '<button type="button" class="pg-new" onclick="openPiggyModal()"><i class="fa-solid fa-plus"></i>Novo cofrinho</button></div>' +
      (tt > 0 ? '<div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' : '') +
      '</div>'
    );
  }
  function vCof() {
    if (!P().length)
      return '<div class="ac-panel pg-empty"><div style="font-size:2rem;margin-bottom:.4rem"><i class="fa-solid fa-piggy-bank"></i></div>Nenhum cofrinho criado ainda.<br>Crie um para guardar dinheiro e acompanhar uma meta.</div>';
    return '<div class="pg-grid">' + P().map(card).join('') + '</div>';
  }
  function vMov() {
    var pre = ST.y + '-' + pad(ST.m + 1);
    var logs = L()
      .filter(function (l) {
        return (l.date || '').indexOf(pre) === 0;
      })
      .sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      });
    var din = logs.filter(isIn).reduce(function (s, l) {
        return s + N(l.amount);
      }, 0),
      dout = logs.filter(isOut).reduce(function (s, l) {
        return s + N(l.amount);
      }, 0);
    var rows = logs
      .map(function (l) {
        var p = P().filter(function (x) {
            return x.id === l.piggyId;
          })[0],
          plus = isIn(l);
        return (
          '<div class="pg-li"><div class="pg-ic" style="width:2rem;height:2rem;font-size:.8rem;' +
          (plus ? '' : 'background:rgba(255,69,58,.14);color:#FF453A') +
          '"><i class="fa-solid ' +
          (plus ? 'fa-arrow-down' : 'fa-arrow-up') +
          '"></i></div><div class="d"><b>' +
          X(p ? p.name : 'Cofrinho removido') +
          '</b><span>' +
          X(l.desc || l.type) +
          ' · ' +
          formatDate(l.date) +
          '</span></div><div class="m" style="color:' +
          (plus ? '#30D158' : '#FF453A') +
          '">' +
          (plus ? '+ ' : '− ') +
          money(N(l.amount)) +
          '</div></div>'
        );
      })
      .join('');
    return (
      '<div class="ac-panel"><div class="pg-nav" style="margin-bottom:.9rem"><button class="nb-b" aria-label="Mês anterior" onclick="ffPg(\'mm\',-1)"><i class="fa-solid fa-chevron-left"></i></button><span style="min-width:9.5rem;text-align:center">' +
      MN[ST.m] +
      ' ' +
      ST.y +
      '</span><button class="nb-b" aria-label="Próximo mês" onclick="ffPg(\'mm\',1)"><i class="fa-solid fa-chevron-right"></i></button></div>' +
      '<div class="ac-tiles" style="margin-bottom:.6rem"><div class="ac-tile"><div class="ac-lbl"><span>Guardado</span></div><div class="ac-big" style="color:#30D158">' +
      money(din) +
      '</div></div><div class="ac-tile"><div class="ac-lbl"><span>Retirado</span></div><div class="ac-big" style="color:#FF453A">' +
      money(dout) +
      '</div></div><div class="ac-tile"><div class="ac-lbl"><span>Saldo do mês</span></div><div class="ac-big">' +
      money(din - dout) +
      '</div></div></div>' +
      (rows
        ? '<div class="pg-lst">' + rows + '</div>'
        : '<div class="pg-empty">Nenhuma movimentação neste mês.</div>') +
      '</div>'
    );
  }
  function balAt(y, m) {
    var cut = y + '-' + pad(m + 1) + '-' + pad(new Date(y, m + 1, 0).getDate());
    return L().reduce(function (s, l) {
      if (!l.date || l.date > cut) return s;
      return isIn(l) ? s + N(l.amount) : isOut(l) ? s - N(l.amount) : s;
    }, 0);
  }
  function vEvo() {
    var y = ST.ey,
      cm = now.getFullYear() === y ? now.getMonth() : y < now.getFullYear() ? 11 : -1,
      rows = '';
    var first = 12;
    L()
      .concat(appState.transactions || [])
      .forEach(function (x) {
        var d = x.date || '';
        if (d.slice(0, 4) === String(y)) first = Math.min(first, +d.slice(5, 7) - 1);
        else if (d.slice(0, 4) < String(y) && d) first = 0;
      });
    if (first > 11) first = 0;
    for (var m = first; m <= 11; m++) {
      var pre = y + '-' + pad(m + 1),
        lg = L().filter(function (l) {
          return (l.date || '').indexOf(pre) === 0;
        });
      var din = lg.filter(isIn).reduce(function (s, l) {
          return s + N(l.amount);
        }, 0),
        dout = lg.filter(isOut).reduce(function (s, l) {
          return s + N(l.amount);
        }, 0);
      var tx = (appState.transactions || []).filter(function (t) {
        return t.date && t.date.indexOf(pre) === 0;
      });
      var res = tx.reduce(function (s, t) {
        return s + (t.type === 'income' ? N(t.amount) : t.type === 'expense' ? -N(t.amount) : 0);
      }, 0);
      var fut = m > cm,
        net = din - dout;
      rows +=
        '<tr style="' +
        (fut ? 'opacity:.4' : '') +
        '"><td>' +
        MN[m].slice(0, 3) +
        '</td><td class="r" style="color:' +
        (net >= 0 ? '#30D158' : '#FF453A') +
        '">' +
        (fut && !lg.length ? '—' : (net >= 0 ? '+ ' : '− ') + money(Math.abs(net))) +
        '</td><td class="r">' +
        (fut ? '—' : money(balAt(y, m))) +
        '</td><td class="r" style="color:' +
        (res >= 0 ? '#30D158' : '#FF453A') +
        '">' +
        (fut && !tx.length ? '—' : money(res)) +
        '</td></tr>';
    }
    return (
      '<div class="ac-panel"><div class="pg-nav" style="margin-bottom:.8rem"><button class="nb-b" aria-label="Ano anterior" onclick="ffPg(\'ey\',-1)"><i class="fa-solid fa-chevron-left"></i></button><span style="min-width:5rem;text-align:center">' +
      y +
      '</span><button class="nb-b" aria-label="Próximo ano" onclick="ffPg(\'ey\',1)"><i class="fa-solid fa-chevron-right"></i></button></div>' +
      '<div class="ac-tblwrap"><table class="ac-tbl pg-ev"><thead><tr><th>Mês</th><th class="r">Guardado no mês</th><th class="r">Total nos cofrinhos</th><th class="r">Resultado (entradas − gastos)</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div></div>'
    );
  }
  function render() {
    var el = $('nb-pig2');
    if (!el) return;
    var tabs =
      '<div class="nb-tabs">' +
      VIEWS.map(function (v) {
        return (
          '<button type="button" class="' +
          (v[0] === ST.view ? 'on' : '') +
          "\" onclick=\"ffPg('view','" +
          v[0] +
          '\')">' +
          v[1] +
          '</button>'
        );
      }).join('') +
      '</div>';
    el.innerHTML = hero() + tabs + (ST.view === 'mov' ? vMov() : ST.view === 'evo' ? vEvo() : vCof());
  }
  function install() {
    var sec = $('tab-piggybanks');
    if (!sec || typeof window.switchTab !== 'function' || typeof window.renderPiggybanks !== 'function')
      return false;
    if ($('nb-pig2')) return true;
    sec.insertAdjacentHTML('beforeend', '<div id="nb-pig2"></div>');
    var sw = window.switchTab;
    window.switchTab = function (id) {
      var r = sw.apply(this, arguments);
      if (id === 'piggybanks') {
        var mb = $('monthBar');
        if (mb) mb.style.display = 'none';
        hideYear(true);
        var s = $('pageSubtitle');
        if (s) s.textContent = 'Guarde dinheiro, acompanhe metas e prazos';
        render();
      }
      return r;
    };
    var rp = window.renderPiggybanks;
    window.renderPiggybanks = function () {
      var r = rp.apply(this, arguments);
      render();
      return r;
    };
    if (window.__registerDashboardEnhancer)
      window.__registerDashboardEnhancer(function () {
        var t = $('tab-piggybanks');
        if (t && !t.classList.contains('hidden')) render();
      });
    render();
    return true;
  }
  window.addEventListener('load', install, { once: true });
})();
