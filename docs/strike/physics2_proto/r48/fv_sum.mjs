// r48 힘 대 빠르기: node fv_sum.mjs <json...> — 칼 · 방향 · 꼴 · 옆 값마다 배수 → vOpen(m/s) · t5(s) · F/vOpen(N·s/m) · mu0/dt
import { readFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) { const J = JSON.parse(readFileSync(f, 'utf8')); const G = new Map();
  for (const r of J.results) { const k = `${r.W} ${r.dir} ${r.mode === 'free' ? '(가)' : '(나)' + r.mh + 'kg ' + r.joint} side=${r.side} val=${r.val}N mu0/dt=${(r.mu0 * 120).toFixed(1)}`; (G.get(k) || G.set(k, []).get(k)).push(r); }
  for (const [k, rs] of G) console.log(k + '\n   ' + rs.map((r) => `${r.mult}x: v ${r.vOpen} t5 ${r.t5 ?? '-'} c ${r.vOpen ? (r.F / Math.abs(r.vOpen)).toFixed(1) : '-'}${r.end ? ' 닫힘' + r.end.split('@')[1] : ''}`).join(' | '));
}
