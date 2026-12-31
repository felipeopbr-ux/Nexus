function accOpts(sel) {
  return (
    '<option value="">Sem conta</option>' +
    (appState.accounts || [])
      .map((a) => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`)
      .join('')
  );
}
function accBalance(a) {
  let b = Number(a.initial) || 0;
  appState.transactions.forEach((t) => {
    if (t.account === a.id) b += t.type === 'income' ? t.amount : -t.amount;
  });
  (appState.transfers || []).forEach((f) => {
    if (f.to === a.id) b += f.amount;
    if (f.from === a.id) b -= f.amount;
  });
  return r2(b);
}
function fillAccSelects() {
  ['incAccount', 'expAccount', 'piggyTxAccount'].forEach((i) => {
    const e = document.getElementById(i);
    if (e) {
      const v = e.value;
      e.innerHTML = accOpts(v);
      e.value = v;
    }
  });
}
function addAccount() {
  const name = document.getElementById('acName').value.trim();
  if (!name) return showToast('Informe o nome do banco.', 'error');
  appState.accounts.push({
    id: uid(),
    name,
    initial: parseBR(document.getElementById('acInit').value) || 0,
    color: document.getElementById('acColor').value
  });
  saveData();
  fillAccSelects();
  renderAccounts();
  showToast('Conta adicionada!');
}
function parseBR(v) {
  let t = String(v ?? '').replace(/[R$\s]/g, '');
  if (!t) return NaN;
  const neg = t.startsWith('-') || /^\(.*\)$/.test(t);
  t = t.replace(/[-()]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return isFinite(n) ? (neg ? -n : n) : NaN;
}
function adjustAccount(i) {
  const a = appState.accounts[i];
  closeTxEdit();
  const m = document.createElement('div');
  m.id = 'txEditModal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
  m.innerHTML = `<div class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><div class="flex items-center gap-3">${logoHTML(a)}<h3 class="font-bold text-white">Ajustar saldo: ${esc(a.name)}</h3></div><p class="text-xs text-gray-400">Informe o saldo que aparece hoje no app do banco. O app calcula a diferença e corrige.</p><input id="adjVal" inputmode="decimal" placeholder="Ex: 1.234,56" value="${accBalance(a).toFixed(2).replace('.', ',')}" class="${IN}"><p id="adjHint" class="text-[11px] text-gray-500">Saldo atual no app: ${formatCurr(accBalance(a))}</p><div class="flex justify-end gap-2"><button onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="adjOk" class="${BTN}">Salvar saldo</button></div></div>`;
  document.body.appendChild(m);
  const inp = document.getElementById('adjVal');
  inp.focus();
  inp.select();
  inp.oninput = () => {
    const n = parseBR(inp.value);
    document.getElementById('adjHint').textContent = isFinite(n)
      ? 'Ficará: ' + formatCurr(n)
      : 'Valor inválido';
  };
  const save = () => {
    const n = parseBR(inp.value);
    if (!isFinite(n)) return showToast('Valor inválido.', 'error');
    a.initial = (Number(a.initial) || 0) + (n - accBalance(a));
    saveData();
    closeTxEdit();
    renderAccounts();
    updateDashboard();
    showToast('Saldo ajustado!');
  };
  document.getElementById('adjOk').onclick = save;
  inp.onkeydown = (e) => {
    if (e.key === 'Enter') save();
  };
}
async function delAccount(i) {
  const a = appState.accounts[i];
  if (!(await ffAsk(`Excluir "${a.name}"? Os lançamentos ficam, mas sem conta.`))) return;
  appState.transactions.forEach((t) => {
    if (t.account === a.id) delete t.account;
  });
  appState.transfers = appState.transfers.filter((f) => f.from !== a.id && f.to !== a.id);
  appState.accounts.splice(i, 1);
  saveData();
  fillAccSelects();
  renderAccounts();
}
function assignAll() {
  const id = document.getElementById('asgAcc').value;
  if (!id) return;
  const a = appState.accounts.find((x) => x.id === id);
  let net = 0,
    n = 0;
  appState.transactions.forEach((t) => {
    if (!t.account) {
      t.account = id;
      net += t.type === 'income' ? t.amount : -t.amount;
      n++;
    }
  });
  if (a) a.initial = (Number(a.initial) || 0) - net;
  saveData();
  renderAccounts();
  updateDashboard();
  showToast(`${n} lançamentos atribuídos. O saldo da conta não mudou.`);
}
function initAccounts() {
  appState.accounts = appState.accounts || [];
  appState.transfers = appState.transfers || [];
  document
    .querySelector('nav')
    .insertAdjacentHTML(
      'beforeend',
      `<button onclick="switchTab('accounts')" id="nav-accounts" class="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200"><i class="fa-solid fa-building-columns w-5 text-center"></i><span>Minhas Contas</span></button>`
    );
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<section id="tab-accounts" class="tab-content hidden space-y-6"><div id="accBody" class="space-y-6"></div></section>'
    );
  const lab = (t) => `<label class="block text-xs text-gray-400 mb-1.5">${t}</label>`;
  [
    ['incCategory', 'incAccount'],
    ['expMethod', 'expAccount']
  ].forEach(([ref, id]) =>
    document
      .getElementById(ref)
      .closest('div')
      .insertAdjacentHTML(
        'afterend',
        `<div>${lab('Conta')}<select id="${id}" aria-label="Conta" class="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none">${accOpts()}</select></div>`
      )
  );
}
