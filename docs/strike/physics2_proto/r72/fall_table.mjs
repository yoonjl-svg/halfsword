// fall_table.mjs — 본판의 동작별 넘어짐 표 (재기만 · 일꾼 없음). r69/walk_act.mjs 의 출력 파일을 읽어 넘어진 판이 많은 칸부터 줄 세우고, 제풀에 넘어진 것과 상대에 붙어서 넘어진 것을 가른다.
//  node fall_table.mjs <폴더> <칸 이름> [<줄 출력 칸 이름>]
//   <폴더>/<동작>_<칸>_<무기>_<흔듦 묶음>.txt        — 동작마다 끝 JSON 한 줄(falls · n · asked · done · note)
//   <폴더>/<동작>R_<줄 칸>_<무기>_<흔듦 묶음>.txt   — 가까운 동작 셋(thrustnear · cutnear · bump)의 판마다 한 줄(--rows)
//  가름: 먼 동작(상대 허수아비가 25 m 밖)은 모두 '제풀에'. 가까운 동작은 판마다 — 밀치기가 났거나(shoves > 0) 가슴 사이가 1 m 안으로 든(gapMin < 1 — 붙은 거리 규칙의 시작 거리 CLOSE.startD) 판에서 넘어졌으면 '붙어서', 아니면 '제풀에'.
//  '못 잼' = 그 동작이 그 무기에서는 한 번도 안 난 칸(done 합 0).
import fs from 'fs';
const [dir, cell, rcell = cell] = process.argv.slice(2);
const W = ['longsword', 'rapier', 'zweihander'], WK = { longsword: '긴칼', rapier: '레이피어', zweihander: '츠바이핸더' };
const ACTS = [['thrust', '걷다 찌르기'], ['cut', '걷다 베기'], ['cutcombo', '걷다 잇달아 베기'], ['block', '걷다 막기'], ['stop', '걷다 멈추기'], ['reverse', '걷다 뒤로'], ['side', '걷다 옆으로(츠바이핸더는 옆 박차기)'], ['standside', '선 채 옆으로 번갈아(츠바이핸더는 옆 박차기)'], ['turn', '옆으로 뛰다 멈추기'],
  ['runwalk', '뛰다 걷기로'], ['runstop', '뛰다 멈추기'], ['runthrust', '뛰다 찌르기'], ['dig', '서서 앞으로 박차 나가기(독일 기술)'], ['backburst', '서서 뒤로 박차기'], ['bump', '상대에게 걸어가 부딪치기(동작 없음)'], ['thrustnear', '상대에게 걸어 들어가며 찌르기'], ['cutnear', '상대에게 걸어 들어가며 베기']];
const NEAR = new Set(['bump', 'thrustnear', 'cutnear']);
const ls = fs.readdirSync(dir);
const cells = [];
for (const [a, name] of ACTS) for (const w of W) {
  const c = { a, name, w, falls: 0, n: 0, done: 0, files: 0, self: null, touch: null, rows: null };
  for (const f of ls.filter((f) => f.startsWith(`${a}_${cell}_${w}_`) && f.endsWith('.txt'))) {
    const l = fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{"act"')).pop(); if (!l) continue;
    const j = JSON.parse(l); c.falls += j.falls; c.n += j.n; c.done += (j.done ?? 0) * j.n; c.files++;
  }
  if (NEAR.has(a)) {
    const R = [];
    for (const f of ls.filter((f) => f.startsWith(`${a}R_${rcell}_${w}_`) && f.endsWith('.txt'))) for (const l of fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n')) if (l.startsWith('{"v"')) R.push(JSON.parse(l));
    if (R.length) {
      const touch = (r) => r.shoves > 0 || (r.gapMin != null && r.gapMin < 1);
      const F = R.filter((r) => r.fell);
      c.rows = { n: R.length, falls: F.length, touchRuns: R.filter(touch).length, shoveRuns: R.filter((r) => r.shoves > 0).length, pomF: F.filter((r) => r.pom > 0).length, lockF: F.filter((r) => r.lockDrop > 0).length, foeDown: R.filter((r) => r.foeDown != null).length,
        tF: F.map((r) => r.tFall).sort((x, y) => x - y), gF: F.map((r) => r.gapMin).sort((x, y) => x - y), gN: R.filter((r) => !r.fell).map((r) => r.gapMin).sort((x, y) => x - y), last: F.filter((r) => r.tFall >= 4.5).length };
      c.touch = F.filter(touch).length; c.self = F.length - c.touch;
    }
  } else { c.self = c.falls; c.touch = 0; }
  c.unm = c.n > 0 && c.done === 0;
  cells.push(c);
}
const pct = (x, n) => (n ? (x / n * 100).toFixed(0) : '–');
const med = (a) => (a.length ? a[Math.floor(a.length / 2)] : null);
const meas = cells.filter((c) => c.n > 0 && !c.unm), hit = meas.filter((c) => c.falls > 0).sort((p, q) => q.falls - p.falls);
console.log(`### 넘어진 판이 있는 칸 (많은 칸부터 · 판 = 무기마다 흔듦 ${[...new Set(meas.map((c) => c.n))].join(' / ')} 판)\n`);
console.log('| 차례 | 동작 | 무기 | 넘어진 판 | 몫 | 제풀에 | 붙어서 |\n|---|---|---|---|---|---|---|');
hit.forEach((c, i) => console.log(`| ${i + 1} | ${c.name} | ${WK[c.w]} | ${c.falls} /${c.n} | ${pct(c.falls, c.n)} % | ${c.self ?? '?'} | ${c.touch ?? '?'} |`));
console.log(`\n### 넘어진 판이 없는 칸 (${meas.filter((c) => !c.falls).length} 칸)\n`);
for (const [a, name] of ACTS) { const z = meas.filter((c) => c.a === a && !c.falls).map((c) => WK[c.w]); if (z.length) console.log(`- ${name}: ${z.join(' · ')}`); }
console.log(`\n### 못 잼 (그 동작이 그 무기에서는 한 번도 안 남 · ${cells.filter((c) => c.unm).length} 칸)\n`);
for (const c of cells.filter((c) => c.unm)) console.log(`- ${c.name} · ${WK[c.w]} (그 입력을 넣은 ${c.n} 판의 넘어짐 ${c.falls})`);
console.log('\n### 무기마다 합 (잰 칸만)\n\n| 무기 | 잰 칸 | 판 | 넘어진 판 | 제풀에 | 붙어서 |\n|---|---|---|---|---|---|');
for (const w of [...W, null]) { const m = meas.filter((c) => !w || c.w === w); const s = (k) => m.reduce((p, c) => p + (c[k] ?? 0), 0); console.log(`| ${w ? WK[w] : '셋 합'} | ${m.length} | ${s('n')} | ${s('falls')} | ${s('self')} | ${s('touch')} |`); }
console.log('\n### 가까운 동작의 판마다 값 (줄 출력)\n\n| 동작 | 무기 | 판 | 넘어진 판 | 밀치기가 난 판 | 붙은 판(밀치기 또는 1 m 안) | 넘어진 판 가운데 붙은 판 | 넘어진 때 가운데 값 s | 4.5 s 뒤에 넘어진 판 | 가장 가까웠던 거리 가운데 값 m (넘어진 판 / 선 판) | 상대가 넘어진 판 |\n|---|---|---|---|---|---|---|---|---|---|---|');
for (const c of cells.filter((c) => c.rows)) { const r = c.rows; console.log(`| ${c.name} | ${WK[c.w]}${c.unm ? ' (못 잼)' : ''} | ${r.n} | ${r.falls}${r.falls !== c.falls ? ` (끝 줄 합 ${c.falls} 와 다름)` : ''} | ${r.shoveRuns} | ${r.touchRuns} | ${c.touch} | ${med(r.tF) ?? '–'} | ${r.last} | ${med(r.gF) ?? '–'} / ${med(r.gN) ?? '–'} | ${r.foeDown} |`); }
