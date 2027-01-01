const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { Linter } = require('eslint');
const lint = new Linter();
const config = require('../_src/order.json');
// Todo módulo precisa entrar uma única vez no pacote publicado.
const modules = fs
  .readdirSync(path.join(__dirname, '../_src'), { recursive: true })
  .filter((file) => /[.](js|css)$/.test(file))
  .map((file) => '_src/' + file.split(path.sep).join('/'));
assert.deepEqual(
  Object.values(config).flat(2).sort(),
  modules.sort(),
  'Confira os módulos em _src/order.json'
);
const rules = Object.fromEntries(
  'no-unreachable no-unreachable-loop no-constant-binary-expression no-self-compare no-unsafe-negation no-const-assign no-unused-expressions no-dupe-keys no-dupe-args no-dupe-else-if no-duplicate-case no-redeclare no-self-assign no-constant-condition no-fallthrough no-unsafe-finally no-async-promise-executor no-invalid-regexp no-obj-calls no-unsafe-optional-chaining no-cond-assign no-eval no-new-func'
    .split(' ')
    .map((k) => [k, 'error'])
);
const { read, source: moduleSource } = require('../source-files.cjs');
const scripts = [...config['core.js'], ...config['features.js'], 'nexus.js'];
const languageOptions = { sourceType: 'script', ecmaVersion: 'latest' };
for (const f of [...scripts, 'sw.js']) {
  const reports = lint.verify(moduleSource(f), {
    languageOptions,
    rules: { ...rules, 'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }] }
  });
  assert.deepEqual(
    reports.map((m) => [f, m.line, m.message]),
    []
  );
}
const page = read('index.html');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const source = [...inline, ...scripts.map(moduleSource)].join('\n;\n');
const globals = { ...require('globals').browser };
for (const match of source.matchAll(/\bwindow\.(\w+)\s*=(?!=)/g)) globals[match[1]] = 'readonly';
const reports = lint.verify(source, {
  languageOptions: { ...languageOptions, globals },
  rules: { 'no-undef': 'error' }
});
assert.deepEqual(
  reports.map((m) => m.message),
  []
);
assert(!/\b(localStorage|sessionStorage)\b/.test(source), 'Revisar persistência ou credenciais no cliente');
assert(
  !/sb_secret_|service_role|BEGIN (RSA |EC )?PRIVATE KEY/.test(source),
  'Revisar persistência ou credenciais no cliente'
);
for (const f of ['nexus.css', 'base.css', 'views.css']) require('postcss').parse(read(f), { from: f });
for (const icon of JSON.parse(read('manifest.webmanifest')).icons) assert(fs.existsSync(icon.src));
console.log('Análise estática OK');
