// 재는 사슬 확인: 바탕 칸(긴칼 · 레이피어 섞음) 넘어짐 기록 ↔ r52 기록(기본 섞음)에서 판 차림이 같은 씨앗(긴칼 대 레이피어)만 견줌
import { readFileSync } from 'node:fs';
const [S] = [process.argv[2]];
const rd = (p) => JSON.parse(readFileSync(p, 'utf8'));
const KEYS = ['seed', 'who', 'weapon', 't', 'self', 'why', 'heavy', 'onsetBefore', 'strokeOnset', 'strokeFall', 'armMax', 'pushSum'];
let same = 0, diff = 0, n52 = 0, nNew = 0;
for (const o of [0, 300]) {
  const a = rd(`${S}/r52/out/fall_${o}.json`), b = rd(`${S}/r54/out/fall_base_${o}.json`);
  const seeds = [1, 7, 13, 19].map((s) => s + o);
  const A = a.falls.filter((r) => seeds.includes(r.seed)), B = b.falls.filter((r) => seeds.includes(r.seed));
  n52 += A.length; nNew += B.length;
  const key = (r) => KEYS.map((k) => JSON.stringify(r[k])).join('|');
  const kb = B.map(key);
  for (const r of A) { const i = kb.indexOf(key(r)); if (i >= 0) { same++; kb.splice(i, 1); } else { diff++; console.log('r52 만:', key(r)); } }
  for (const k of kb) { diff++; console.log('바탕만:', k); }
  console.log(`offset ${o}: r52 기록 ${a.falls.length} (견준 씨앗 ${seeds.join(',')} 의 ${A.length}) · 바탕 기록 ${b.falls.length} (같은 씨앗 ${B.length})`);
}
console.log(`같은 씨앗 기록: r52 ${n52} · 바탕 ${nNew} · 일치 ${same} · 다름 ${diff}`);
