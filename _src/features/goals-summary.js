(function () {
  'use strict';
  var $ = function (id) {
    return document.getElementById(id);
  };
  var SH = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  function render() {
    var bar = $('monthBar'),
      sel = $('filterMonth');
    if (!bar || !sel) return;
    var cur = sel.value,
      now = new Date(),
      isNowYear = Number($('filterYear').value) === now.getFullYear();
    var ms = window.i18nMonthsShort ? window.i18nMonthsShort() : SH;
    bar.innerHTML =
      '<button type="button" class="mb-pill' +
      (cur === 'all' ? ' on' : '') +
      '" data-m="all">Ano todo</button>' +
      ms
        .map(function (m, i) {
          return (
            '<button type="button" class="mb-pill' +
            (cur === String(i) ? ' on' : '') +
            (isNowYear && i === now.getMonth() ? ' now' : '') +
            '" data-m="' +
            i +
            '">' +
            m +
            '</button>'
          );
        })
        .join('');
    const picker = $('nxPeriod');
    if (picker) {
      const label = sel.selectedOptions[0]?.textContent || 'Mês';
      picker.querySelector('span').textContent = label;
      picker.setAttribute('aria-label', 'Selecionar mês · ' + label);
    }
    for (const b of bar.children) b.setAttribute('aria-pressed', String(b.dataset.m === cur));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#monthBar .mb-pill');
    if (!b) return;
    $('filterMonth').value = b.getAttribute('data-m');
    updateDashboard();
  });
  var _ud = window.updateDashboard;
  if (typeof _ud === 'function') {
    window.updateDashboard = function () {
      var r = _ud.apply(this, arguments);
      try {
        render();
      } catch (e) {
        console.error('[Período] Falha ao atualizar a barra de meses:', e);
      }
      return r;
    };
  } else {
    console.warn('[Período] updateDashboard indisponível; barra de meses sem atualização automática.');
  }
  var _sw = window.switchTab;
  if (typeof _sw === 'function') {
    window.switchTab = function (id) {
      var r = _sw.apply(this, arguments);
      var b = $('monthBar');
      if (b) b.style.display = id === 'settings' ? 'none' : '';
      return r;
    };
  } else {
    console.warn('[Período] switchTab indisponível; controle de visibilidade da barra foi desativado.');
  }
  window.addEventListener('load', function () {
    render();
  });
})();
