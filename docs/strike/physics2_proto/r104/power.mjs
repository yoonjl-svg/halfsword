/** 빠른 층의 표준 묶음이 알려진 나쁜 후보를 떨어뜨릴 힘 — 덩이 6 의 원본(판마다)을 N 판씩 다시 뽑아 셈. 새로 재지 않음.
 *  node power.mjs <덩이 6 원본을 푼 폴더> */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { upLimit } from '../../../../tools/scorecard/card.mjs';
const root = process.argv[2];
let s = 20261230; const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** 씨앗마다 [넘어짐 · 제풀에 · 일어선 직후 주저앉음] */
const load = (d) => { const M = new Map(); for (const f of readdirSync(join(root, d, 'std')).filter((x) => /^fall_aid_\d+\.json$/.test(x))) { const j = JSON.parse(readFileSync(join(root, d, 'std', f), 'utf8')), a = +f.match(/\d+/)[0], n = Array.isArray(j.fights) ? j.fights.length : j.fights;
  for (let k = 1; k <= n; k++) M.set(a + k, [0, 0, 0]);
  for (const x of j.falls) { const v = M.get(x.seed); if (!v) throw new Error(`${f}: 씨앗 ${x.seed} 이 묶음 밖`); v[0]++; if (x.self) v[1]++; if (x.afterGetup && x.why === 'sit') v[2]++; } } return [...M.values()]; };
const B = load('base'), T = 4000;
const draw = (A, n) => { const v = [0, 0, 0]; for (let i = 0; i < n; i++) { const x = A[(rnd() * A.length) | 0]; for (let k = 0; k < 3; k++) v[k] += x[k]; } return v; };
console.log('| 후보 | 뽑은 판 | 넘어짐 줄이 걸림 | 제풀에 | 주저앉음 | 셋 가운데 하나라도 |\n|---|---|---|---|---|---|');
for (const [name, d] of [['바탕끼리(거짓 떨어짐)', 'base'], ['옆걸음 고침', 'side'], ['출발만 2', 'go'], ['2 · 2.67', 'go2']]) { const C = load(d);
  for (const n of [240, 480, 720, 1152]) { const h = [0, 0, 0, 0]; for (let i = 0; i < T; i++) { const b = draw(B, n), c = draw(C, n), k = b.map((x, q) => c[q] > upLimit(x)); k.forEach((y, q) => { if (y) h[q]++; }); if (k.some(Boolean)) h[3]++; } console.log(`| ${name}${n === 240 ? ` (${C.length} 판에서)` : ''} | ${n} | ${h.map((x) => `${(100 * x / T).toFixed(1)} %`).join(' | ')} |`); } }
