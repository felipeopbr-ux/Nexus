(function () {
  var $ = function (i) {
    return document.getElementById(i);
  };
  function F(v) {
    return typeof formatCurr === 'function' ? formatCurr(v) : String(v);
  }
  function mk(tabId, cls, html) {
    var t = $(tabId);
    if (!t || t.querySelector('.vs-strip')) return;
    var d = document.createElement('section');
    d.className = 'vs-strip ' + cls;
    d.innerHTML = html;
    t.insertBefore(d, t.firstChild);
  }
  function build() {
    mk(
      'tab-incomes',
      'i',
      '<div class="vs-hero"><small>Total de entradas</small><b id="vsIT">—</b><span id="vsIN"></span></div><div class="vs-s"><small>Média</small><b id="vsIA">—</b></div><div class="vs-s"><small>Maior entrada</small><b id="vsIM">—</b></div>'
    );
    mk(
      'tab-expenses',
      'e',
      '<div class="vs-hero"><small>Total de gastos</small><b id="vsET">—</b><span id="vsEN"></span></div><div class="vs-s"><small>Média</small><b id="vsEA">—</b></div><div class="vs-s"><small>Maior gasto</small><b id="vsEM">—</b></div>'
    );
    mk(
      'tab-history',
      'a',
      '<div class="vs-hero"><small>Resultado do período</small><b id="vsHT">—</b><span id="vsHN"></span></div><div class="vs-s"><small>Entradas</small><b id="vsHI" class="vs-pos">—</b></div><div class="vs-s"><small>Gastos</small><b id="vsHE" class="vs-neg">—</b></div>'
    );
    ['incomeForm', 'expenseForm'].forEach(function (id) {
      var f = $(id);
      if (!f) return;
      var c = f.closest('.bg-dark-card');
      if (!c || c.classList.contains('vf-card')) return;
      c.classList.add('vf-card');
      c.firstElementChild.addEventListener('click', function () {
        c.classList.toggle('vf-open');
      });
    });
    var pg = $('tab-piggybanks');
    if (pg && !pg.querySelector('.vp-stats')) {
      var hero = pg.firstElementChild;
      if (hero)
        hero.insertAdjacentHTML(
          'beforeend',
          '<div class="vp-stats"><div><small>Total guardado</small><b id="vpT">—</b></div><div><small>Meta geral</small><b id="vpP">0%</b></div><div><small>Cofrinhos</small><b id="vpN">0</b></div></div>'
        );
    }
    update();
  }
  function set(i, v) {
    var e = $(i);
    if (e) e.textContent = v;
  }
  function update() {
    try {
      var L = getFilteredTransactions(),
        I = L.filter(function (t) {
          return t.type === 'income';
        }),
        E = L.filter(function (t) {
          return t.type === 'expense';
        });
      var sum = function (a) {
          return a.reduce(function (x, t) {
            return x + (+t.amount || 0);
          }, 0);
        },
        mx = function (a) {
          return a.reduce(function (x, t) {
            return Math.max(x, +t.amount || 0);
          }, 0);
        };
      var si = sum(I),
        se = sum(E);
      set('vsIT', F(si));
      set('vsIN', I.length + (I.length === 1 ? ' lançamento' : ' lançamentos'));
      set('vsIA', F(I.length ? si / I.length : 0));
      set('vsIM', F(mx(I)));
      set('vsET', F(se));
      set('vsEN', E.length + (E.length === 1 ? ' lançamento' : ' lançamentos'));
      set('vsEA', F(E.length ? se / E.length : 0));
      set('vsEM', F(mx(E)));
      set('vsHT', F(si - se));
      set('vsHN', L.length + ' movimentações');
      set('vsHI', F(si));
      set('vsHE', F(se));
      var P = appState.piggybanks || [],
        a = 0,
        t = 0;
      P.forEach(function (p) {
        a += +p.amount || 0;
        t += +p.target || 0;
      });
      set('vpT', F(a));
      set('vpP', (t > 0 ? Math.min(100, Math.round((a / t) * 100)) : 0) + '%');
      set('vpN', String(P.length));
    } catch (e) {}
  }
  if (window.__registerDashboardEnhancer) window.__registerDashboardEnhancer(update);
  if (document.readyState === 'complete') build();
  else window.addEventListener('load', build);
})();
