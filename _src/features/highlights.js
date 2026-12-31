(function () {
  'use strict';
  var N = function (v) {
      return Number(v) || 0;
    },
    E = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    },
    $$ = function (v) {
      return typeof formatCurr === 'function' ? formatCurr(v) : 'R$ ' + v.toFixed(2);
    };
  function pig() {
    var g = document.querySelector('#nb-pig2');
    if (!g || typeof appState === 'undefined') return;
    [].forEach.call(g.querySelectorAll('.pg-card'), function (c) {
      if (c.dataset.cp) return;
      c.dataset.cp = 1;
      var i = c.querySelector('.nb-bar i'),
        p = i ? parseFloat(i.style.width) || 0 : 0,
        tp = c.querySelector('.pg-top');
      c.style.setProperty('--p', Math.min(100, p));
      var t =
        p >= 100
          ? ['Concluído', 'ok']
          : p >= 75
            ? ['Quase lá', '']
            : p < 25
              ? ['Começando', '']
              : ['Em andamento', ''];
      if (p >= 100) c.classList.add('done');
      if (tp && i) {
        var s = document.createElement('span');
        s.className = 'pg-chip ' + t[1];
        s.textContent = t[0];
        tp.appendChild(s);
      }
    });
    var h = g.querySelector('.pg-hero');
    if (h && !h.querySelector('.pg-ch')) {
      var L = (appState.piggybanks || []).filter(function (x) {
        return N(x.target) > 0 || N(x.amount) > 0;
      });
      if (L.length) {
        var big = L.slice().sort(function (a, b) {
            return N(b.amount) - N(a.amount);
          })[0],
          near = L.filter(function (x) {
            return N(x.target) > 0 && N(x.amount) < N(x.target);
          }).sort(function (a, b) {
            return N(b.amount) / N(b.target) - N(a.amount) / N(a.target);
          })[0],
          miss = L.reduce(function (s, x) {
            return s + Math.max(0, N(x.target) - N(x.amount));
          }, 0),
          d = document.createElement('details');
        d.className = 'pg-ch';
        d.innerHTML =
          '<summary>Destaques dos cofrinhos</summary><div><span>Maior saldo · <b>' +
          E(big.name) +
          '</b></span>' +
          (near
            ? '<span>Mais perto da meta: <b>' +
              E(near.name) +
              '</b> (' +
              Math.round((N(near.amount) / N(near.target)) * 100) +
              '%)</span>'
            : '') +
          (miss > 0 ? '<span>Falta no total: <b class="acc-val">' + $$(miss) + '</b></span>' : '') +
          '</div>';
        h.appendChild(d);
      }
    }
  }
  function acc() {
    var h = document.querySelector('#accBody .ac-hero');
    if (!h || h.querySelector('.ffhc') || typeof appState === 'undefined') return;
    var A = appState.accounts || [];
    if (!A.length) return;
    const d = document.createElement('details');
    d.className = 'ffhc';
    const top = A.map((account) => ({ account, balance: N(accBalance(account)) }))
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);
    d.innerHTML =
      '<summary>' +
      (A.length > 5 ? '5 maiores saldos' : 'Saldos por conta') +
      '</summary>' +
      top
        .map(
          ({ account, balance }) =>
            '<div><i style="--c:' +
            (/^#[0-9a-f]{6}$/i.test(account.color) ? account.color : 'var(--brand)') +
            '"></i><span>' +
            E(account.name) +
            '</span><b class="acc-val">' +
            $$(balance) +
            '</b></div>'
        )
        .join('');
    h.appendChild(d);
  }
  var q = 0;
  function run() {
    if (q) return;
    q = requestAnimationFrame(function () {
      q = 0;
      try {
        pig();
        acc();
      } catch (e) {}
    });
  }
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  run();
})();
