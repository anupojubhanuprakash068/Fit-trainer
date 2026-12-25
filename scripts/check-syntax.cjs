// Parses every JS file (JSX-aware) with the TypeScript compiler. Catches syntax errors without a full build.
const ts = require(process.env.TS_PATH || 'typescript');
const fs = require('fs'), path = require('path');
let bad = 0, n = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) { if (!['node_modules', 'android', '.expo'].includes(e.name) || p.includes('modules')) walk(p); }
  else if (/\.js$/.test(e.name)) {
    n++;
    const r = ts.transpileModule(fs.readFileSync(p, 'utf8'), { reportDiagnostics: true, fileName: p, compilerOptions: { jsx: ts.JsxEmit.Preserve, allowJs: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    r.diagnostics.forEach((d) => { bad++; console.log(p + ': ' + ts.flattenDiagnosticMessageText(d.messageText, '\n')); });
  }
});
['src', 'App.js', 'index.js', 'plugins', 'modules', 'scripts', 'server'].forEach((x) => { const p = path.join(process.cwd(), x); if (!fs.existsSync(p)) return; fs.statSync(p).isDirectory() ? walk(p) : (n++, 0); });
console.log(`${n} files scanned, ${bad} syntax errors`);
process.exit(bad ? 1 : 0);
