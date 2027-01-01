// Atualiza o comparativo somente quando há espaço para desenhar o gráfico.
(function () {
  const panel = document.querySelector('#tab-dashboard .nx-comparison');
  const canvas = document.getElementById('barChartCanvas');
  function redraw() {
    if (panel.open && canvas.clientWidth) window.renderBarChart();
  }
  panel.addEventListener('toggle', redraw);
  if (window.ResizeObserver) {
    new ResizeObserver(redraw).observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', redraw);
  }
  window.__registerDashboardEnhancer(redraw);
})();
