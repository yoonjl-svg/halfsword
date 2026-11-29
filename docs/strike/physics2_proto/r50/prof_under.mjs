// 한 게임 함수 아래(포함)의 시간을 '바로 아래 자식 호출 자리'로 가름 (재기만)
//  쓰임: node prof_under.mjs <프로파일> <스텝 수> <file:line 이름> [줄 수]
import { readFileSync } from 'node:fs';
const [p, steps, key, top = 14] = process.argv.slice(2);
const P = JSON.parse(readFileSync(p, 'utf8'));
const byId = new Map(P.nodes.map((n) => [n.id, n])), parent = new Map();
for (const n of P.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const K = (id) => { const cf = byId.get(id).callFrame; return `${cf.url.split('/').pop()}:${cf.lineNumber + 1} ${cf.functionName || '(익명)'}`; };
const agg = new Map(); let all = 0;
for (let i = 0; i < P.samples.length; i++) {
  const us = P.timeDeltas[i] ?? 0; let child = null;
  for (let a = P.samples[i]; a != null; child = a, a = parent.get(a)) if (K(a) === key) { const k = child == null ? '(제 몸)' : K(child) + ' ← ' + (byId.get(child).positionTicks ? '' : ''); agg.set(k, (agg.get(k) ?? 0) + us); all += us; break; }
}
const ms = (us) => (us / 1000 / +steps).toFixed(4);
console.log(`${key} 포함 ${ms(all)} ms/스텝`);
for (const [k, us] of [...agg].sort((a, b) => b[1] - a[1]).slice(0, +top)) console.log(`  ${k.replace(' ← ', '')} ${ms(us)}`);
