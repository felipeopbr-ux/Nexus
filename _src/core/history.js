function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
let pendingHistoryTag = null;
function historyFilter(id, label, values, requested) {
  const select = document.getElementById(id);
  if (!select) return 'all';
  const selected = requested ?? select.value;
  const options = [...new Set(values.filter(Boolean))].sort();
  if (select.length !== options.length + 1 || options.some((v, i) => select.options[i + 1].value !== v)) {
    select.replaceChildren(
      new Option(label, 'all'),
      ...options.map((value) => new Option(id === 'histTagFilter' ? '#' + value : value, value))
    );
  }
  select.value = options.includes(selected) ? selected : 'all';
  return select.value;
}
function renderHistoryTable() {
  const tbody = document.getElementById('historyTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const search = normalizeSearchText(document.getElementById('histSearch').value).trim();
  const filterType = document.getElementById('histTypeFilter').value;
  const catF = historyFilter(
    'histCatFilter',
    'Categorias',
    appState.transactions.map((t) => t.category)
  );
  const tag = historyFilter(
    'histTagFilter',
    'Etiquetas',
    appState.transactions.flatMap((t) => t.tags || []),
    pendingHistoryTag
  );
  pendingHistoryTag = null;
  const inPeriod = periodFilter();
  let income = 0, expense = 0, count = 0;
  let items = [];
  appState.transactions.forEach((t) => {
    if (!inPeriod(t)) return;
    count++;
    if (t.type === 'income') income += Number(t.amount) || 0;
    if (t.type === 'expense') expense += Number(t.amount) || 0;
    if (filterType !== 'all' && filterType !== t.type) return;
    if (catF !== 'all' && catF !== t.category) return;
    if (tag !== 'all' && !t.tags?.includes(tag)) return;
    items.push({
      transaction: t,
      id: t.id,
      source: 'tx',
      type: t.type,
      desc: t.desc,
      category: t.category + (t.method ? ` (${t.method})` : ''),
      date: t.date,
      amount: t.amount
    });
  });
  if (catF === 'all' && tag === 'all' && (filterType === 'all' || filterType === 'piggy')) {
    const names = new Map(appState.piggybanks.map((p) => [p.id, p.name]));
    appState.piggyLogs.forEach((l) => {
      if (!inPeriod(l)) return;
      items.push({
        id: l.id,
        source: 'piggy',
        type: 'piggy',
        desc: `${l.desc} [${names.get(l.piggyId) ?? 'Cofrinho'}]`,
        category: `Cofrinho (${piggyTypeLabel(l.type)})`,
        date: l.date,
        amount: l.amount
      });
    });
  }
  document.getElementById('vsHT').textContent = formatCurr(income - expense);
  document.getElementById('vsHI').textContent = formatCurr(income);
  document.getElementById('vsHE').textContent = formatCurr(expense);
  document.getElementById('vsHN').textContent = count + (count === 1 ? ' movimentação' : ' movimentações');
  items = items.filter((i) => {
    return (
      !search ||
      normalizeSearchText(i.desc).includes(search) ||
      normalizeSearchText(i.category).includes(search)
    );
  });
  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-gray-500">Nenhum registro neste período.</td></tr>`;
    return;
  }
  items.forEach((i) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-dark-hover transition';
    let badge = '';
    let amountClass = '';
    let prefix = '';
    if (i.type === 'income') {
      badge = `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><i class="fa-solid fa-arrow-down text-[9px]"></i><span>Entrada</span></span>`;
      amountClass = 'text-emerald-400';
      prefix = '+ ';
    } else if (i.type === 'expense') {
      badge = `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20"><i class="fa-solid fa-arrow-up text-[9px]"></i><span>Gasto</span></span>`;
      amountClass = 'text-rose-400';
      prefix = '- ';
    } else {
      badge = `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20"><i class="fa-solid fa-piggy-bank text-[9px]"></i><span>Cofrinho</span></span>`;
      amountClass = 'text-blue-400';
      prefix = '• ';
    }
    tr.innerHTML = `
<td class="p-3">${badge}</td>
<td class="p-3 font-medium text-white">${esc(i.desc)}${i.transaction ? tagsHTML(i.transaction) : ''}</td>
<td class="p-3 text-gray-400">${i.type === 'income' || i.type === 'expense' ? categoryChipHTML(i.category, i.type) : esc(i.category)}</td>
<td class="p-3 text-gray-400">${formatDate(i.date)}</td>
<td class="p-3 text-right font-semibold ${amountClass}">${prefix}${formatCurr(i.amount)}</td>
<td class="p-3 text-center">
${i.source === 'tx' ? `<button aria-label="Editar" onclick="editTransaction('${i.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></button><button aria-label="Excluir" onclick="deleteTransaction('${i.id}')" class="text-gray-500 hover:text-rose-400 p-1"><i class="fa-solid fa-trash"></i></button>` : '<span class="text-gray-600">-</span>'}
</td>
`;
    tbody.appendChild(tr);
  });
}
function esc(v) {
  return String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
function uid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
