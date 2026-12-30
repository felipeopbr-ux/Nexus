(function () {
  var $ = function (i) {
    return document.getElementById(i);
  };
  function el(t, c, h) {
    var e = document.createElement(t);
    e.className = c;
    if (h) e.innerHTML = h;
    return e;
  }
  function child(tab, id) {
    var n = $(id);
    while (n && n.parentElement !== tab) n = n.parentElement;
    return n;
  }
  function nome() {
    var h = document.querySelector('#brand h1');
    return h ? h.textContent.trim().split(' ')[0] : '';
  }
  function build() {
    var tab = $('tab-dashboard');
    if (!tab || tab.querySelector('.vd-grid')) return;
    var metrics = child(tab, 'dashTotalBalance'),
      charts = child(tab, 'barChartCanvas'),
      bottom = $('dashBottom');
    if (!metrics || !charts || !bottom) return;
    var heroCard = $('dashTotalBalance');
    while (heroCard.parentElement !== metrics) heroCard = heroCard.parentElement;
    var recent = bottom.children[0],
      acc = bottom.querySelector('.da-card');
    var bar = $('barChartCanvas').closest('.bg-dark-card'),
      donut = $('donutChartCanvas').closest('.bg-dark-card');
    var top = el(
      'header',
      'vd-top',
      '<div class="vd-user"><span class="vd-av" id="vdAv"></span><div><small id="vdHi"></small><b id="vdName"></b></div></div><button class="vd-eye" type="button" aria-label="Ocultar valores" onclick="document.body.classList.toggle(\'hide-vals\')"><i class="fa-regular fa-eye"></i></button>'
    );
    var grid = el('section', 'vd-grid'),
      main = el('section', 'vd-main'),
      side = el('aside', 'vd-side');
    heroCard.classList.add('vd-hero');
    heroCard.insertAdjacentHTML(
      'beforeend',
      '<div class="vd-chips"><span class="vi"><i class="fa-solid fa-arrow-down"></i> <em id="vdIn" style="font-style:normal"></em></span><span><i class="fa-solid fa-arrow-up"></i> <em id="vdOut" style="font-style:normal"></em></span></div>'
    );
    var quick = el(
      'nav',
      'vd-quick',
      '<button type="button" class="a" onclick="switchTab(\'incomes\')"><span class="qi"><i class="fa-solid fa-plus"></i></span>Entrada</button><button type="button" class="b" onclick="switchTab(\'expenses\')"><span class="qi"><i class="fa-solid fa-minus"></i></span>Gasto</button><button type="button" class="c" onclick="switchTab(\'accounts\')"><span class="qi"><i class="fa-solid fa-building-columns"></i></span>Contas</button><button type="button" class="d" onclick="switchTab(\'history\')"><span class="qi"><i class="fa-solid fa-clock-rotate-left"></i></span>Histórico</button>'
    );
    metrics.classList.add('vd-kpis');
    recent.classList.add('vd-card', 'vd-recent');
    bar.classList.add('vd-card', 'vd-flow');
    donut.classList.add('vd-card', 'vd-donut');
    if (acc) acc.classList.add('vd-card', 'vd-acc');
    const comparison = el(
      'details',
      'nx-comparison',
      '<summary>Comparar o fluxo com a média de gastos</summary>'
    );
    comparison.append(bar);
    comparison.addEventListener('toggle', () => {
      if (comparison.open) window.renderBarChart?.();
    });
    main.append(heroCard, quick, metrics, recent);
    tab.append(comparison);
    if (acc) side.append(acc);
    side.append(donut);
    grid.append(main, side);
    tab.insertBefore(top, tab.firstChild);
    tab.insertBefore(grid, top.nextSibling);
    setTimeout(function () {
      window.dispatchEvent(new Event('resize'));
    }, 150);
    update();
  }
  function update() {
    try {
      var h = new Date().getHours(),
        g = h < 12 ? 'Bom dia,' : h < 18 ? 'Boa tarde,' : 'Boa noite,',
        n = nome();
      if ($('vdHi')) $('vdHi').textContent = g;
      if ($('vdName')) $('vdName').textContent = n || 'Bem-vindo';
      if ($('vdAv')) $('vdAv').textContent = (n || 'F').charAt(0).toUpperCase();
      if ($('vdIn')) $('vdIn').textContent = 'Entradas ' + $('dashIncome').textContent;
      if ($('vdOut')) $('vdOut').textContent = 'Gastos ' + $('dashExpense').textContent;
    } catch (e) {}
  }
  if (window.__registerDashboardEnhancer) window.__registerDashboardEnhancer(update);
  if (document.readyState === 'complete') build();
  else window.addEventListener('load', build);
})();
