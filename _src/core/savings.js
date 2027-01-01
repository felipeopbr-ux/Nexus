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
  const today = localToday();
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
