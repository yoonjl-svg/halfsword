// .cpuprofile 의 제 시간(self)을 함수(file:line)마다 모아 작은 표로 (재기만)
//  쓰임: node prof_top.mjs <프로파일> <스텝 수> [파일 걸러냄 정규식] [줄 수]
import { readFileSync } from 'node:fs';
const [p, steps, re = 'legs_vmc\\.js|fighter\\.js|gait\\.js', top = 12] = process.argv.slice(2);
const P = JSON.parse(readFileSync(p, 'utf8'));
const byId = new Map(P.nodes.map((n) => [n.id, n]));
const self = new Map();
for (let i = 0; i < P.samples.length; i++) { const id = P.samples[i]; self.set(id, (self.get(id) ?? 0) + (P.timeDeltas[i] ?? 0)); }
const agg = new Map(), file = new Map(); let total = 0;
for (const [id, us] of self) {
  total += us; const cf = byId.get(id).callFrame; const f = cf.url.split('/').pop() || cf.functionName || '(엔진·기타)';
  file.set(f, (file.get(f) ?? 0) + us);
  const k = `${f}:${cf.lineNumber + 1} ${cf.functionName || '(익명)'}`; agg.set(k, (agg.get(k) ?? 0) + us);
}
const R = new RegExp(re), ms = (us) => (us / 1000 / +steps).toFixed(4);
console.log(`전체 ${(total / 1000).toFixed(0)} ms · 스텝 ${steps} · 스텝당 ${ms(total)} ms`);
console.log('파일별(상위 8): ' + [...file].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([f, us]) => `${f} ${ms(us)} (${(100 * us / total).toFixed(1)}%)`).join(' · '));
const sel = [...agg].filter(([k]) => R.test(k)).sort((a, b) => b[1] - a[1]);
const selTot = sel.reduce((s, [, us]) => s + us, 0);
console.log(`걸러낸 파일 합 ${ms(selTot)} ms/스텝 (${(100 * selTot / total).toFixed(1)}%)`);
for (const [k, us] of sel.slice(0, +top)) console.log(`${k} | ${ms(us)} | ${(100 * us / total).toFixed(1)}%`);
