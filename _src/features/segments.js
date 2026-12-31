(function () {
  var $ = function (i) {
    return document.getElementById(i);
  };
  function chips(selId, cls) {
    var sel = $(selId);
    if (!sel || sel.dataset.vc) return;
    sel.dataset.vc = 1;
    sel.classList.add('vc-sel');
    var box = document.createElement('div');
    box.className = 'vc-chips ' + cls;
    function paint() {
      [].forEach.call(box.children, function (b) {
        b.classList.toggle('on', b.dataset.v === sel.value);
        b.setAttribute('aria-pressed', String(b.dataset.v === sel.value));
      });
    }
    [].forEach.call(sel.options, function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.text;
      b.dataset.v = o.value;
      b.onclick = function () {
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        paint();
      };
      box.appendChild(b);
    });
    sel.insertAdjacentElement('afterend', box);
    paint();
    var f = sel.closest('form');
    if (f) {
      f.addEventListener('reset', function () {
        setTimeout(paint, 0);
      });
      f.addEventListener('submit', function () {
        setTimeout(paint, 50);
      });
    }
    sel.addEventListener('change', paint);
  }
  function seg() {
    var sel = $('histTypeFilter');
    if (!sel || sel.dataset.vc) return;
    sel.dataset.vc = 1;
    sel.classList.add('vc-sel');
    var box = document.createElement('div');
    box.className = 'vc-seg';
    function paint() {
      [].forEach.call(box.children, function (b) {
        b.classList.toggle('on', b.dataset.v === sel.value);
      });
    }
    var lab = { all: 'Todos', income: 'Entradas', expense: 'Gastos' };
    [].forEach.call(sel.options, function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = lab[o.value] || o.text.replace(/^Todos os /, 'Todos');
      b.dataset.v = o.value;
      b.onclick = function () {
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        paint();
      };
      box.appendChild(b);
    });
    var wrap = $('histSearch');
    wrap = wrap && wrap.parentElement;
    if (wrap) wrap.insertAdjacentElement('afterend', box);
    paint();
  }
  function tools() {
    document.querySelectorAll('#backupBox .sb-item').forEach(function (b) {
      var t = b.querySelector('span');
      if (t && !b.title) b.title = t.textContent.trim();
    });
  }
  function piggy() {
    var g = $('piggyGrid');
    if (!g) return;
    function run() {
      [].forEach.call(g.children, function (c) {
        var p = 0;
        c.querySelectorAll('span').forEach(function (sp) {
          var m = /^\s*(\d+)%\s*$/.exec(sp.textContent);
          if (m) p = Math.min(100, +m[1]);
        });
        c.style.setProperty('--p', p);
      });
    }
    run();
    new MutationObserver(run).observe(g, { childList: true });
  }
  function analysis() {
    var nb = $('nb-analysis');
    if (!nb || !nb.parentElement) return;
    var hero = document.createElement('section');
    hero.className = 'va-hero';
    hero.id = 'vaHero';
    hero.style.display = 'none';
    nb.parentElement.insertBefore(hero, nb);
    var raf = 0;
    function run() {
      raf = 0;
      var tb = nb.querySelector('.nb-tbl');
      if (!tb) {
        hero.style.display = 'none';
        return;
      }
      var th = [].map.call(tb.querySelectorAll('thead th'), function (x) {
        return x.textContent.trim();
      });
      function row(re) {
        var r = [].find.call(tb.querySelectorAll('tbody tr'), function (r) {
          return re.test(r.cells[0] && r.cells[0].textContent.trim());
        });
        return r
          ? [].map.call(r.cells, function (c) {
              return c.textContent.trim();
            })
          : null;
      }
      var g = row(/^Total de gastos/i),
        e = row(/^Entradas/i),
        r = row(/^Resultado/i);
      if (!g || g.length < 4) {
        hero.style.display = 'none';
        return;
      }
      var cls = g[3].indexOf('▲') >= 0 ? 'bad' : g[3].indexOf('▼') >= 0 ? 'good' : '';
      hero.innerHTML =
        '<small>Gastos em ' +
        th[2] +
        ' vs ' +
        th[1] +
        '</small><b>' +
        g[2] +
        '</b><span class="va-chip ' +
        cls +
        '">' +
        g[3] +
        '</span><div class="va-mini"><div><small>Entradas</small><b>' +
        (e ? e[2] : '—') +
        '</b><em>' +
        (e ? e[3] : '') +
        '</em></div><div><small>Resultado</small><b>' +
        (r ? r[2] : '—') +
        '</b><em>' +
        (r ? r[3] : '') +
        '</em></div></div>';
      hero.style.display = '';
    }
    new MutationObserver(function () {
      if (!raf) raf = requestAnimationFrame(run);
    }).observe(nb, { childList: true, subtree: true });
    run();
  }
  function init() {
    chips('incCategory', 'inc');
    chips('expCategory', 'exp');
    seg();
    tools();
    piggy();
    analysis();
  }
  if (document.readyState === 'complete') setTimeout(init, 50);
  else
    window.addEventListener('load', function () {
      setTimeout(init, 50);
    });
})();
