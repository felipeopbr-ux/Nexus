const fs = require('node:fs');
const path = require('node:path');
function read(name) {
  return fs.readFileSync(path.join(__dirname, name), 'utf8').replaceAll('\r\n', '\n');
}
// Arrays share a private scope. Both ESLint and the release build see the same code.
function source(entry) {
  if (!Array.isArray(entry)) return read(entry);
  const body = entry.map((name) => '/* ' + name + ' */\n' + read(name).trim()).join('\n;\n');
  return "(function () {\n'use strict';\n" + body + '\n})();';
}
module.exports = { read, source };
