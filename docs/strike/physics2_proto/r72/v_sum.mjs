// v_sum.mjs — 새 흔듦으로 다시 잰 가까운 동작의 표 (재기만): node v_sum.mjs <폴더> <본판 줄 출력 폴더> <본판 칸 이름> <고친 칸 이름> [<고친 칸 이름> …]
//  <폴더>/<동작>_<칸>_<무기>_<흔듦 묶음>.txt (walk_act_y.mjs --rows) · 본판은 <본판 폴더>/<동작>R_<본판 칸>_<무기>_<흔듦 묶음>.txt (walk_act.mjs --rows). 같은 흔듦 묶음끼리만 견준다.
import fs from 'fs';
const [dir, bdir, bcell, ...cells] = process.argv.slice(2);
const W = ['longsword', 'rapier', 'zweihander'], WK = { longsword: '긴칼', rapier: '레이피어', zweihander: '츠바이핸더' }, AK = { thrustnear: '걸어 들어가며 찌르기', cutnear: '걸어 들어가며 베기', bump: '걸어가 부딪치기' };
const rows = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"v"')).map((l) => JSON.parse(l));
const done = (f) => fs.existsSync(f) && /^\{.act./m.test(fs.readFileSync(f, 'utf8'));
const mean = (a) => (a.length ? (a.reduce((p, q) => p + q, 0) / a.length).toFixed(2) : '–');
const stat = (R) => ({ n: R.length, f: R.filter((r) => r.fell).length, sr: R.filter((r) => r.shoves > 0).length, sh: mean(R.map((r) => r.shoves)), pom: mean(R.map((r) => r.pom)), thr: mean(R.map((r) => r.thr)), sw: mean(R.map((r) => r.swings)) });
console.log('| 동작 | 무기 | 칸 | 넘어진 판 | 밀치기 난 판 | 판마다 밀치기 | 찍기 | 찌르기 | 휘두름 |\n|---|---|---|---|---|---|---|---|---|');
for (const a of ['thrustnear', 'cutnear', 'bump']) for (const w of W) for (const c of cells) {
  const bl = fs.readdirSync(dir).map((f) => f.match(new RegExp(`^${a}_${c}_${w}_(\\d+-\\d+)\\.txt$`))).filter(Boolean).map((m) => m[1]).filter((b) => done(`${dir}/${a}_${c}_${w}_${b}.txt`) && done(`${bdir}/${a}R_${bcell}_${w}_${b}.txt`));
  if (!bl.length) continue;
  const B = stat(bl.flatMap((b) => rows(`${bdir}/${a}R_${bcell}_${w}_${b}.txt`))), X = stat(bl.flatMap((b) => rows(`${dir}/${a}_${c}_${w}_${b}.txt`)));
  console.log(`| ${AK[a]} | ${WK[w]} | 본판 → ${c} (${bl.length} 묶음) | ${B.f} → **${X.f}** /${X.n} | ${B.sr} → ${X.sr} | ${B.sh} → ${X.sh} | ${B.pom} → ${X.pom} | ${B.thr} → ${X.thr} | ${B.sw} → ${X.sw} |`);
}
