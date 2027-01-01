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
      };
    }
    o.onclick = function (e) {
      if (e.target === o) o.remove();
    };
    document.body.appendChild(o);
    draw();
  }
  window.openRecurringPanel = recUI;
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
      updateDashboard();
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
      if (e.target.closest('#bottomNav button,.nav-btn,.sb-item,.mb-pill')) buzz(6);
    },
    true
  );
  var ost = window.showToast;
  if (typeof ost === 'function')
    window.showToast = function (m, t) {
      buzz(t === 'error' ? [20, 50, 20] : 10);
      return ost.apply(this, arguments);
    };
})();
