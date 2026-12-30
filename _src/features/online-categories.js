(function () {
  'use strict';
  window.reclassificarComprasOnline = function (silent) {
    var re = window.__ONLINE_RE,
      n = 0;
    if (!re) return 0;
    (appState.transactions || []).forEach(function (t) {
      if (
        t.type === 'expense' &&
        t.category !== 'Compras Online' &&
        (t.category !== 'Assinaturas' || /bytedance/i.test(t.desc)) &&
        re.test(String(t.desc || '')) &&
        !/prime ?video|amazon ?prime|kindle ?unl/i.test(t.desc)
      ) {
        t.category = 'Compras Online';
        n++;
      }
    });
    if (n) {
      saveData();
      try {
        updateDashboard();
        renderExpensesTable();
        renderHistoryTable();
      } catch (e) {}
      if (!silent) showToast(n + ' compra(s) movida(s) para Compras Online');
    }
    return n;
  };
})();
