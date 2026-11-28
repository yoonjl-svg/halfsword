// r45 런지 발 기다림(머묾발 — skill.js updateThrust lungeReq 로 tp.t = K.aim 에 붙잡힌 스텝) 길이와 빠른 줄 (읽기만)
//  node hold45.mjs <trace json> [사람 trace json]
import { readFileSync } from 'node:fs';
const DT = 1 / 120;
for (const tr of process.argv.slice(2)) {
  const T = JSON.parse(readFileSync(tr, 'utf8')).strokes.filter((r) => r.weapon === 'rapier');
  const bins = new Map(); const add = (k, fast) => { if (!bins.has(k)) bins.set(k, [0, 0]); const b = bins.get(k); b[0]++; if (fast) b[1]++; };
  const fin = new Map(); const addF = (k, fast) => { if (!fin.has(k)) fin.set(k, [0, 0]); const b = fin.get(k); b[0]++; if (fast) b[1]++; };
  let nFast = 0;
  for (const r of T) { const k0 = r.o - r.a; let kp = k0, vp = -1; for (let k = k0; k < Math.min(r.steps.length, r.end - r.a + 1); k++) if (r.steps[k]?.sp > vp) { vp = r.steps[k].sp; kp = k; }
    let h = 0; for (let k = k0; k <= kp; k++) if (r.steps[k]?.ph === '머묾발') h++;
    const fast = r.tipPk > 8; if (fast) nFast++;
    const hs = h * DT; const key = hs === 0 ? '0' : hs < 0.1 ? '<0.1' : hs < 0.2 ? '0.1-0.2' : hs < 0.4 ? '0.2-0.4' : '≥0.4'; add(key, fast);
    const why = r.steps[k0 - 1]?.why; addF(`${why === 'finish' ? 'finish' : 'other'} · ${hs >= 0.1 ? 'hold≥0.1' : 'hold<0.1'}`, fast); }
  console.log(`\n# ${tr} — 탭 ${T.length} 빠른 ${nFast}\n| 가장 빠름 앞 머묾발 (s) | 탭 | 빠른 | 몫 | 빠른 줄 가운데 몫 |\n|---|---|---|---|---|`);
  for (const k of ['0', '<0.1', '0.1-0.2', '0.2-0.4', '≥0.4']) { const b = bins.get(k); if (b) console.log(`| ${k} | ${b[0]} | ${b[1]} | ${((100 * b[1]) / b[0]).toFixed(1)} % | ${nFast ? ((100 * b[1]) / nFast).toFixed(1) : '-'} % |`); }
  console.log('\n| 까닭 · 머묾발 | 탭 | 빠른 | 몫 |\n|---|---|---|---|'); for (const [k, b] of [...fin].sort()) console.log(`| ${k} | ${b[0]} | ${b[1]} | ${((100 * b[1]) / b[0]).toFixed(1)} % |`);
}
