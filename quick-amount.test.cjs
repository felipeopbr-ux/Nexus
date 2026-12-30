const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname + '/_src/core/editor.js', 'utf8');
const source = html.match(/^function quickAmount\(input\) \{[\s\S]*?^}/m)[0];
const amount = vm.runInNewContext('(' + source + ')');
for (const [input, expected] of [
  ['12,50 + 8,25', 20.75],
  ['R$ 1.234,56', 1234.56],
  ['0,10+0,20', 0.3],
  ['2x(12.5 - 2,50)', 20],
  ['1+2*3', 7],
  ['1/3', 0.33],
  ['13,25', 13.25],
  ['0,01', 0.01],
  ['1,01/2', 0.51]
])
  assert.equal(amount(input), expected, input);
for (const input of ['', '0', '-2', '1/0', '1 2', '1,2,3', '1.234', '2+', '(2', '1e3', '1,999'])
  assert.ok(Number.isNaN(amount(input)), input);
