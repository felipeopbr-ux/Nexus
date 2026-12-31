// Apenas as telas que consultam o filtro global exibem o seletor.
window.nxSyncPeriod = function (tab) {
  const row = document.getElementById('ffFilterRow');
  if (!row) return;
  const visible = ['dashboard', 'incomes', 'expenses', 'history', 'accounts'].includes(tab);
  if (!visible) {
    const menu = document.getElementById('monthBar');
    if (menu?.hidePopover && menu.matches(':popover-open')) menu.hidePopover();
  }
  row.hidden = !visible;
};
