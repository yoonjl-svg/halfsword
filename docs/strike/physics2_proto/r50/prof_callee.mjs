// 이름이 맞는 엔진 묶음 함수(rapier.mjs)의 포함 시간을 부른 게임 함수마다 (재기만)
//  쓰임: node prof_callee.mjs <프로파일> <스텝 수> <이름 정규식>
import { readFileSync } from 'node:fs';
const [p, steps, re] = process.argv.slice(2);
const P = JSON.parse(readFileSync(p, 'utf8')), R = new RegExp(re);
const byId = new Map(P.nodes.map((n) => [n.id, n])), parent = new Map();
for (const n of P.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const K = (id) => { const cf = byId.get(id).callFrame; return `${cf.url.split('/').pop()}:${cf.lineNumber + 1} ${cf.functionName || '(익명)'}`; };
const agg = new Map(); let all = 0;
for (let i = 0; i < P.samples.length; i++) {
  const us = P.timeDeltas[i] ?? 0; let hit = null;
  for (let a = P.samples[i]; a != null; a = parent.get(a)) { const cf = byId.get(a).callFrame; if (/rapier\.mjs$/.test(cf.url) && R.test(cf.functionName)) hit = a; else if (hit != null && /\/src\//.test(cf.url)) { const k = `${K(hit).split(' ')[1]} ← ${K(a)}`; agg.set(k, (agg.get(k) ?? 0) + us); all += us; break; } }
}
const ms = (us) => (us / 1000 / +steps).toFixed(4);
console.log(`합 ${ms(all)} ms/스텝`); for (const [k, us] of [...agg].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  ${k} ${ms(us)}`);
