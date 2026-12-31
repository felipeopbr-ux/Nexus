(function () {
  var $ = function (i) {
    return document.getElementById(i);
  };
  function F(v) {
    return typeof formatCurr === 'function' ? formatCurr(v) : String(v);
  }
  function build() {
    ['incomeForm', 'expenseForm'].forEach(function (id) {
      var f = $(id);
      if (!f) return;
      var c = f.closest('.bg-dark-card');
      if (!c || c.classList.contains('vf-card')) return;
      c.classList.add('vf-card');
      const trigger = c.firstElementChild;
      const compact = matchMedia('(max-width: 1023px)');
      const sync = () => {
        if (compact.matches) {
          trigger.setAttribute('role', 'button');
          trigger.tabIndex = 0;
          trigger.setAttribute('aria-controls', id);
          trigger.setAttribute('aria-expanded', String(c.classList.contains('vf-open')));
        } else {
          for (const key of ['role', 'tabindex', 'aria-controls', 'aria-expanded'])
            trigger.removeAttribute(key);
        }
      };
      trigger.addEventListener('click', () => {
        if (!compact.matches) return;
        c.classList.toggle('vf-open');
        sync();
      });
      trigger.addEventListener('keydown', (event) => {
        if (compact.matches && ['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          trigger.click();
        }
      });
      compact.addEventListener('change', sync);
      sync();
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
      $('vsIT')
        .closest('.vs-strip')
        .classList.toggle('vs-single', I.length < 2);
      set('vsIA', F(I.length ? si / I.length : 0));
      set('vsIM', F(mx(I)));
      set('vsET', F(se));
      $('vsET')
        .closest('.vs-strip')
        .classList.toggle('vs-single', E.length < 2);
      set('vsEA', F(E.length ? se / E.length : 0));
      set('vsEM', F(mx(E)));
      set('vsHT', F(si - se));
      set('vsHN', L.length + (L.length === 1 ? ' movimentação' : ' movimentações'));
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
