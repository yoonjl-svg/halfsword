import { readFileSync } from 'node:fs';
const [f] = process.argv.slice(2); const X = JSON.parse(readFileSync(f)); const C = X.cols, I = (n) => C.indexOf(n);
for (const r of X.runs) { const tr = r.tr; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; if (p[0] !== t[0] - 1 || t[0] > 200) continue; const d = Math.abs(t[I('hT')] - p[I('hT')]); if (d > 0.1) console.log(r.seed, t[0], 'dhT', d.toFixed(3), p[I('phase')], '->', t[I('phase')], 'thW', p[I('thW')], t[I('thW')], 'cut', t[I('cut')], 'state', t[I('state')], 'L', t[I('L')]); } }
