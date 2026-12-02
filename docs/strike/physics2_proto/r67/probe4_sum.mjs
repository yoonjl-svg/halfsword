import { readFileSync, readdirSync } from 'node:fs';
const g = {};
for (const f of readdirSync('.').filter((x) => /^p4_.*\.txt$/.test(x))) {
  const m = f.match(/^p4_(lead_b|lead_125|repo)_([a-z]+)_/); if (!m) continue;
  for (const l of readFileSync(f, 'utf8').split('\n')) { if (!l.startsWith('{')) continue; const j = JSON.parse(l); const k = m[1] + ' ' + m[2]; (g[k] ??= { f: 0, n: 0, vt: 0, c: 0 }); g[k].f += j.falls; g[k].n += j.n; g[k].vt += j.vTop; g[k].c++; }
}
for (const [k, v] of Object.entries(g).sort()) console.log(k.padEnd(22), `${v.f}/${v.n}`, 'vTop', (v.vt / v.c).toFixed(2));
