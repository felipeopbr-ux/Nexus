const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const acorn = require('acorn');
const postcss = require('postcss');
const order = require('./_src/order.json');
const check = process.argv.includes('--check');
const { read, source } = require('./source-files.cjs');
const { transformSync } = require('esbuild');
function emit(file, content) {
  if (fs.existsSync(path.join(__dirname, file)) && read(file) === content) return;
  if (check) throw Error(file + ' precisa ser atualizado com npm run build');
  fs.writeFileSync(path.join(__dirname, file), content);
}
// Recursos grandes só são requisitados ao abrir a ferramenta de PDF.
const deps = require('./package.json').dependencies;
for (const [pkg, short, files] of [
  [
    'pdfjs-dist',
    'pdfjs',
    [
      ['legacy/build/pdf.min.mjs', 'pdf', 'mjs'],
      ['legacy/build/pdf.worker.min.mjs', 'pdf-worker', 'mjs']
    ]
  ],
  ['jspdf', 'jspdf', [['dist/jspdf.umd.min.js', 'jspdf', 'js']]],
  ['html2canvas', 'html2canvas', [['dist/html2canvas.min.js', 'html2canvas', 'js']]]
]) {
  const root = 'node_modules/' + pkg + '/';
  emit('assets/' + short + '-LICENSE.txt', read(root + 'LICENSE'));
  for (const [from, name, ext] of files) {
    const destination = 'assets/' + name + '-' + deps[pkg] + '.' + ext;
    if (
      !['statement', 'pdf'].some((n) =>
        read(n === 'statement' ? '_src/core/statement.js' : '_src/features/pdf.js').includes(destination)
      )
    )
      throw Error('Atualize a referência de ' + name);
    emit(destination, read(root + from));
  }
}
if (!read('supabase.js').includes(read('node_modules/@supabase/supabase-js/dist/umd/supabase.js').trim()))
  throw Error('Versão divergente do Supabase');
for (const [file, parts] of Object.entries(order)) {
  const script = file.endsWith('.js');
  const out = parts.map((entry) => source(entry).trim()).join(script ? '\n;\n' : '\n') + '\n';
  if (script) acorn.parse(out, { ecmaVersion: 'latest' });
  else postcss.parse(out, { from: file });
  const result = transformSync(out, {
    loader: script ? 'js' : 'css',
    minifyWhitespace: true,
    legalComments: 'inline',
    lineLimit: script ? 160 : 0,
    charset: 'utf8',
    sourcefile: file,
    logLevel: 'silent'
  });
  if (result.warnings.length) throw Error(JSON.stringify(result.warnings));
  emit(file, result.code);
}
let html = read('index.html');
for (const name of [...Object.keys(order), 'nexus.css', 'nexus.js', 'supabase.js']) {
  const hash = createHash('sha256').update(read(name)).digest('hex').slice(0, 12);
  const tag = new RegExp('"\\./' + name.replace('.', '\\.') + '(?:\\?v=[a-f0-9]+)?"');
  if (!tag.test(html)) throw Error('Referência ausente: ' + name);
  html = html.replace(tag, '"./' + name + '?v=' + hash + '"');
}
emit('index.html', html);
