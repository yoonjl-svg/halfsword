// 제 시간 + 아래로 부른 비-게임 시간(엔진 묶음 · 수학 묶음 · GC 제외)을 가장 가까운 게임 함수에 붙여 모음 (재기만)
//  쓰임: node prof_incl.mjs <프로파일> <스텝 수> [줄 수]
import { readFileSync } from 'node:fs';
const [p, steps, top = 12] = process.argv.slice(2);
const P = JSON.parse(readFileSync(p, 'utf8'));
const byId = new Map(P.nodes.map((n) => [n.id, n])), parent = new Map();
for (const n of P.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const game = (cf) => /\/src\/[^/]+\.js$/.test(cf.url);
const T = /legs_vmc\.js|fighter\.js|gait\.js/;
const agg = new Map(), inclDrive = new Map(); let total = 0;
for (let i = 0; i < P.samples.length; i++) {
  const us = P.timeDeltas[i] ?? 0; total += us; let id = P.samples[i];
  // 가장 가까운 게임 함수
  let g = id; while (g != null && !game(byId.get(g).callFrame)) g = parent.get(g);
  if (g != null) { const cf = byId.get(g).callFrame; const k = `${cf.url.split('/').pop()}:${cf.lineNumber + 1} ${cf.functionName || '(익명)'}`; agg.set(k, (agg.get(k) ?? 0) + us); }
  // 포함 시간: 쌓임 위의 특정 함수
  const seen = new Set(); for (let a = id; a != null; a = parent.get(a)) { const cf = byId.get(a).callFrame; const k = `${cf.url.split('/').pop()}:${cf.lineNumber + 1} ${cf.functionName}`; if (/^(legs_vmc\.js:473 drive|gait\.js:811 update|fighter\.js:1781 step|fighter\.js:2943 driveBalance|fighter\.js:3560 driveSword|fighter\.js:3249 driveJoints)$/.test(k) && !seen.has(k)) { seen.add(k); inclDrive.set(k, (inclDrive.get(k) ?? 0) + us); } }
}
const ms = (us) => (us / 1000 / +steps).toFixed(4);
console.log('포함 시간(아래 부른 것 모두): ' + [...inclDrive].sort((a, b) => b[1] - a[1]).map(([k, us]) => `${k} ${ms(us)}`).join(' · '));
const sel = [...agg].filter(([k]) => T.test(k)).sort((a, b) => b[1] - a[1]);
for (const [k, us] of sel.slice(0, +top)) console.log(`${k} | ${ms(us)} | ${(100 * us / total).toFixed(1)}%`);
