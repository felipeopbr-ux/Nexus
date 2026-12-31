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
function updateDashboard() {
  try {
    renderIncomesTable();
    renderExpensesTable();
    renderHistoryTable();
  } catch (_) {}
  const filtered = getFilteredTransactions();
  const periodIncome = filtered.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);
  const periodExpense = filtered.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
  const { totalPiggy, goalsPct } = savingsOverview(appState.piggybanks);
  const periodLiquidBalance = periodIncome - periodExpense;
  const selectedMonth = document.getElementById('filterMonth').value;
  const selectedYear = Number(document.getElementById('filterYear').value);
  const currentYear = new Date().getFullYear();
  const periodPiggy =
    selectedYear === currentYear &&
    (selectedMonth === 'all' || Number(selectedMonth) === new Date().getMonth())
      ? totalPiggy
      : selectedMonth === 'all'
        ? getPiggyBalanceAtEndOfMonth(selectedYear, 11)
        : getPiggyBalanceAtEndOfMonth(selectedYear, Number(selectedMonth));
  document.getElementById('dashTotalBalance').textContent = formatCurr(periodLiquidBalance);
  const allBal = appState.transactions.reduce((a, t) => a + (t.type === 'income' ? 1 : -1) * t.amount, 0);
  let ac = document.getElementById('dashAccum');
  if (!ac) {
    ac = document.createElement('p');
    ac.id = 'dashAccum';
    ac.className = 'text-[11px] text-gray-500 mt-1';
    document.getElementById('dashTotalBalance').insertAdjacentElement('afterend', ac);
  }
  ac.textContent = 'Acumulado geral: ' + formatCurr(allBal);
  document.getElementById('dashIncome').textContent = formatCurr(periodIncome);
  document.getElementById('dashExpense').textContent = formatCurr(periodExpense);
  document.getElementById('dashPiggyTotal').textContent = formatCurr(periodPiggy);
  document.getElementById('dashGoalsProgress').textContent = `${goalsPct}%`;
  document.getElementById('dashGoalsProgressBar').style.width = `${goalsPct}%`;
  renderRecentTable(filtered);
  renderPiggyEvolution(selectedYear);
  renderBarChart();
  renderDonutChart(filtered);
}
function renderRecentTable(filteredList) {
  const tbody = document.getElementById('dashRecentTable');
  tbody.innerHTML = '';
  const sorted = [...filteredList].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">Nenhuma movimentação registrada no período.</td></tr>`;
    return;
  }
  sorted.forEach((t) => {
    const isInc = t.type === 'income';
    const tr = document.createElement('tr');
    tr.innerHTML = `
<td class="py-3">
${categoryIconHTML(t.category, isInc ? 'income' : 'expense', 30)}
</td>
<td class="py-3 font-medium text-white">${esc(t.desc)}</td>
<td class="py-3">${categoryChipHTML(t.category, isInc ? 'income' : 'expense')}</td>
<td class="py-3 text-gray-400">${formatDate(t.date)}</td>
<td class="py-3 text-right font-semibold ${isInc ? 'text-emerald-400' : 'text-rose-400'}">
${isInc ? '+' : '-'} ${formatCurr(t.amount)}
</td>
`;
    tbody.appendChild(tr);
  });
}
