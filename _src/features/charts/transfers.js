window.acGo = function (transfer = false) {
  if ($('tab-accounts').classList.contains('hidden')) switchTab('accounts');
  const field = (transfer && $('tfFrom')) || $('acName');
  if (!field) return;
  const tools = field.closest('details');
  if (tools) tools.open = true;
  field.focus({ preventScroll: true });
  field.closest('.ac-panel').scrollIntoView({ block: 'center', behavior: 'instant' });
  if (transfer && !$('tfFrom')) showToast('Cadastre dois destinos antes de transferir.', 'error');
};
window.addTransfer = function () {
  const g = (i) => $(i).value,
    amount = r2(parseFloat(g('tfAmt'))),
    from = g('tfFrom'),
    to = g('tfTo'),
    date = g('tfDate') || localToday(),
    desc = g('tfDesc').trim();
  if (!(amount > 0) || !from || !to || from === to)
    return showToast('Escolha dois destinos diferentes e um valor.', 'error');
  const pf = from.startsWith('pg:'),
    pt = to.startsWith('pg:');
  if (pf && pt) return showToast('Para mover entre cofrinhos, use a aba Cofrinhos.', 'error');
  const rec = { id: uid(), from, to, amount, date, desc };
  if (pf || pt) {
    const pid = pf ? from : to,
      p = appState.piggybanks.find((x) => 'pg:' + x.id === pid);
    if (!p) return showToast('Cofrinho não encontrado.', 'error');
    const acc = appState.accounts.find((a) => a.id === (pf ? to : from));
    if (pf && (Number(p.amount) || 0) < amount - 0.001)
      return showToast('Saldo insuficiente neste cofrinho!', 'error');
    const log = {
      id: 'pl_' + uid(),
      piggyId: p.id,
      type: pf ? 'withdraw' : 'deposit',
      amount,
      desc:
        (pf ? 'Transferência para ' : 'Transferência de ') +
        (acc ? acc.name : 'conta') +
        (desc ? ' · ' + desc : ''),
      date
    };
    p.amount = r2((Number(p.amount) || 0) + (pf ? -amount : amount));
    appState.piggyLogs = appState.piggyLogs || [];
    appState.piggyLogs.push(log);
    rec.logId = log.id;
  }
  appState.transfers.push(rec);
  saveData();
  updateDashboard();
  renderAccounts();
  showToast('Transferência registrada!');
};
window.delTransfer = function (id) {
  const f = appState.transfers.find((x) => x.id === id);
  if (!f) return;
  const pf = String(f.from).startsWith('pg:'),
    pt = String(f.to).startsWith('pg:');
  if (pf || pt) {
    const p = appState.piggybanks.find((x) => 'pg:' + x.id === (pf ? f.from : f.to));
    if (p) {
      const delta = pf ? f.amount : -f.amount;
      if ((Number(p.amount) || 0) + delta < -0.001)
        return showToast('Não dá para desfazer: o cofrinho ficaria negativo.', 'error');
      p.amount = r2((Number(p.amount) || 0) + delta);
    }
    if (f.logId) appState.piggyLogs = (appState.piggyLogs || []).filter((l) => l.id !== f.logId);
  }
  appState.transfers = appState.transfers.filter((x) => x.id !== id);
  saveData();
  updateDashboard();
  renderAccounts();
  showToast('Transferência desfeita.');
};
