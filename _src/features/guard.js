(function () {
  'use strict';
  var GK = STORAGE_KEY + '_guard',
    pend = false,
    last = 0;
  function cn(s) {
    return { t: (s.transactions || []).length, p: (s.piggybanks || []).length, a: (s.accounts || []).length };
  }
  function rg() {
    try {
      return JSON.parse(volatileUI.getItem(GK));
    } catch (e) {
      return null;
    }
  }
  function wg() {
    try {
      volatileUI.setItem(GK, JSON.stringify(appState));
      last = Date.now();
    } catch (e) {}
  }
  function fechaAviso() {
    var b = document.getElementById('ffGuard');
    if (b) b.remove();
    pend = false;
  }
  function aviso(c, g, gs) {
    pend = true;
    var perd = [];
    if (g.p > c.p) perd.push(g.p - c.p + ' cofrinho(s)');
    if (g.t > c.t) perd.push(g.t - c.t + ' lançamento(s)');
    if (g.a > c.a) perd.push(g.a - c.a + ' conta(s)');
    var b = document.createElement('div');
    b.id = 'ffGuard';
    b.setAttribute('role', 'alert');
    b.innerHTML =
      '<b style="color:#FFD60A">Atenção:</b> parece que dados sumiram (' +
      perd.join(', ') +
      '). Quer trazer de volta do último estado seguro? Nada que existe hoje será apagado.' +
      '<div class="g-a"><button id="ffGkeep" style="background:#1d2946;color:#e4eaf2">Foi de propósito</button><button id="ffGrest" style="background:#FFD60A;color:#090d17">Restaurar</button></div>';
    document.body.appendChild(b);
    document.getElementById('ffGkeep').onclick = function () {
      fechaAviso();
      wg();
    };
    document.getElementById('ffGrest').onclick = function () {
      try {
        volatileUI.setItem(STORAGE_KEY + '_prev', JSON.stringify(appState));
      } catch (e) {}
      fechaAviso();
      try {
        if (window.__ffSel)
          window.__ffSel.mesclar(
            appState,
            gs,
            { transactions: true, piggybanks: true, accounts: true, transfers: true, templates: true },
            { modo: 'juntar', aprox: false }
          );
        saveData();
        try {
          fillAccSelects();
        } catch (e) {}
        try {
          updateDashboard();
        } catch (e) {}
        try {
          renderAccounts();
        } catch (e) {}
        showToast('Dados restaurados do último estado seguro.');
      } catch (e) {
        showToast('Não foi possível restaurar.', 'error');
      }
    };
  }
  function checa() {
    if (typeof appState !== 'object' || !appState || pend) return;
    var c = cn(appState),
      gs = rg(),
      g = gs && cn(gs);
    if (g && ((g.p > 0 && c.p === 0) || (g.a > 0 && c.a === 0) || (g.t >= 10 && c.t < g.t * 0.7))) {
      aviso(c, g, gs);
      return;
    }
    if (!gs || Date.now() - last > 30000) wg();
  }
  afterEdit(checa, 500);
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        checa();
      } catch (e) {}
    }, 3000);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    ['ffSelModal', 'impResumo'].forEach(function (id) {
      var m = document.getElementById(id);
      if (m) m.remove();
    });
  });
})();
