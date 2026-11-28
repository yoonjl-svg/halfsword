// r48 rig 결과 묶기: node sum_rig.mjs <t14.json>  — 방향 · 칼 · 꼴마다 0.8 배 / 1.2 배 거리 (부위 · 안 길이를 넘어 가장 작은 값 ~ 가장 큰 값 · mm)
import { readFileSync } from 'node:fs';
const J = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const mm = (x) => (x == null ? '-' : (x * 1000).toFixed(1));
const key = (r) => `${r.dir}\t${r.W}\t${r.mode === 'free' ? '(가)' : `(나) ${r.mh}kg ${r.joint}`}`;
const G = new Map();
for (const r of J.results) { if (r.fail) continue; const k = key(r); if (!G.has(k)) G.set(k, {}); const g = G.get(k); (g[r.mult] ||= []).push(r); }
console.log('dir\tW\tmode\t0.5x\t0.8x(min~max mm)\t1.2x\t2x\tT14(0.8x<=5mm & 1.2x>5mm)\tcap side/out/fric/cut(0.8x)\tclosed@0.8x');
for (const [k, g] of G) {
  const rng = (m) => { const a = (g[m] || []).map((r) => Math.abs(r.dist)); return a.length ? `${mm(Math.min(...a))}~${mm(Math.max(...a))}` : '-'; };
  const p08 = (g[0.8] || []).every((r) => Math.abs(r.dist) <= 0.005), p12 = (g[1.2] || []).every((r) => Math.abs(r.dist) > 0.005);
  const cap = ['side', 'out', 'fric', 'cut'].map((b) => { let s = 0, c = 0; for (const r of g[0.8] || []) { const x = r.br?.[b]; if (x) { s += x.steps; c += x.cappedFrac * x.steps; } } return s ? (c / s).toFixed(2) : '-'; }).join('/');
  const closed = (g[0.8] || []).filter((r) => r.end).length + '/' + (g[0.8] || []).length;
  console.log(`${k}\t${rng(0.5)}\t${rng(0.8)}\t${rng(1.2)}\t${rng(2)}\t${p08 && p12 ? '넘음' : '못 넘음'}\t${cap}\t${closed}`);
}
// 꺾이는 꼴인가 비례 꼴인가: 0.5 · 0.8 배의 빠르기 ÷ 힘 → c = F / v (N·s/m) 와 mu0 / dt
console.log('\n--- c = F / vOpen (힘 < 값) vs mu0/dt ---');
const DT = 1 / 120;
for (const [k, g] of G) {
  const rows = [...(g[0.5] || []), ...(g[0.8] || [])].filter((r) => r.vOpen && Math.abs(r.vOpen) > 1e-6);
  if (!rows.length) continue;
  const cs = rows.map((r) => r.F / Math.abs(r.vOpen)), ms = rows.map((r) => r.mu0 / DT);
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  console.log(`${k}\tc 가운데 ${med(cs).toFixed(1)} (${Math.min(...cs).toFixed(1)}~${Math.max(...cs).toFixed(1)})\tmu0/dt 가운데 ${med(ms).toFixed(1)}`);
}
