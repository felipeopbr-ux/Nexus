function getPiggyBalanceAtEndOfMonth(year, monthIndex) {
  const cutoff = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${new Date(year, monthIndex + 1, 0).getDate()}`;
  return (appState.piggyLogs || [])
    .filter((l) => l.date && l.date <= cutoff)
    .reduce((sum, l) => {
      if (l.type === 'deposit' || l.type === 'transfer_in') return sum + (Number(l.amount) || 0);
      if (l.type === 'withdraw' || l.type === 'transfer_out') return sum - (Number(l.amount) || 0);
      return sum;
    }, 0);
}
function renderPiggyEvolution(year) {
  const body = document.getElementById('piggyEvolutionBody');
  const label = document.getElementById('piggyEvolutionYearLabel');
  if (!body || !label) return;
  label.textContent = String(year);
  body.innerHTML = '';
  const months = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];

  let hasAny = false;
  const evStart =
    appState.settings && appState.settings.evolStart != null ? Number(appState.settings.evolStart) : 8;
  for (let index = evStart; index < 12; index++) {
    const prefix = `${year}-${String(index + 1).padStart(2, '0')}`;
    const monthLogs = (appState.piggyLogs || []).filter((l) => (l.date || '').startsWith(prefix));
    const deposits = monthLogs
      .filter((l) => l.type === 'deposit' || l.type === 'transfer_in')
      .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
    const withdrawals = monthLogs
      .filter((l) => l.type === 'withdraw' || l.type === 'transfer_out')
      .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
    const net = deposits - withdrawals;
    const piggyBalance = getPiggyBalanceAtEndOfMonth(year, index);
    const txs = (appState.transactions || []).filter((t) => t.date && t.date.startsWith(prefix));
    const liquidBalance = txs.reduce(
      (sum, t) =>
        sum +
        (t.type === 'income' ? Number(t.amount) || 0 : t.type === 'expense' ? -(Number(t.amount) || 0) : 0),
      0
    );
    if (monthLogs.length || txs.length) hasAny = true;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="py-2">${months[index]}</td><td class="py-2 text-right font-semibold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${net >= 0 ? '+' : '-'} ${formatCurr(Math.abs(net))}</td><td class="py-2 text-right font-bold text-blue-400">${formatCurr(piggyBalance)}</td><td class="py-2 text-right font-bold text-gold-500">${formatCurr(liquidBalance)}</td>`;
    body.appendChild(tr);
  }
  if (!hasAny)
    body.innerHTML =
      '<tr><td colspan="4" class="py-4 text-center text-gray-500">Ainda não há movimentações registradas neste período.</td></tr>';
}
function initPiggyMonthFilter() {
  const now = new Date();
  document.getElementById('piggyMonthFilter').value = String(now.getMonth());
  const yearSelect = document.getElementById('piggyYearFilter');
  yearSelect.innerHTML = '';
  for (let y = now.getFullYear() - 5; y <= now.getFullYear() + 1; y++) {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = String(y);
    if (y === now.getFullYear()) opt.selected = true;
    yearSelect.appendChild(opt);
  }
}
function renderPiggyMonthly() {
  const monthEl = document.getElementById('piggyMonthFilter');
  const yearEl = document.getElementById('piggyYearFilter');
  if (!monthEl || !yearEl) return;
  const month = Number(monthEl.value),
    year = Number(yearEl.value);
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const logs = (appState.piggyLogs || [])
    .filter((l) => (l.date || '').startsWith(prefix))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const deposits = logs
    .filter((l) => l.type === 'deposit' || l.type === 'transfer_in')
    .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const withdrawals = logs
    .filter((l) => l.type === 'withdraw' || l.type === 'transfer_out')
    .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const isCurrent = new Date().getFullYear() === year && new Date().getMonth() === month;
  document.getElementById('piggyMonthlySummary').innerHTML = `
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Entradas nos cofrinhos</div><div class="text-lg font-bold text-emerald-400 mt-1">${formatCurr(deposits)}</div></div>
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Saídas dos cofrinhos</div><div class="text-lg font-bold text-rose-400 mt-1">${formatCurr(withdrawals)}</div></div>
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Status do mês</div><div class="text-sm font-bold ${isCurrent ? 'text-gold-500' : 'text-gray-400'} mt-2">${isCurrent ? 'Mês atual • aberto' : 'Mês fechado • somente consulta'}</div></div>`;
  const body = document.getElementById('piggyMonthlyBody');
  body.innerHTML = '';
  if (!logs.length) {
    body.innerHTML =
      '<tr><td colspan="4" class="py-4 text-center text-gray-500">Nenhuma movimentação neste mês.</td></tr>';
    return;
  }
  logs.forEach((l) => {
    const piggy = appState.piggybanks.find((p) => p.id === l.piggyId);
    const plus = l.type === 'deposit' || l.type === 'transfer_in';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="py-2">${esc(piggy ? piggy.name : 'Cofrinho removido')}</td><td class="py-2">${esc(l.desc || l.type)}</td><td class="py-2 text-gray-400">${formatDate(l.date)}</td><td class="py-2 text-right font-semibold ${plus ? 'text-emerald-400' : 'text-rose-400'}">${plus ? '+' : '-'} ${formatCurr(l.amount)}</td>`;
    body.appendChild(tr);
  });
}
function renderPiggybanks() {
  const grid = document.getElementById('piggyGrid');
  grid.innerHTML = '';
  if (appState.piggybanks.length === 0) {
    grid.innerHTML = `
<div class="col-span-full text-center py-12 bg-dark-card border border-dark-border rounded-2xl text-gray-500">
<i class="fa-solid fa-piggy-bank text-4xl mb-3 text-gray-600"></i>
<p>Nenhum cofrinho criado. Guarde dinheiro com segurança.</p>
</div>
`;
    return;
  }
  appState.piggybanks.forEach((p) => {
    const card = document.createElement('div');
    card.className =
      'piggy-refined bg-dark-card border border-dark-border rounded-2xl p-6 relative flex flex-col justify-between hover:border-gold-500/30 transition';
    const own = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.coverImage || '')
      ? p.coverImage
      : '';
    const photo =
      own ||
      (/emer/i.test(p.name)
        ? 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMxZTZmZDkiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTlmNmUiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3MCIgZmlsbD0idXJsKCNnKSIvPjxwYXRoIGQ9Ik0zMDAgMjJsNTggMjB2NDJjMCAzOC0yNiA2Mi01OCA3NC0zMi0xMi01OC0zNi01OC03NFY0MnoiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii44NSIvPjxwYXRoIGQ9Ik0yOTAgNjJoMjB2MThoMTh2MjBoLTE4djE4aC0yMHYtMThoLTE4VjgwaDE4eiIgZmlsbD0iI2U1NDg0ZCIvPjwvc3ZnPg=='
        : /sal[aá]ri/i.test(p.name)
          ? 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMwYjZiNGYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxNDU1ZjUiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3MCIgZmlsbD0idXJsKCNnKSIvPjxlbGxpcHNlIGN4PSIyMzUiIGN5PSIxNTAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIyMzUiIGN5PSIxMzQiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIyMzUiIGN5PSIxMTgiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxNTAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMzQiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMTgiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMDIiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSI4NiIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjE1MCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjEzNCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjExOCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjEwMiIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9Ijg2IiByeD0iMzAiIHJ5PSIxMCIgZmlsbD0iI2ZhY2MxNSIgc3Ryb2tlPSIjYTE2MjA3IiBzdHJva2Utd2lkdGg9IjMiLz48ZWxsaXBzZSBjeD0iMzY1IiBjeT0iNzAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzNjUiIGN5PSI1NCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9zdmc+'
          : 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiM0MzM4Y2EiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwYjdmZDAiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3MCIgZmlsbD0idXJsKCNnKSIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIxMiIgb3BhY2l0eT0iLjgiPjxjaXJjbGUgY3g9IjMwNSIgY3k9Ijg1IiByPSI2MiIvPjxjaXJjbGUgY3g9IjMwNSIgY3k9Ijg1IiByPSIzNCIvPjwvZz48Y2lyY2xlIGN4PSIzMDUiIGN5PSI4NSIgcj0iMTAiIGZpbGw9IiNiZWYyNjQiLz48L3N2Zz4=');
    card.innerHTML = `
<div class="piggy-content">
<div class="piggy-cover ${photo ? 'has-photo' : ''}">${photo ? `<img src="${photo}" alt="" class="piggy-cover-image">` : ''}
<div class="flex justify-between items-start mb-4">
<div class="w-12 h-12 rounded-xl bg-gold-500/10 text-gold-500 flex items-center justify-center text-2xl">
<i class="fa-solid ${p.icon || 'fa-piggy-bank'}"></i>
</div>
<div class="flex space-x-1">
<button onclick="editPiggy('${p.id}')" class="text-gray-500 hover:text-white p-1 text-xs"><i class="fa-solid fa-pen"></i></button>
<button onclick="deletePiggy('${p.id}')" class="text-gray-500 hover:text-rose-400 p-1 text-xs"><i class="fa-solid fa-trash"></i></button>
</div>
</div>
<h4 class="text-base font-bold text-white mb-1">${esc(p.name)}</h4>
${p.desc ? `<p class="text-xs text-gray-400 mb-2">${esc(p.desc)}</p>` : ''}
<div class="text-2xl font-bold text-gold-500 tracking-tight mb-3">${formatCurr(p.amount)}</div>
</div><div class="piggy-details">
${Number(p.target) > 0 ? `<div class="flex justify-between text-xs mb-1"><span class="text-gray-400">Progresso da meta</span><span class="text-emerald-400 font-semibold">${Math.min(100, Math.round((Number(p.amount || 0) / Number(p.target)) * 100))}%</span></div><div class="w-full bg-dark-border h-2 rounded-full overflow-hidden mb-2"><div class="bg-emerald-500 h-full" style="width:${Math.min(100, (Number(p.amount || 0) / Number(p.target)) * 100)}%"></div></div><div class="text-xs text-gray-400 mb-2"><div class="piggy-metrics"><div><small>Meta</small><strong>${formatCurr(p.target)}</strong></div><div><small>Falta</small><strong>${formatCurr(Math.max(0, Number(p.target) - Number(p.amount || 0)))}</strong></div></div></div>` : '<p class="text-xs text-gray-500 mb-2">Sem valor-alvo definido</p>'}
${p.deadline ? `<p class="text-[11px] text-gray-500 mb-2">Prazo: ${formatDate(p.deadline)}</p>` : ''}
</div></div>
<div class="space-y-2 pt-4 border-t border-dark-border/50">
<button onclick="openPiggyTxModal('${p.id}')" class="w-full bg-gold-500 hover:bg-gold-600 text-black font-semibold py-2 rounded-xl text-xs transition">
Movimentar / Transferir
</button>
<button onclick="openPiggyHistModal('${p.id}')" class="w-full bg-dark-bg hover:bg-dark-border text-gray-300 py-1.5 rounded-xl text-xs transition">
Ver Histórico
</button>
</div>
`;
    grid.appendChild(card);
  });
  renderPiggyMonthly();
}
function openPiggyModal(id = null) {
  document.getElementById('piggyForm').reset();
  resetPiggyPhoto(id);
  document.getElementById('piggyId').value = id || '';
  document.getElementById('piggyModalTitle').textContent = id
    ? 'Editar Cofrinho / Meta'
    : 'Novo Cofrinho / Meta';
  const initialLabel = document.getElementById('piggyInitialLabel');
  if (initialLabel) initialLabel.textContent = id ? 'Saldo Atual (R$)' : 'Saldo Inicial (R$)';
  if (id) {
    const p = appState.piggybanks.find((x) => x.id === id);
    if (p) {
      document.getElementById('piggyName').value = p.name;
      document.getElementById('piggyInitial').value = p.amount;
      document.getElementById('piggyTarget').value = p.target || '';
      document.getElementById('piggyDeadline').value = p.deadline || '';
      document.getElementById('piggyDesc').value = p.desc || '';
      document.getElementById('piggyIcon').value = p.icon;
    }
  }
  document.getElementById('piggyModal').classList.remove('hidden');
}
function closePiggyModal() {
  document.getElementById('piggyModal').classList.add('hidden');
}
function savePiggybank(e) {
  e.preventDefault();
  if (piggyPhotoBusy) return;
  const id = document.getElementById('piggyId').value;
  const name = document.getElementById('piggyName').value;
  const initial = parseFloat(document.getElementById('piggyInitial').value) || 0;
  const target = parseFloat(document.getElementById('piggyTarget').value) || 0;
  const deadline = document.getElementById('piggyDeadline').value;
  const desc = document.getElementById('piggyDesc').value.trim();
  const icon = document.getElementById('piggyIcon').value;
  if (id) {
    const p = appState.piggybanks.find((x) => x.id === id);
    if (p) {
      const previousAmount = Number(p.amount) || 0;
      const delta = initial - previousAmount;
      p.name = name;
      p.amount = initial;
      p.target = target;
      p.deadline = deadline;
      p.desc = desc;
      p.icon = icon;
      p.coverImage = piggyPhotoDraft;
      if (Math.abs(delta) > 0.009) {
        appState.piggyLogs = appState.piggyLogs || [];
        appState.piggyLogs.push({
          id: 'pl_' + uid(),
          piggyId: id,
          type: delta > 0 ? 'deposit' : 'withdraw',
          amount: Math.abs(delta),
          desc: 'Ajuste de saldo do cofrinho',
          date: localToday()
        });
      }
    }
  } else {
    const newId = 'p_' + uid();
    appState.piggybanks.push({
      id: newId,
      name,
      amount: initial,
      target,
      deadline,
      desc,
      icon,
      coverImage: piggyPhotoDraft
    });
    appState.piggyLogs = appState.piggyLogs || [];
    appState.piggyLogs.push({
      id: 'pl_' + uid(),
      piggyId: newId,
      type: 'deposit',
      amount: initial,
      desc: 'Aporte Inicial',
      date: localToday()
    });
  }
  saveData();
  closePiggyModal();
  renderPiggybanks();
  updateDashboard();
  showToast('Cofrinho salvo com sucesso!');
}
function editPiggy(id) {
  openPiggyModal(id);
}
async function deletePiggy(id) {
  if (
    await ffAsk('Deseja excluir este cofrinho? O valor guardado nele será apagado e NÃO volta para o saldo.')
  ) {
    appState.piggybanks = appState.piggybanks.filter((p) => p.id !== id);
    appState.piggyLogs = appState.piggyLogs.filter((l) => l.piggyId !== id);
    saveData();
    renderPiggybanks();
    updateDashboard();
    showToast('Cofrinho excluído.', 'error');
  }
}
function openPiggyTxModal(piggyId) {
  document.getElementById('piggyTxForm').reset();
  document.getElementById('piggyTxSourceId').value = piggyId;
  const targetSelect = document.getElementById('piggyTxTargetId');
  targetSelect.innerHTML = '';
  appState.piggybanks
    .filter((p) => p.id !== piggyId)
    .forEach((p) => {
      targetSelect.innerHTML += `<option value="${p.id}">${esc(p.name)} (${formatCurr(p.amount)})</option>`;
    });
  togglePiggyTxFields();
  document.getElementById('piggyTxModal').classList.remove('hidden');
}
function closePiggyTxModal() {
  document.getElementById('piggyTxModal').classList.add('hidden');
}
function togglePiggyTxFields() {
  const type = document.getElementById('piggyTxType').value;
  const targetGroup = document.getElementById('targetPiggyGroup');
  if (type === 'transfer') {
    targetGroup.classList.remove('hidden');
  } else {
    targetGroup.classList.add('hidden');
  }
}
function savePiggyTransaction(e) {
  e.preventDefault();
  const sourceId = document.getElementById('piggyTxSourceId').value;
  const type = document.getElementById('piggyTxType').value;
  const amount = r2(parseFloat(document.getElementById('piggyTxAmount').value));
  if (!(amount > 0)) {
    showToast('Informe um valor maior que zero.', 'error');
    return;
  }
  const desc = document.getElementById('piggyTxDesc').value || 'Movimentação';
  const selectedMonth = document.getElementById('piggyMonthFilter');
  const selectedYear = document.getElementById('piggyYearFilter');
  const now = new Date();
  const chosenMonth = selectedMonth ? Number(selectedMonth.value) : now.getMonth();
  const chosenYear = selectedYear ? Number(selectedYear.value) : now.getFullYear();
  const chosenDay = Math.min(now.getDate(), new Date(chosenYear, chosenMonth + 1, 0).getDate());
  const today = `${chosenYear}-${String(chosenMonth + 1).padStart(2, '0')}-${String(chosenDay).padStart(2, '0')}`;
  const source = appState.piggybanks.find((p) => p.id === sourceId);
  if (!source) return;
  if (type === 'deposit') {
    source.amount = r2(source.amount + amount);
    appState.piggyLogs.push({ id: uid(), piggyId: sourceId, type: 'deposit', amount, desc, date: today });
  } else if (type === 'withdraw') {
    if (source.amount < amount) {
      showToast('Saldo insuficiente neste cofrinho!', 'error');
      return;
    }
    source.amount = r2(source.amount - amount);
    appState.piggyLogs.push({ id: uid(), piggyId: sourceId, type: 'withdraw', amount, desc, date: today });
  } else if (type === 'transfer') {
    const targetId = document.getElementById('piggyTxTargetId').value;
    const target = appState.piggybanks.find((p) => p.id === targetId);
    if (!target || target.id === source.id) {
      showToast(
        target ? 'Escolha um cofrinho de destino diferente.' : 'Selecione um cofrinho de destino.',
        'error'
      );
      return;
    }
    if (source.amount < amount) {
      showToast('Saldo insuficiente para transferir!', 'error');
      return;
    }
    source.amount = r2(source.amount - amount);
    target.amount = r2(target.amount + amount);
    appState.piggyLogs.push({
      id: uid(),
      piggyId: sourceId,
      type: 'transfer_out',
      amount,
      desc: `Transf. para ${target.name}`,
      date: today
    });
    appState.piggyLogs.push({
      id: uid(),
      piggyId: targetId,
      type: 'transfer_in',
      amount,
      desc: `Transf. de ${source.name}`,
      date: today
    });
  }
  saveData();
  closePiggyTxModal();
  renderPiggybanks();
  updateDashboard();
  showToast('Movimentação concluída!');
}
function openPiggyHistModal(piggyId) {
  const p = appState.piggybanks.find((x) => x.id === piggyId);
  if (!p) return;
  document.getElementById('piggyHistTitle').textContent = `Histórico - ${p.name}`;
  const tbody = document.getElementById('piggyHistBody');
  tbody.innerHTML = '';
  const logs = appState.piggyLogs
    .filter((l) => l.piggyId === piggyId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  if (logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-4 text-center text-gray-500">Nenhum histórico registrado.</td></tr>`;
  } else {
    logs.forEach((l) => {
      const isPlus = l.type === 'deposit' || l.type === 'transfer_in';
      tbody.innerHTML += `
<tr>
<td class="py-2 text-gray-400">${formatDate(l.date)}</td>
<td class="py-2 uppercase text-[10px] font-bold ${isPlus ? 'text-emerald-400' : 'text-rose-400'}">${esc(piggyTypeLabel(l.type))}</td>
<td class="py-2 text-gray-200">${esc(l.desc)}</td>
<td class="py-2 text-right font-semibold ${isPlus ? 'text-emerald-400' : 'text-rose-400'}">
${isPlus ? '+' : '-'} ${formatCurr(l.amount)}
</td>
</tr>
`;
    });
  }
  document.getElementById('piggyHistModal').classList.remove('hidden');
}
function closePiggyHistModal() {
  document.getElementById('piggyHistModal').classList.add('hidden');
}
