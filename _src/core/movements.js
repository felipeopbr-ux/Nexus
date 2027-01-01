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
