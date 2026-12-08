// act_sum.mjs — 동작 탐침의 끝 줄에서 넘어짐 밖의 값을 모은다 (재기만): node act_sum.mjs <폴더> <본판 칸> <칸> [<칸> …]
//  <폴더>/<동작>_<칸>_<무기>_<흔듦 묶음>.txt 의 마지막 '{' 줄(walk_act.mjs · walk_act_y.mjs 의 끝 줄). 본판 칸과 같은 흔듦 묶음이 다 있는 칸만 견준다.
//  내는 것: 걷는 빠르기(평균 · 꼭대기 m/s) · 부탁한 동작 가운데 나온 몫 · 찌르기 + 찍기(판마다 — '공격이 나왔는가' · 선 −10 %) · 밀치기(판마다)
import fs from 'fs';
const [dir, base, ...cells] = process.argv.slice(2);
const W = ['longsword', 'rapier', 'zweihander'], WK = { longsword: '긴칼', rapier: '레이피어', zweihander: '츠바이핸더' };
const D = {}; // 동작 → 무기 → 칸 → 흔듦 묶음 → 끝 줄
for (const f of fs.readdirSync(dir)) {
  const m = f.match(/^([a-z]+)_(.+)_(longsword|rapier|zweihander)_(\d+-\d+)\.txt$/); if (!m) continue;
  const line = fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{"act"')).pop(); if (!line) continue;
  (((D[m[1]] ||= {})[m[3]] ||= {})[m[2]] ||= {})[m[4]] = JSON.parse(line);
}
const avg = (J, q) => { const a = J.filter((j) => typeof j[q] === 'number'); if (!a.length) return null; const n = a.reduce((p, j) => p + j.n, 0); return a.reduce((p, j) => p + j[q] * j.n, 0) / n; };
const f2 = (x) => (x == null ? '–' : x.toFixed(2));
const pc = (b, x) => (b == null || x == null || !b ? '' : ` (${x >= b ? '+' : ''}${((x / b - 1) * 100).toFixed(1)} %)`);
for (const c of cells) {
  console.log(`\n## ${base} → ${c}\n| 동작 | 무기 | 판 | 걷는 빠르기 평균 | 꼭대기 | 나온 몫(나온 / 부탁) | 찌르기 + 찍기 | 밀치기 |\n|---|---|---|---|---|---|---|---|`);
  const tot = {};
  for (const k of Object.keys(D).sort()) for (const w of W) {
    const b = D[k][w]?.[base], x = D[k][w]?.[c]; if (!b || !x) continue;
    const rs = Object.keys(b).filter((r) => x[r]); if (!rs.length) continue;
    const B = rs.map((r) => b[r]), X = rs.map((r) => x[r]), n = B.reduce((p, j) => p + j.n, 0);
    const atk = (J) => { const t = avg(J, 'thr'), p = avg(J, 'pom'); return t == null && p == null ? null : (t || 0) + (p || 0); };
    const share = (J) => { const a = avg(J, 'asked'), d = avg(J, 'done'); return a ? d / a : null; };
    const vb = avg(B, 'vMean'), vx = avg(X, 'vMean'), tb = avg(B, 'vTop'), tx = avg(X, 'vTop'), ab = atk(B), ax = atk(X), sb = avg(B, 'shoves'), sx = avg(X, 'shoves');
    const mark = ab != null && ax != null && ab > 0 && ax < ab * 0.9 ? ' **밖**' : '';
    console.log(`| ${k} | ${WK[w]} | ${n} | ${f2(vb)} → ${f2(vx)}${pc(vb, vx)} | ${f2(tb)} → ${f2(tx)} | ${f2(share(B))} → ${f2(share(X))} | ${f2(ab)} → ${f2(ax)}${pc(ab, ax)}${mark} | ${f2(sb)} → ${f2(sx)} |`);
    const T = (tot[w] ||= { n: 0, vb: 0, vx: 0 }); if (vb != null && vx != null) { T.n += n; T.vb += vb * n; T.vx += vx * n; }
  }
  for (const w of W) if (tot[w]?.n) console.log(`- ${WK[w]} · 모든 동작 평균 걷는 빠르기 ${f2(tot[w].vb / tot[w].n)} → ${f2(tot[w].vx / tot[w].n)}${pc(tot[w].vb, tot[w].vx)} (${tot[w].n} 판)`);
}
