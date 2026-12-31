const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

// Use the production modules with the Electron and webpack boundaries replaced.
function load(file, imports = {}) {
  const source = fs.readFileSync(path.join(__dirname, '../src', file + '.ts'), 'utf8')
  const js = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext, esModuleInterop: true,
  })
  const api = {}
  new Function('exports', 'require', js)(api, id => imports[id] ?? require(id))
  return api
}

module.exports = load
