// cntsum.mjs — counter.mjs 의 줄(#E)을 칸마다 모아 견줌 (재기만)  node cntsum.mjs <out 폴더> <칸…>
import { readFileSync, existsSync } from 'node:fs';
const [dir, ...cells] = process.argv.slice(2);
const sum = (A) => ({ n: A.length, 맞받음: A.filter((e) => e.got > 0).length, 입은상처: A.reduce((a, e) => a + e.got, 0), 입은세기: +A.reduce((a, e) => a + e.gotSev, 0).toFixed(1), 상처냄: A.filter((e) => e.gave > 0).length, 낸세기: +A.reduce((a, e) => a + e.gaveSev, 0).toFixed(1), 넘어짐: A.filter((e) => e.fell).length, 런지뜸: A.filter((e) => e.lifted).length, 지나딛음: A.filter((e) => e.swap).length });
for (const c of cells) {
  const E = [];
  for (const h of ['a', 'b']) { const f = `${dir}/cnt_${h}.${c}.txt`; if (!existsSync(f)) { console.log(c, h, '없음'); continue; } for (const l of readFileSync(f, 'utf8').split('\n')) if (l.startsWith('#E ')) E.push(JSON.parse(l.slice(3))); }
  const walk = E.filter((e) => e.vf > 0.4);
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(' · ');
  console.log(`[${c}] 판 ${new Set(E.map((e) => e.seed)).size} · 앞 런지 부탁 ${E.length}`);
  console.log(`   걷다 낸(앞 빠르기 > 0.4): ${fmt(sum(walk))}`);
  console.log(`   그 가운데 발 안 정한: ${fmt(sum(walk.filter((e) => !e.leg)))}`);
  console.log(`   그 가운데 방금 걷는 걸음: ${fmt(sum(walk.filter((e) => !e.leg && e.ltd === 'walk')))}`);
  for (const w of ['rapier', 'longsword', 'zweihander']) console.log(`   걷다 낸 · ${w}: ${fmt(sum(walk.filter((e) => e.weapon === w)))}`);
  console.log(`   선 채 낸(≤ 0.4): ${fmt(sum(E.filter((e) => e.vf <= 0.4)))}`);
}
