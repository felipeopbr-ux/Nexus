function balanceFromMovements(a, transactions, transfers) {
  let b = Number(a.initial) || 0;
  transactions.forEach((t) => {
    if (t.account === a.id) b += t.type === 'income' ? t.amount : -t.amount;
  });
  transfers.forEach((f) => {
    if (f.to === a.id) b += f.amount;
    if (f.from === a.id) b -= f.amount;
  });
  return r2(b);
}

function accBalance(account) {
  return balanceFromMovements(account, appState.transactions, appState.transfers || []);
}

// Índice temporário por atualização. Preserva a ordem das operações e o arredondamento de cada conta.
function accountLedgers(accounts, transactions, transfers) {
  const byId = new Map(accounts.map(({ id }) => [id, { transactions: [], transfers: [] }]));
  for (const tx of transactions) byId.get(tx.account)?.transactions.push(tx);
  for (const transfer of transfers) {
    byId.get(transfer.from)?.transfers.push(transfer);
    if (transfer.to !== transfer.from) byId.get(transfer.to)?.transfers.push(transfer);
  }
  return accounts.map((account) => {
    const { transactions, transfers } = byId.get(account.id);
    return {
      account,
      transactions,
      transfers,
      balance: balanceFromMovements(account, transactions, transfers)
    };
  });
}

function balanceAtMonthEnd(ledger, endISO) {
  const { account: a, transactions, transfers } = ledger;
  let b = ledger.balance;
  transactions.forEach((t) => {
    if (t.account === a.id && t.date > endISO) b -= t.type === 'income' ? t.amount : -t.amount;
  });
  transfers.forEach((f) => {
    if (f.date > endISO) {
      if (f.to === a.id) b -= f.amount;
      if (f.from === a.id) b += f.amount;
    }
  });
  return b;
}
