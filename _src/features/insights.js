(function () {
  'use strict';
  var $ = function (i) {
      return document.getElementById(i);
    },
    N = function (v) {
      return Number(v) || 0;
    },
    pad = function (n) {
      return String(n).padStart(2, '0');
    };
  var E = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function buzz(n) {
    try {
      if (navigator.vibrate && !(appState.settings || {}).noAnim) navigator.vibrate(n);
    } catch (e) {}
  }
  function P() {
    var p = (appState.pro = appState.pro || {});
    p.recurring = Array.isArray(p.recurring) ? p.recurring : [];
    return p;
  }
  function cats() {
    var s = $('expCategory');
    return s
      ? [].map
          .call(s.options, function (o) {
            return o.value;
          })
          .filter(Boolean)
      : ['Alimentação', 'Transporte', 'Lazer', 'Compras', 'Assinaturas', 'Contas', 'Outros'];
  }
  function stats() {
    var d = new Date(),
      y = d.getFullYear(),
      m = d.getMonth(),
      day = d.getDate(),
      dim = new Date(y, m + 1, 0).getDate(),
      pre = y + '-' + pad(m + 1),
      py = m ? y : y - 1,
      pm = m ? m - 1 : 11,
      ppre = py + '-' + pad(pm + 1),
      tx = appState.transactions || [],
      sp = 0,
      inc = 0,
      psp = 0,
      cat = {};
    tx.forEach(function (t) {
      var a = N(t.amount),
        dt = t.date || '';
      if (dt.indexOf(pre) === 0) {
        if (t.type === 'expense') {
          sp += a;
          cat[t.category || 'Outros'] = (cat[t.category || 'Outros'] || 0) + a;
        } else if (t.type === 'income') inc += a;
      } else if (dt.indexOf(ppre) === 0 && t.type === 'expense' && N(dt.slice(8, 10)) <= day) psp += a;
    });
    var top = Object.keys(cat).sort(function (a, b) {
      return cat[b] - cat[a];
    })[0];
    return {
      sp: sp,
      inc: inc,
      psp: psp,
      avg: sp / day,
      proj: (sp / day) * dim,
      left: dim - day,
      top: top,
      topv: top ? cat[top] : 0,
      free: inc - sp,
      perDay: Math.max(0, inc - sp) / Math.max(1, dim - day + 1)
    };
  }
  function nextRec() {
    var d = new Date(),
      out = [],
      today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    P().recurring.forEach(function (r) {
      if (r.paused) return;
      if (r.count && (r.done || 0) >= r.count) return;
      var y = d.getFullYear(),
        m = d.getMonth(),
        dim = new Date(y, m + 1, 0).getDate(),
        dd = Math.min(N(r.day) || 1, dim),
        dt = y + '-' + pad(m + 1) + '-' + pad(dd);
      if (dt < today) {
        m++;
        var ny = y + (m > 11 ? 1 : 0);
        m %= 12;
        dt = ny + '-' + pad(m + 1) + '-' + pad(Math.min(N(r.day) || 1, new Date(ny, m + 1, 0).getDate()));
      }
      out.push({ r: r, dt: dt });
    });
    return out
      .sort(function (a, b) {
        return a.dt < b.dt ? -1 : 1;
      })
      .slice(0, 3);
  }
  function ins() {
    var q = document.querySelector('#ffD .r2') || document.querySelector('.vd-main');
    if (!q || typeof appState === 'undefined') return;
    var c = $('ffIns');
    if (!c) {
      c = document.createElement('section');
      c.id = 'ffIns';
      q.append(c);
    }
    var s = stats(),
      f =
        window.formatCurr ||
        function (v) {
          return 'R$ ' + v.toFixed(2);
        },
      df = s.psp > 0 ? ((s.sp - s.psp) / s.psp) * 100 : null;
    var cmp =
      df == null
        ? '<em>sem base do mês anterior</em>'
        : '<em>' + (df > 0 ? '+' : '') + df.toFixed(0) + '% vs mesmo ponto do mês passado</em>';
    var nx = nextRec()
      .map(function (o) {
        var dd = o.dt.split('-');
        return (
          '<div><span>' +
          E(o.r.desc) +
          ' <small>· dia ' +
          dd[2] +
          '/' +
          dd[1] +
          '</small></span><b class="acc-val">' +
          f(N(o.r.amount)) +
          '</b></div>'
        );
      })
      .join('');
    var h =
      '<h3><span>Insights do mês</span><button type="button" id="ffRecBtn">Recorrências</button></h3><div class="ffi-grid">' +
      '<div class="ffi-c"><small>Média por dia</small><b class="acc-val">' +
      f(s.avg) +
      '</b><em>' +
      s.left +
      (s.left === 1 ? ' dia restante' : ' dias restantes') + '</em></div>' +
      '<div class="ffi-c ' +
      (df != null && df > 0 ? 'up' : 'dn') +
      '"><small>Projeção de gastos</small><b class="acc-val">' +
      f(s.proj) +
      '</b>' +
      cmp +
      '</div>' +
      '<div class="ffi-c"><small>Pode gastar por dia</small><b class="acc-val">' +
      (s.inc > 0 ? f(s.perDay) : '—') +
      '</b><em>' +
      (s.inc > 0 ? 'entradas − gastos do mês' : 'sem entradas no mês') +
      '</em></div>' +
      '<div class="ffi-c"><small>Maior categoria</small><b>' +
      (s.top ? E(s.top) : '—') +
      '</b><em class="acc-val">' +
      (s.top ? f(s.topv) : '') +
      '</em></div></div>' +
      (nx ? '<div class="ffi-nx"><small>Próximas recorrências</small>' + nx + '</div>' : '');
    if (c.dataset.h !== h) {
      c.dataset.h = h;
      c.innerHTML = h;
      $('ffRecBtn').onclick = recUI;
    }
  }
  function recUI() {
    var o = $('ffRecOv');
    if (o) o.remove();
    o = document.createElement('div');
    o.id = 'ffRecOv';
    function draw() {
      var L = P().recurring,
        f = window.formatCurr;
      o.innerHTML =
        '<div class="sh"><h2><span>Recorrências e parcelas</span><button class="ib" id="ffrX" aria-label="Fechar">✕</button></h2>' +
        (L.length
          ? L.map(function (r, i) {
              return (
                '<div class="it' +
                (r.paused ? ' p' : '') +
                '"><div class="m"><b>' +
                E(r.desc) +
                '</b><small>' +
                (r.type === 'income' ? 'Entrada' : 'Gasto') +
                ' · dia ' +
                (r.day || 1) +
                (r.count ? ' · ' + (r.done || 0) + '/' + r.count + ' parcelas' : ' · mensal') +
                ' · ' +
                E(r.category || '') +
                '</small></div><b class="acc-val">' +
                f(N(r.amount)) +
                '</b><button class="ib" data-p="' +
                i +
                '" aria-label="Pausar">' +
                (r.paused ? '▶' : '⏸') +
                '</button><button class="ib" data-d="' +
                i +
                '" aria-label="Excluir">🗑</button></div>'
              );
            }).join('')
          : '<p style="opacity:.6;font-size:.85rem">Nenhuma recorrência ainda. Cadastre aluguel, assinaturas, salário ou parcelas e o app lança sozinho todo mês.</p>') +
        '<div class="f"><select id="ffrT"><option value="expense">Gasto</option><option value="income">Entrada</option></select><input id="ffrD" placeholder="Descrição"><input id="ffrV" inputmode="decimal" placeholder="Valor"><input id="ffrDay" type="number" min="1" max="31" placeholder="Dia do mês" value="' +
        new Date().getDate() +
        '"><select id="ffrC" class="w">' +
        cats()
          .map(function (c) {
            return '<option>' + E(c) + '</option>';
          })
          .join('') +
        '</select><input id="ffrN" class="w" type="number" min="2" placeholder="Nº de parcelas (vazio = todo mês)"><button class="go" id="ffrS">Adicionar</button></div></div>';
      o.querySelector('#ffrX').onclick = function () {
        o.remove();
      };
      [].forEach.call(o.querySelectorAll('[data-p]'), function (b) {
        b.onclick = function () {
          var r = L[+b.dataset.p];
          r.paused = !r.paused;
          saveData();
          draw();
          ins();
        };
      });
      [].forEach.call(o.querySelectorAll('[data-d]'), function (b) {
        b.onclick = async function () {
          var r = L[+b.dataset.d];
          if (
            window.ffAsk &&
            !(await ffAsk('Excluir "' + r.desc + '"? Os lançamentos já criados continuam no histórico.'))
          )
            return;
          L.splice(+b.dataset.d, 1);
          saveData();
          draw();
          ins();
        };
      });
      o.querySelector('#ffrS').onclick = function () {
        var desc = $('ffrD').value.trim(),
          v = parseFloat(String($('ffrV').value).replace(/\./g, '').replace(',', '.')),
          n = parseInt($('ffrN').value) || 0,
          d = new Date();
        if (!desc || !(v > 0)) return showToast('Informe descrição e valor.', 'error');
        var type = $('ffrT').value;
        L.push({
          id: uid(),
          type: type,
          desc: desc,
          amount: type === 'expense' && n ? Math.round((v / n) * 100) / 100 : v,
          category: $('ffrC').value,
          day: Math.min(31, Math.max(1, parseInt($('ffrDay').value) || 1)),
          start: d.getFullYear() + '-' + pad(d.getMonth() + 1),
          count: n || undefined
        });
        saveData();
        document.dispatchEvent(new Event('visibilitychange'));
        buzz(15);
        showToast('Recorrência salva!');
        draw();
        ins();
      };
    }
    o.onclick = function (e) {
      if (e.target === o) o.remove();
    };
    document.body.appendChild(o);
    draw();
  }
  window.ffRecorrencias = recUI;
  function smart(m) {
    var d = $('qDesc'),
      a = $('qAmt');
    if (!d || !a || d.dataset.sm) return;
    d.dataset.sm = 1;
    var seen = {},
      list = [];
    (appState.transactions || [])
      .slice()
      .reverse()
      .forEach(function (t) {
        var k = (t.desc || '').toLowerCase();
        if (k && !seen[k]) {
          seen[k] = t;
          list.push(t);
        }
      });
    var dl = document.createElement('datalist');
    dl.id = 'ffDL';
    dl.innerHTML = list
      .slice(0, 60)
      .map(function (t) {
        return '<option value="' + E(t.desc) + '">';
      })
      .join('');
    m.appendChild(dl);
    d.setAttribute('list', 'ffDL');
    d.setAttribute('autocomplete', 'off');
    d.addEventListener('change', function () {
      var t = seen[d.value.trim().toLowerCase()];
      if (!t) return;
      if (!a.value) a.value = t.amount;
      var T = $('qType');
      if (T && t.type) {
        T.value = t.type;
        T.dispatchEvent(new Event('change'));
      }
      var C = $('qCat');
      if (C && t.category) C.value = t.category;
      var M = $('qMeth');
      if (M && t.method) M.value = t.method;
      buzz(8);
      a.focus();
      a.select();
    });
    a.type = 'text';
    a.setAttribute('inputmode', 'decimal');
    a.placeholder = '0,00  (aceita 12+8,5)';
    function calc() {
      const amount = quickAmount(a.value);
      if (Number.isFinite(amount)) a.value = amount.toFixed(2).replace('.', ',');
    }
    a.addEventListener('blur', calc);
    a.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') calc();
    });
    var s = $('qSave');
    if (s) s.addEventListener('click', calc, true);
  }
  new MutationObserver(function () {
    var m = $('txEditModal');
    if (m) smart(m);
  }).observe(document.body, { childList: true });
  var lp = null,
    sx = 0,
    sy = 0;
  function rowId(el) {
    var q = el;
    for (var i = 0; i < 6 && q; i++, q = q.parentElement) {
      var x = q.querySelector && q.querySelector('button[onclick*="deleteTransaction("]');
      if (x) {
        var mm = /deleteTransaction\(['"]([^'"]+)/.exec(x.getAttribute('onclick'));
        if (mm) return { id: mm[1], el: q };
      }
    }
    return null;
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button,a,input,select')) return;
    var r = rowId(e.target);
    if (!r) return;
    sx = e.clientX;
    sy = e.clientY;
    lp = setTimeout(function () {
      var t = (appState.transactions || []).find(function (x) {
        return x.id === r.id;
      });
      if (!t) return;
      var c = Object.assign({}, t, { id: uid(), date: localToday() });
      delete c.recId;
      appState.transactions.push(c);
      saveData();
      refreshAll();
      buzz([12, 40, 12]);
      showToast('Duplicado para hoje!');
    }, 650);
  });
  ['pointerup', 'pointercancel', 'scroll'].forEach(function (ev) {
    document.addEventListener(
      ev,
      function () {
        clearTimeout(lp);
      },
      true
    );
  });
  document.addEventListener(
    'pointermove',
    function (e) {
      if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) clearTimeout(lp);
    },
    true
  );
  document.addEventListener(
    'click',
    function (e) {
      if (e.target.closest('#bottomNav button,.nav-btn,.sb-item,.mb-pill,.vd-quick button')) buzz(6);
    },
    true
  );
  var ost = window.showToast;
  if (typeof ost === 'function')
    window.showToast = function (m, t) {
      buzz(t === 'error' ? [20, 50, 20] : 10);
      return ost.apply(this, arguments);
    };
  if (window.__registerDashboardEnhancer) window.__registerDashboardEnhancer(ins);
  document.addEventListener('DOMContentLoaded', ins);
  setTimeout(ins, 600);
})();
