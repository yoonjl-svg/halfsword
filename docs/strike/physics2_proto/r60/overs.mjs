import { readFileSync } from 'node:fs';
const [f] = process.argv.slice(2); const X = JSON.parse(readFileSync(f)); const C = X.cols, I = (n) => C.indexOf(n);
const H = {}; let rs = [];
for (const r of X.runs) { if (r.hitK == null) continue; const hi = (r.cfRel ?? 0) + 96; for (const t of r.tr) { if (t[0] < 1 || t[0] > hi || !(t[I('tauSh')] > 100)) continue; const out = r.outK; const ph = out == null ? 'noout' : t[0] < out ? 'in' : t[0] < out + 22 ? 'out0-22' : 'out22+'; const k = `${ph}/${t[I('phase')]}`; H[k] = (H[k] || 0) + 1; }
  rs.push(...r.strikes.filter((s) => r.outK != null && s.k > r.hitK + r.outK && s.k <= r.hitK + r.outK + 24).map((s) => (s.r ? 'R' : '-') + (s.passing ? 'p' : 'b'))); }
console.log(f, JSON.stringify(H), 'restrikes', JSON.stringify(rs.reduce((a, x) => ((a[x] = (a[x] || 0) + 1), a), {})));
