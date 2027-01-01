const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { read } = require('../source-files.cjs');
const { accountLedgers, balanceAtMonthEnd } = vm.runInNewContext(
  read('_src/core/account-balances.js') + '\n({ accountLedgers, balanceAtMonthEnd })',
  { r2: (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100 }
);
test('Saldos atuais e fechamento de mês com transferências e cofrinho', () => {
  const accounts = [
    { id: 'a', initial: -10 },
    { id: 'b', initial: 100 }
  ];
  const tx = [
    { account: 'a', type: 'income', amount: 50, date: '2026-12-31' },
    { account: 'b', type: 'expense', amount: 25.25, date: '2027-01-01' },
    { account: '', type: 'income', amount: 10, date: '2026-12-31' }
  ];
  const transfers = [
    { from: 'b', to: 'a', amount: 15, date: '2026-12-31' },
    { from: 'a', to: 'pg:1', amount: 12, date: '2027-01-01' },
    { from: 'a', to: 'a', amount: 5, date: '2027-01-02' }
  ];
  const [a, b] = accountLedgers(accounts, tx, transfers);
  assert.equal(a.balance, 43);
  assert.equal(b.balance, 59.75);
  assert.equal(a.transfers.length, 3);
  assert.equal(balanceAtMonthEnd(a, '2026-12-31'), 55);
  assert.equal(balanceAtMonthEnd(b, '2026-12-31'), 85);
  tx[0].amount = 55;
  assert.equal(accountLedgers(accounts, tx, transfers)[0].balance, 48);
});
