// 3 바퀴: 한 획이 닿는 거리 — 꼴 하나씩.  SCORE_ROOT=<몸> node reach.mjs <꼴(forms.mjs)>
//  이름표 = 정해진 도구(thrust_motion · 점수판 '더' 줄)와 같은 재기: 1.4 ~ 2.6 m 에 놓고 1.2 s 뒤 · 선 몸 = 4 s 서서 자세를 다 잡은 뒤, 벤 순간의 실제 가슴 사이 거리(손 빠르기 셋 · 5 cm 칸에서 반 넘게 닿은 가장 먼 거리)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
const root = resolve(process.env.SCORE_ROOT ?? '.'), form = process.argv[2] ?? 'none', f0 = join(root, 'tools/sim/thrust_motion.mjs'), f1 = join(root, 'tools/sim/_r3_stroke.mjs');
if (!existsSync(f1)) { // 선 시간만 바꿀 수 있게 한 사본(재는 나무 안에만 생김 · 커밋 안 함)
  let s = readFileSync(f0, 'utf8'); const R = (a, b) => { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, b); };
  R('t < 1.2 * K; t += DT', 't < wait * K; t += DT'); R('v = 4.25, foeHand = [0, -0.5] }', 'v = 4.25, foeHand = [0, -0.5], wait = 1.2 }'); writeFileSync(f1, s);
}
const { strokeRun } = await import(pathToFileURL(f1).href); await (await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), 'forms.mjs')).href)).install(root, form);
const C = [['german', 'longsword'], ['italian', 'rapier'], ['iberian', 'zweihander'], ['japanese', 'uchigatana'], ['chinese', 'hwando']];
for (const kind of ['cut', 'tap']) {
  const L = [], T = []; let n = 0;
  for (const [school, weapon] of C) {
    let far = 0; for (let i = 0; i < 13; i++) { const gap = +(1.4 + i * 0.1).toFixed(1), r = strokeRun({ school, weapon, kind, seed: 1, gap }); if (r.tTouch != null) { n++; far = gap; } } L.push(far.toFixed(1));
    const R = []; for (let g = 0.9; g < 2.3; g += 0.05) for (const v of kind === 'cut' ? [3.6, 4.25, 5] : [4.25]) { const r = strokeRun({ school, weapon, kind, seed: 1, gap: g, v, wait: 4 }); R.push([r.d0, r.tTouch != null]); }
    let m = 0; for (let b = 1.2; b < 2.6; b += 0.05) { const q = R.filter((x) => Math.abs(x[0] - b) <= 0.05); if (q.length && q.filter((x) => x[1]).length * 2 > q.length) m = b; } T.push(m.toFixed(2));
  }
  console.log(`| ${form} | ${kind === 'cut' ? '베기' : '탭'} | ${L.join(' · ')} | ${n} / 65 | ${T.join(' · ')} |`);
}
