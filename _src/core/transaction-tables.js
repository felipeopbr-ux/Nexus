const transactionActions = `
  <button type="button" aria-label="Editar" data-tx-action="edit" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></button>
  <button type="button" aria-label="Excluir" data-tx-action="delete" class="text-gray-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash"></i></button>`;

function newestMovementFirst(a, b) {
  if (!a.date || !b.date || a.date === b.date) return 0;
  return a.date > b.date ? -1 : 1;
}

function onTransactionAction(event) {
  const button = event.target.closest('button[data-tx-action]');
  const row = button?.closest('tr[data-tx-id]');
  if (!row || row.parentElement !== event.currentTarget) return;
  if (button.dataset.txAction === 'edit') editTransaction(row.dataset.txId);
  if (button.dataset.txAction === 'delete') deleteTransaction(row.dataset.txId);
}

// Mantém apenas a marcação dos nós vivos. A busca não recria linhas inalteradas.
const renderedCells = new WeakMap();
function renderTransactionRows(tbody, items, cells) {
  tbody.addEventListener('click', onTransactionAction);
  const rows = Array.from(tbody.rows);
  const batch = document.createDocumentFragment();
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    const html = cells(item);
    const id = item.type === 'piggy' ? undefined : String(item.id);
    const old = rows[index];
    if (old && old.dataset.txId === id && renderedCells.get(old) === html) continue;
    const row = document.createElement('tr');
    row.className = 'hover:bg-dark-hover transition';
    if (id !== undefined) row.dataset.txId = id;
    row.innerHTML = html;
    renderedCells.set(row, html);
    if (old) old.replaceWith(row);
    else batch.append(row);
  }
  for (let i = items.length; i < rows.length; i++) rows[i].remove();
  if (batch.childElementCount) tbody.append(batch);
}

function movementCells(t) {
  const income = t.type === 'income';
  const method = income
    ? ''
    : ` <span class="text-[10px] text-gray-500 font-normal">(${esc(t.method || 'Geral')})</span>`;
  return `
    <td class="p-3"><div class="flex items-center space-x-2">
      ${categoryIconHTML(t.category, t.type)}
      <span class="font-medium text-gray-300">${esc(t.category)}</span>
    </div></td>
    <td class="p-3 font-semibold text-white">${esc(t.desc)}${method}${tagsHTML(t)}</td>
    <td class="p-3 text-gray-400">${formatDate(t.date)}</td>
    <td class="p-3 text-right font-bold ${income ? 'text-emerald-400' : 'text-rose-400'}">${income ? '+' : '-'} ${formatCurr(t.amount)}</td>
    <td class="p-3 text-center">${transactionActions}</td>`;
}
// Linhas grandes retêm ícones e botões. Os filtros ficam fora do tbody e sobrevivem à troca.
function releaseHiddenRows(activeTab) {
  for (const [tab, id] of [
    ['history', 'historyTableBody'],
    ['incomes', 'incomeTableBody'],
    ['expenses', 'expenseTableBody']
  ]) {
    if (tab === activeTab) continue;
    const body = document.getElementById(id);
    if (body && body.childElementCount > 250) body.replaceChildren();
  }
}

function renderMovementTable(type) {
  const tbody = document.getElementById(type + 'TableBody');
  if (!tbody) return;
  const income = type === 'income';
  const inPeriod = periodFilter();
  const rows = appState.transactions.filter((t) => t.type === type && inPeriod(t)).sort(newestMovementFirst);
  movementSummary(income ? 'vsI' : 'vsE', rows);
  document.getElementById(type + 'CountBadge').textContent =
    `${rows.length} ${rows.length === 1 ? 'Registro' : 'Registros'}`;
  if (!rows.length) {
    const message = income ? 'Nenhuma entrada' : 'Nenhum gasto';
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-gray-500">${message} neste período.</td></tr>`;
    return;
  }
  renderTransactionRows(tbody, rows, movementCells);
}
