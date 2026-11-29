import { readFileSync } from 'node:fs';
const O = process.argv[2];
const med = (a) => { const b = [...a].sort((x, y) => x - y); if (!b.length) return NaN; const m = (b.length - 1) / 2; return (b[Math.floor(m)] + b[Math.ceil(m)]) / 2; };
function sum(R) {
  const tech = {}; let stab = 0, sev = 0;
  for (const r of R) for (const a of r.atks) { if (!a.strike) continue; const t = (tech[a.name] ??= { s: 0, hit: 0, stab: 0, sev: 0 }); t.s++; if (a.hit) t.hit++; t.stab += a.stab; t.sev += a.sev; stab += a.stab; sev += a.sev; }
  for (const t of Object.values(tech)) t.sev = +t.sev.toFixed(2);
  const ends = R.map((r) => r.end ?? 30);
  return { n: R.length, win: R.filter((r) => r.win).length, lose: R.filter((r) => r.lose).length, both: R.filter((r) => r.both).length, draw: R.filter((r) => r.end == null).length,
    dealt: +R.reduce((a, r) => a + r.dealt, 0).toFixed(2), taken: +R.reduce((a, r) => a + r.taken, 0).toFixed(2), stab, stabSev: +sev.toFixed(2), lenMed: med(ends), lenMean: +(ends.reduce((a, b) => a + b, 0) / ends.length).toFixed(1), tech };
}
for (const c of ['m08', 'm10']) { const A = JSON.parse(readFileSync(`${O}/ai_${c}_1.json`)), B = JSON.parse(readFileSync(`${O}/ai_${c}_13.json`));
  for (const [k, R] of [['all', [...A, ...B]], ['g1', A], ['g13', B]]) { const s = sum(R); const tech = s.tech; delete s.tech; console.log(c, k, JSON.stringify(s)); if (k === 'all') console.log('  tech', JSON.stringify(tech)); } }
