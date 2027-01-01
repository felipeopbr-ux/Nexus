const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { read } = require('../source-files.cjs');

function fixture() {
  let now = 0;
  const calls = [];
  const env = vm.createContext({
    Date: { now: () => now },
    fetch: async (url) => {
      calls.push(url);
      return { ok: !url.includes('/offline/'), status: 503, json: async () => [[now, 1, 2, 1, 2]] };
    }
  });
  vm.runInContext(read('_src/features/wealth/price-series.js'), env);
  return { load: env.ohlc, calls, advance: (ms) => (now += ms) };
}

test('Pedidos simultâneos compartilham uma consulta e expiram em dois minutos', async () => {
  const { load, calls, advance } = fixture();
  await Promise.all([load('a', 7), load('a', 7)]);
  advance(119999);
  await load('a', 7);
  assert.equal(calls.length, 1);
  advance(1);
  await load('a', 7);
  await load('a', 30);
  assert.equal(calls.length, 3);
});
test('O limite de seis séries descarta a mais antiga', async () => {
  const { load, calls } = fixture();
  for (let n = 0; n < 7; n++) await load(n, 7);
  await load(6, 7);
  assert.equal(calls.length, 7);
  await load(0, 7);
  assert.equal(calls.length, 8);
});
test('Falhas de rede permitem nova tentativa', async () => {
  const { load, calls } = fixture();
  for (let i = 0; i < 2; i++) await assert.rejects(load('offline', 7), /503/);
  assert.equal(calls.length, 2);
});
