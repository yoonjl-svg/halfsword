// 반박 재기 (읽기만): branch45 와 같은 갈래 셈을 반쪽 판(4001-4020 / 4021-4040)으로 · 갈래 순서 · B 문턱 바꿈 · 정확 검정
//  node split.mjs <trace json> [<trace json> ...]
import { readFileSync } from 'node:fs';
const DT = 1 / 120;
function lf(n) { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; }
function fisher(a, b, c, d) { // 두 쪽 정확 검정 (2x2: [a b; c d])
  const n = a + b + c + d, r1 = a + b, c1 = a + c;
  const p = (x) => Math.exp(lf(r1) + lf(n - r1) + lf(c1) + lf(n - c1) - lf(n) - lf(x) - lf(r1 - x) - lf(c1 - x) - lf(n - r1 - c1 + x));
  const p0 = p(a); let s = 0;
  for (let x = Math.max(0, c1 - (n - r1)); x <= Math.min(r1, c1); x++) { const q = p(x); if (q <= p0 * (1 + 1e-9)) s += q; }
  return s;
}
function rows(tr) {
  const T = JSON.parse(readFileSync(tr, 'utf8')).strokes.filter((r) => r.weapon === 'rapier');
  return T.map((r) => {
    const S = r.steps, k0 = r.o - r.a, pre = S[k0 - 1] ?? S[k0];
    let kp = k0, vp = -1; for (let k = k0; k < Math.min(S.length, r.end - r.a + 1); k++) if (S[k]?.sp > vp) { vp = S[k].sp; kp = k; }
    let h = 0; for (let k = k0; k <= kp; k++) if (S[k]?.ph === '머묾발') h++;
    const sw = S.slice(Math.max(0, k0 - 72), k0).some((s) => s.swing);
    return { seed: r.seed, fast: r.tipPk > 8, hit: !!r.hit, X: !pre, fin: pre?.why === 'finish', hold: h * DT, sw, aim: pre?.aimLine ?? 0 };
  });
}
const cls = (x, order, bth = 0.1) => { if (x.X) return 'X'; for (const g of order) { if (g === 'A' && x.fin) return 'A'; if (g === 'B' && x.hold >= bth) return 'B'; if (g === 'C' && x.sw) return 'C'; if (g === 'D' && x.aim >= 20) return 'D'; } return 'E'; };
const tab = (R, order, bth) => { const o = {}; for (const g of ['X', 'A', 'B', 'C', 'D', 'E']) o[g] = [0, 0]; for (const x of R) { const g = cls(x, order, bth); o[g][0]++; if (x.fast) o[g][1]++; } return o; };
const fmt = (o) => Object.entries(o).map(([g, [n, f]]) => `${g} ${f}/${n}`).join(' · ');
const all = {};
for (const tr of process.argv.slice(2)) {
  const R = rows(tr); const tag = tr.replace(/.*trace_/, '').replace('.json', ''); all[tag] = R;
  const h1 = R.filter((x) => x.seed <= 4020), h2 = R.filter((x) => x.seed > 4020);
  const nf = (A) => A.filter((x) => x.fast).length;
  console.log(`## ${tag}: 모두 ${nf(R)}/${R.length} (${(100 * nf(R) / R.length).toFixed(1)} %) · 앞 ${nf(h1)}/${h1.length} (${(100 * nf(h1) / h1.length).toFixed(1)}) · 뒤 ${nf(h2)}/${h2.length} (${(100 * nf(h2) / h2.length).toFixed(1)})`);
  console.log(`  ABCD 모두: ${fmt(tab(R, 'ABCD'))}`);
  console.log(`  ABCD 앞:   ${fmt(tab(h1, 'ABCD'))}`);
  console.log(`  ABCD 뒤:   ${fmt(tab(h2, 'ABCD'))}`);
  console.log(`  BACD 모두: ${fmt(tab(R, 'BACD'))}`);
  console.log(`  CBAD 모두: ${fmt(tab(R, 'CBAD'))}`);
  console.log(`  B 문턱 0.2: ${fmt(tab(R, 'ABCD', 0.2))} · 0.05: ${fmt(tab(R, 'ABCD', 0.05))}`);
  const ab = R.filter((x) => x.fin && x.hold >= 0.1), ac = R.filter((x) => x.fin && x.sw), bc = R.filter((x) => !x.fin && x.hold >= 0.1 && x.sw);
  console.log(`  겹침: A∩B ${nf(ab)}/${ab.length} · A∩C ${nf(ac)}/${ac.length} · B∩C(A 밖) ${nf(bc)}/${bc.length}`);
}
const cmp = (t1, t2, g, half) => { const f = (R) => (half === 1 ? R.filter((x) => x.seed <= 4020) : half === 2 ? R.filter((x) => x.seed > 4020) : R);
  const a = tab(f(all[t1]), 'ABCD'), b = tab(f(all[t2]), 'ABCD');
  const [n1, f1] = g === '*' ? [f(all[t1]).length, f(all[t1]).filter((x) => x.fast).length] : a[g];
  const [n2, f2] = g === '*' ? [f(all[t2]).length, f(all[t2]).filter((x) => x.fast).length] : b[g];
  return `${t1}→${t2} ${g} ${['모두', '앞', '뒤'][half]}: ${f1}/${n1} → ${f2}/${n2} · p=${fisher(f1, n1 - f1, f2, n2 - f2).toFixed(3)}`; };
const P = [['new', 'e1', 'A'], ['new', 'e4', 'C'], ['new', 'e6', 'C'], ['new', 'e6', 'A'], ['new', 'e1', '*'], ['new', 'e4', '*'], ['new', 'e6', '*']];
console.log('## 견줌 (두 쪽 정확 검정)');
for (const [a, b, g] of P) if (all[a] && all[b]) for (const h of [0, 1, 2]) console.log('  ' + cmp(a, b, g, h));
