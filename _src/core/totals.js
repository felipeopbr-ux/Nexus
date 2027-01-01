function getFilteredTransactions() {
  const m = document.getElementById('filterMonth').value;
  const y = document.getElementById('filterYear').value;
  return appState.transactions.filter((t) => {
    if (!t.date) return true;
    const d = new Date(t.date + 'T00:00:00');
    const matchYear = d.getFullYear().toString() === y.toString();
    const matchMonth = m === 'all' || d.getMonth().toString() === m.toString();
    return matchYear && matchMonth;
  });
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
