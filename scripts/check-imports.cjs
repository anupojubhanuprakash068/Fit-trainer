// Verifies relative imports resolve and named imports are actually exported.
const fs = require('fs'), path = require('path');
const files = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); e.isDirectory() ? (e.name !== 'node_modules' && e.name !== 'android' && walk(p)) : /\.js$/.test(e.name) && files.push(p); });
['src', 'modules'].forEach((d) => walk(d)); files.push('App.js', 'index.js');
const resolve = (from, spec) => { const b = path.resolve(path.dirname(from), spec); return [b + '.js', path.join(b, 'index.js'), b].find((x) => fs.existsSync(x) && fs.statSync(x).isFile()); };
const exportsOf = (f) => { const s = fs.readFileSync(f, 'utf8'); const set = new Set(); let m;
  const r1 = /export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z0-9_$]+)/g; while ((m = r1.exec(s))) set.add(m[1]);
  const r2 = /export\s*\{([^}]+)\}/g; while ((m = r2.exec(s))) m[1].split(',').forEach((x) => set.add(x.trim().split(/\s+as\s+/).pop()));
  if (/export\s+default/.test(s)) set.add('default'); return set; };
let bad = 0;
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8'); const re = /import\s+([^'"]*?)\s+from\s+['"](\.[^'"]+)['"]/g; let m;
  while ((m = re.exec(s))) {
    const t = resolve(f, m[2]); if (!t) { console.log(`${f}: cannot resolve ${m[2]}`); bad++; continue; }
    const ex = exportsOf(t); const clause = m[1];
    const def = clause.match(/^([A-Za-z0-9_$]+)\s*(,|$)/); if (def && !ex.has('default')) { console.log(`${f}: ${m[2]} has no default export`); bad++; }
    const named = clause.match(/\{([^}]+)\}/); if (named) named[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => { if (!ex.has(n)) { console.log(`${f}: '${n}' not exported by ${m[2]}`); bad++; } });
  }
}
console.log(`${files.length} files, ${bad} import problems`); process.exit(bad ? 1 : 0);
