// stop_other_sum.mjs — stop_other_drop.mjs 의 값을 무기 · 각본마다 견줌(바탕 → 고침 · 여덟 자리 평균)
//  node stop_other_sum.mjs <값 폴더> <바탕 이름> <고침 이름>   (파일 od_<이름>_<무기>.jsonl)
import fs from 'node:fs';
const [dir, a, b] = process.argv.slice(2);
const rd = (t, w) => fs.readFileSync(`${dir}/od_${t}_${w}.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const avg = (xs) => { const v = xs.filter((x) => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
const f2 = (x) => (x == null ? '—' : x.toFixed(2));
for (const w of ['longsword', 'rapier', 'zweihander', 'uchigatana']) {
  const A = rd(a, w), B = rd(b, w);
  console.log(`## ${w}`);
  for (const name of [...new Set(A.map((r) => r.name))]) {
    const ra = A.filter((r) => r.name === name), rb = B.filter((r) => r.name === name);
    const same = ra.filter((r, i) => JSON.stringify({ ...r, cell: 0 }) === JSON.stringify({ ...rb[i], cell: 0 })).length;
    const col = (k) => `${f2(avg(ra.map((r) => r[k])))} → ${f2(avg(rb.map((r) => r[k])))}`;
    console.log(`- ${name}: 넘어짐 ${ra.filter((r) => r.fell).length} → ${rb.filter((r) => r.fell).length} / 8 · 0.5 s ${col('d05')} · 1 s ${col('d10')} · 2 s ${col('d20')} · 3 s ${col('d30')} m · 2 ~ 3 s 빠르기 ${col('v23')} m/s · 조종 속도 한 스텝 줆 ${f2(Math.max(...ra.map((r) => r.cmdJump)))} → ${f2(Math.max(...rb.map((r) => r.cmdJump)))} · 같은 줄 ${same} / 8`);
  }
}
