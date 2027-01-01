function parseTags(value) {
  return String(value || '')
    .split(',')
    .map((tag) =>
      tag
        .replace(/[<>"'&\\]/g, '')
        .trim()
        .replace(/^#/, '')
        .slice(0, 20)
    )
    .filter(Boolean)
    .slice(0, 6);
}
function addIncome(event) {
  submitMovement(event, 'income', 'inc');
}
function addExpense(event) {
  submitMovement(event, 'expense', 'exp');
}
function submitMovement(event, type, prefix) {
  event.preventDefault();
  const field = (name) => document.getElementById(prefix + name);
  const desc = field('Desc').value.trim(),
    amount = r2(parseFloat(field('Amount').value));
  if (!Number.isFinite(amount) || amount <= 0) return showToast('Informe um valor maior que zero.', 'error');
  const date = field('Date').value;
  if (!desc || !date) return showToast('Informe descrição e data.', 'error');
  const record = { id: uid(), type, desc, amount, date, category: field('Category').value };
  if (type === 'expense') record.method = field('Method').value;
  const account = field('Account')?.value;
  if (account) record.account = account;
  const tags = parseTags(field('Tags')?.value);
  if (tags.length) record.tags = tags;
  appState.transactions.push(record);
  saveData();
  document.getElementById(type + 'Form').reset();
  setTodayDates();
  if (account) field('Account').value = account;
  updateDashboard();
  showToast(type === 'income' ? 'Entrada registrada com sucesso!' : 'Gasto registrado com sucesso!');
}
function syncImportedRefund(credit, received) {
  if (!credit.reimbFor) return;
  const expense = appState.transactions.find((t) => t.id === credit.reimbFor);
  if (!expense?.reimbAmt || expense.reimbAmt !== credit.amount) return;
  if (received && !expense.reimbDone) {
    expense.reimbDone = true;
    expense.reimbCredit = credit.id;
  } else if (!received && expense.reimbCredit === credit.id) {
    expense.reimbDone = false;
    delete expense.reimbCredit;
  }
}
function deleteTransaction(id) {
  const t = appState.transactions.find((x) => x.id === id);
  if (!t) return;
  appState.transactions = appState.transactions.filter((x) => x.id !== id);
  syncImportedRefund(t, false);
  window._undo = t;
  saveData();
  updateDashboard();
  showToast(
    'Registro removido. <button onclick="undoDelete()" class="underline font-bold ml-2">Desfazer</button>',
    'error'
  );
}
const CAT_META = {
  expense: {
    alimentacao: ['solid', 'utensils', '#FF9F0A'],
    mercado: ['solid', 'basket-shopping', '#FF9F0A'],
    transporte: ['solid', 'car-side', '#0A84FF'],
    combustivel: ['solid', 'gas-pump', '#0A84FF'],
    lazer: ['solid', 'gamepad', '#FF375F'],
    viagem: ['solid', 'plane', '#FF375F'],
    compras: ['solid', 'bag-shopping', '#BF5AF2'],
    'compras online': ['solid', 'cart-shopping', '#FF6B9D'],
    vestuario: ['solid', 'shirt', '#BF5AF2'],
    assinaturas: ['solid', 'tv', '#64D2FF'],
    estudos: ['solid', 'graduation-cap', '#30D158'],
    saude: ['solid', 'heart-pulse', '#40C8E0'],
    familia: ['solid', 'people-roof', '#FF9F0A'],
    contas: ['solid', 'file-invoice-dollar', '#FF453A'],
    moradia: ['solid', 'house', '#30D158'],
    pets: ['solid', 'paw', '#FF9500'],
    beleza: ['solid', 'scissors', '#FF375F'],
    academia: ['solid', 'dumbbell', '#30D158'],
    cartao: ['solid', 'credit-card', '#8793ab'],
    impostos: ['solid', 'landmark', '#FF453A'],
    outros: ['solid', 'ellipsis', '#828ea6']
  },
  income: {
    youtube: ['brands', 'youtube', '#FF453A'],
    salario: ['solid', 'money-bill-wave', '#30D158'],
    'servicos extras': ['solid', 'briefcase', '#0ea5e9'],
    freelance: ['solid', 'laptop-code', '#0ea5e9'],
    presentes: ['solid', 'gift', '#FF375F'],
    reembolsos: ['solid', 'rotate-left', '#BF5AF2'],
    investimentos: ['solid', 'chart-line', '#30D158'],
    rendimentos: ['solid', 'coins', '#FFD60A'],
    vendas: ['solid', 'tags', '#FF9F0A'],
    outros: ['solid', 'wallet', '#30D158']
  }
};
function _catKey(c) {
  return String(c || 'Outros')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
function catMeta(category, type) {
  const t = type === 'income' ? 'income' : 'expense';
  const k = _catKey(category);
  return CAT_META[t][k] || (t === 'income' ? ['solid', 'wallet', '#30D158'] : ['solid', 'tag', '#8793ab']);
}
function catColor(category, type) {
  return window.ffCatColor?.(category) || catMeta(category, type)[2];
}
function categoryIconHTML(category, type, size) {
  const [pre, ic] = catMeta(category, type);
  const col = catColor(category, type);
  const sz = size || 32;
  return `<span class="cat-ico" style="width:${sz}px;height:${sz}px;--category:${col}"><i class="fa-${pre} fa-${ic}"></i></span>`;
}
function categoryChipHTML(category, type) {
  const [pre, ic] = catMeta(category, type);
  const col = catColor(category, type);
  return `<span class="cat-chip" style="--category:${col}"><i class="fa-${pre} fa-${ic}"></i><span>${esc(category || '-')}</span></span>`;
}
function renderIncomesTable() {
  const tbody = document.getElementById('incomeTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const incomes = getFilteredTransactions()
    .filter((t) => t.type === 'income')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  movementSummary('vsI', incomes);
  document.getElementById('incomeCountBadge').textContent =
    `${incomes.length} ${incomes.length === 1 ? 'Registro' : 'Registros'}`;
  if (incomes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-gray-500">Nenhuma entrada neste período.</td></tr>`;
    return;
  }
  incomes.forEach((t) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-dark-hover transition';
    tr.innerHTML = `
<td class="p-3">
<div class="flex items-center space-x-2">
${categoryIconHTML(t.category, 'income')}
<span class="font-medium text-gray-300">${esc(t.category)}</span>
</div>
</td>
<td class="p-3 font-semibold text-white">${esc(t.desc)}${tagsHTML(t)}</td>
<td class="p-3 text-gray-400">${formatDate(t.date)}</td>
<td class="p-3 text-right font-bold text-emerald-400">+ ${formatCurr(t.amount)}</td>
<td class="p-3 text-center">
<button aria-label="Editar" onclick="editTransaction('${t.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></button><button aria-label="Excluir" onclick="deleteTransaction('${t.id}')" class="text-gray-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash"></i></button>
</td>
`;
    tbody.appendChild(tr);
  });
}
function renderExpensesTable() {
  const tbody = document.getElementById('expenseTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const expenses = getFilteredTransactions()
    .filter((t) => t.type === 'expense')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  movementSummary('vsE', expenses);
  document.getElementById('expenseCountBadge').textContent =
    `${expenses.length} ${expenses.length === 1 ? 'Registro' : 'Registros'}`;
  if (expenses.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-gray-500">Nenhum gasto neste período.</td></tr>`;
    return;
  }
  expenses.forEach((t) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-dark-hover transition';
    tr.innerHTML = `
<td class="p-3">
<div class="flex items-center space-x-2">
${categoryIconHTML(t.category, 'expense')}
<span class="font-medium text-gray-300">${esc(t.category)}</span>
</div>
</td>
<td class="p-3 font-semibold text-white">${esc(t.desc)} <span class="text-[10px] text-gray-500 font-normal">(${esc(t.method || 'Geral')})</span>${tagsHTML(t)}</td>
<td class="p-3 text-gray-400">${formatDate(t.date)}</td>
<td class="p-3 text-right font-bold text-rose-400">- ${formatCurr(t.amount)}</td>
<td class="p-3 text-center">
<button aria-label="Editar" onclick="editTransaction('${t.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></button><button aria-label="Excluir" onclick="deleteTransaction('${t.id}')" class="text-gray-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash"></i></button>
</td>
`;
    tbody.appendChild(tr);
  });
}
