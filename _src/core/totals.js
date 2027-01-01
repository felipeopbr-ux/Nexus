function periodFilter() {
  const month = document.getElementById('filterMonth').value;
  const year = document.getElementById('filterYear').value;
  const prefix = month === 'all' ? year + '-' : year + '-' + String(Number(month) + 1).padStart(2, '0') + '-';
  return ({ date }) => {
    if (!date) return true;
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date.startsWith(prefix);
    const legacy = new Date(date + 'T00:00:00');
    return String(legacy.getFullYear()) === year && (month === 'all' || String(legacy.getMonth()) === month);
  };
}
function getFilteredTransactions() {
  return appState.transactions.filter(periodFilter());
}
function movementSummary(prefix, rows) {
  let total = 0, maximum = 0;
  for (const row of rows) {
    const amount = Number(row.amount) || 0;
    total += amount;
    maximum = Math.max(maximum, amount);
  }
  const value = document.getElementById(prefix + 'T');
  value.textContent = formatCurr(total);
  value.closest('.vs-strip').classList.toggle('vs-single', rows.length < 2);
  document.getElementById(prefix + 'A').textContent = formatCurr(rows.length ? total / rows.length : 0);
  document.getElementById(prefix + 'M').textContent = formatCurr(maximum);
}
function savingsOverview(goals) {
  const totalPiggy = goals.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  // Mesma regra da guia Cofrinhos. Uma meta concluída não completa outra.
  const withTarget = goals.filter((p) => Number(p.target) > 0);
  const target = withTarget.reduce((sum, p) => sum + Number(p.target), 0);
  const funded = withTarget.reduce((sum, p) => sum + Math.min(Number(p.amount) || 0, Number(p.target)), 0);
  const progress = target > 0 ? (funded / target) * 100 : 0;
  return { totalPiggy, target, funded, progress, goalsPct: Math.round(progress) };
}
// switchTab também chama esta função ao abrir uma tabela que estava oculta.
function renderMovementTab(tab) {
  if (tab === 'incomes') renderIncomesTable();
  else if (tab === 'expenses') renderExpensesTable();
  else if (tab === 'history') renderHistoryTable();
}
function updateDashboard() {
  const active = document.querySelector('main > .tab-content:not(.hidden)');
  if (active) renderMovementTab(active.id.slice(4));
}
