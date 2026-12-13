// sum_all.mjs — 일본 걸음 과제의 맞바꿈 재기 표 (재기만): node sum_all.mjs <폴더> <본판 칸 이름> <칸 이름>
//  읽는 것(gen_jobs.sh 가 낸 파일): <동작>_<칸>_<무기>_<흔듦 묶음>.txt(끝 줄 {"act"…}) · fall_<칸>_<씨앗 밀기>.json · dt_<칸>_<첫 씨앗>.txt · wt_<칸>_<무기>_<거리>_<흔듦 묶음>.txt
//  본판과 칸 둘 다 있는 묶음만 견준다. 선: (가) 모든 넘어짐 ≤ +5 % · (나) 제풀에 넘어짐 ≤ +10 % · (다) 한 무기 ≤ 본판 + 5 %p · (라) 한 무기의 죽인 · 죽은 수가 벌어지는 쪽으로 20 % 넘게 안 바뀜 · 상대 칼에 다친 상처 ≤ 1.5 배 · 다치게 한 수 · 세기 합 −10 % 안 · 탭 찌르기 다 뻗는 때 ≤ 본판 + 0.05 s
import fs from 'fs';
const [dir, B, C] = process.argv.slice(2);
const ls = fs.readdirSync(dir);
const JP = ['uchigatana', 'kusanagi', 'muramasa', 'monohoshizao'];
// (다) 동작
const A = {};
for (const f of ls) { const m = f.match(/^([a-z]+)_(.+?)_([a-z]+)_(\d+-\d+)\.txt$/); if (!m || m[1] === 'wt' || m[1] === 'dt' || m[1] === 'fall') continue; const line = fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{"act"')).pop(); if (!line) continue; (((A[m[3]] ||= {})[m[1]] ||= {})[m[2]] ||= {})[m[4]] = JSON.parse(line); }
for (const w of Object.keys(A)) {
  console.log(`\n## (다) 동작 하나씩 — ${w} (넘어진 판 / 판 · ${B} → ${C})`);
  let tb = 0, tc = 0, tn = 0;
  for (const k of Object.keys(A[w]).sort()) { const b = A[w][k][B], c = A[w][k][C]; if (!b || !c) continue; const rs = Object.keys(b).filter((r) => c[r]); if (!rs.length) continue; const s = (o, q) => rs.reduce((p, r) => p + (o[r][q] ?? 0), 0); const n = s(b, 'n'), fb = s(b, 'falls'), fc = s(c, 'falls'); const v = (o) => rs.reduce((p, r) => p + (o[r].vMean ?? 0) * o[r].n, 0) / n; const d = (fc - fb) / n * 100; tb += fb; tc += fc; tn += n;
    console.log(`- ${k}: ${fb} → ${fc} / ${n} (${d >= 0 ? '+' : ''}${d.toFixed(1)} %p${d > 5 ? ' **밖**' : ''}) · 걷는 빠르기 ${v(b).toFixed(2)} → ${v(c).toFixed(2)} · 나온 동작 ${s(b, 'done')} → ${s(c, 'done')} / 부탁 ${s(b, 'asked')}`); }
  if (tn) console.log(`- 합: ${tb} → ${tc} / ${tn} (${((tc - tb) / tn * 100).toFixed(2)} %p · 선 +2 %p[모은 값] · +5 %p[한 무기])`);
}
// (가)(나) AI 싸움
const offs = [...new Set(ls.map((f) => f.match(/^fall_(.+)_(\d+)\.json$/)).filter(Boolean).map((m) => +m[2]))].sort((a, b) => a - b).filter((o) => fs.existsSync(`${dir}/fall_${B}_${o}.json`) && fs.existsSync(`${dir}/fall_${C}_${o}.json`));
if (offs.length) {
  const per = (c, pred) => offs.map((o) => JSON.parse(fs.readFileSync(`${dir}/fall_${c}_${o}.json`, 'utf8')).falls.filter(pred).length);
  const ms = (v) => { const n = v.length, s = v.reduce((a, b) => a + b, 0), m = s / n; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1)); return { n, s, m, se: sd / Math.sqrt(n) }; };
  console.log(`\n## (가)(나) AI 싸움 — ${offs.length * 48} 판(묶음 ${offs.length}) · 넘어짐 ${B} → ${C}`);
  for (const w of [null, ...JP, 'longsword', 'rapier', 'zweihander']) for (const [pn, p0, lim] of [['모든 넘어짐', () => true, 5], ['제풀에 넘어짐', (f) => f.self, 10]]) {
    const p = (f) => p0(f) && (!w || f.weapon === w); const b = ms(per(B, p)), c = ms(per(C, p)); if (!b.s && !c.s) continue;
    const pc = b.s ? (c.s / b.s - 1) * 100 : 0; console.log(`- ${w ?? '모든 무기'} · ${pn}: ${b.s} → ${c.s} (${pc >= 0 ? '+' : ''}${pc.toFixed(1)} %${!w && pc > lim ? ' **밖**' : ''} · z ${((c.m - b.m) / (Math.hypot(c.se, b.se) || 1)).toFixed(2)})`);
  }
}
// (라) 무기끼리
const starts = [...new Set(ls.map((f) => f.match(/^dt_(.+)_(\d+)\.txt$/)).filter(Boolean).map((m) => +m[2]))].sort((a, b) => a - b).filter((o) => fs.existsSync(`${dir}/dt_${B}_${o}.txt`) && fs.existsSync(`${dir}/dt_${C}_${o}.txt`));
const rd = (c) => starts.flatMap((o) => fs.readFileSync(`${dir}/dt_${c}_${o}.txt`, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
if (starts.length) {
  const Rb = rd(B), Rc = rd(C); const ws = [...new Set(Rb.flatMap((r) => [r.wP, r.wE]))];
  const tally = (R) => { const T = {}; for (const w of ws) T[w] = { kills: 0, deaths: 0, downs: 0, took: 0, tookSev: 0, gave: 0, gaveSev: 0 }; for (const r of R) { const a = T[r.wP], e = T[r.wE]; if (r.deadP) { a.deaths++; e.kills++; } if (r.deadE) { e.deaths++; a.kills++; } a.downs += r.downsP; e.downs += r.downsE; a.took += r.woundsP; a.tookSev += r.sevP; e.took += r.woundsE; e.tookSev += r.sevE; a.gave += r.woundsE; a.gaveSev += r.sevE; e.gave += r.woundsP; e.gaveSev += r.sevP; } return T; };
  const Tb = tally(Rb), Tc = tally(Rc);
  console.log(`\n## (라) 무기끼리 — ${Rb.length} 판 · ${B} → ${C} (죽인 · 죽은 · 넘어짐 · 받은 상처 · 준 상처 수 · 준 세기 합)`);
  for (const w of ws) { const b = Tb[w], c = Tc[w]; const pc = (x, y) => (x ? `${y >= x ? '+' : ''}${((y / x - 1) * 100).toFixed(0)} %` : '–');
    //  (감사 12/13 답: 선 밖 = 벌어지는 쪽으로 20 % 넘게 바뀌고, 또한 같은 씨앗 짝에서 본판에서만 난 판 수 n1 · 후보에서만 난 판 수 n2 가 |n1 − n2| > 2 √(n1 + n2))
    const pair = (q) => { let n1 = 0, n2 = 0; Rb.forEach((r, i) => { const s = Rc[i]; if (!s || s.seed !== r.seed || (r.wP !== w && r.wE !== w)) return; const me = r.wP === w; const x = q === 'deaths' ? (me ? r.deadP : r.deadE) : (me ? r.deadE : r.deadP), y = q === 'deaths' ? (me ? s.deadP : s.deadE) : (me ? s.deadE : s.deadP); if (x && !y) n1++; if (!x && y) n2++; }); return { n1, n2, big: Math.abs(n1 - n2) > 2 * Math.sqrt(n1 + n2) }; };
    const strong = b.kills >= b.deaths; const wk = strong ? c.kills > b.kills * 1.2 : c.kills < b.kills * 0.8, wd = strong ? c.deaths < b.deaths * 0.8 : c.deaths > b.deaths * 1.2;
    const pk = pair('kills'), pd = pair('deaths'); const out = (wk && pk.big) || (wd && pd.big); const wide = wk || wd;
    const note = wide ? (out ? ' **벌어지는 쪽 20 % 넘고 흔들림보다 큼 — 선 밖**' : ` (벌어지는 쪽 20 % 넘음 · 흔들림 안: ${wk ? `죽인 n1 ${pk.n1} · n2 ${pk.n2}` : ''}${wk && wd ? ' / ' : ''}${wd ? `죽은 n1 ${pd.n1} · n2 ${pd.n2}` : ''})`) : '';
    console.log(`- ${w}: 죽인 ${b.kills} → ${c.kills} (${pc(b.kills, c.kills)}) · 죽은 ${b.deaths} → ${c.deaths} (${pc(b.deaths, c.deaths)})${note} · 넘어짐 ${b.downs} → ${c.downs} · 받은 상처 ${b.took} → ${c.took} (${(c.took / (b.took || 1)).toFixed(2)} 배${c.took > b.took * 1.5 ? ' **밖**' : ''}) · 준 상처 ${b.gave} → ${c.gave} (${pc(b.gave, c.gave)}${c.gave < b.gave * 0.9 ? ' **밖**' : ''}) · 준 세기 ${b.gaveSev.toFixed(0)} → ${c.gaveSev.toFixed(0)} (${pc(b.gaveSev, c.gaveSev)}${c.gaveSev < b.gaveSev * 0.9 ? ' **밖**' : ''})`); }
  const all = (T, q) => ws.reduce((p, w) => p + T[w][q], 0) / 2;
  console.log(`- 모두: 상처 수 ${all(Tb, 'took') * 2 / 2 | 0} → ${all(Tc, 'took') * 2 / 2 | 0} · 세기 합 ${(all(Tb, 'tookSev')).toFixed(0)} → ${(all(Tc, 'tookSev')).toFixed(0)} · 같은 줄(글자까지) ${Rb.filter((r, i) => JSON.stringify(r) === JSON.stringify(Rc[i])).length} / ${Rb.length}`);
}
// 상대 앞 탭 찌르기
const WT = {};
for (const f of ls) { const m = f.match(/^wt_(.+?)_([a-z]+)_([\d.]+)_(\d+-\d+)\.txt$/); if (!m) continue; const line = fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{')).pop(); if (!line) continue; ((WT[`${m[2]} ${m[3]} m`] ||= {})[m[1]] ||= {})[m[4]] = JSON.parse(line); }
if (Object.keys(WT).length) console.log(`\n## 상대 앞 탭 찌르기 — 다 뻗는 때(가운데 값 s) · 넘어짐 · ${B} → ${C}`);
for (const k of Object.keys(WT).sort()) { const b = WT[k][B], c = WT[k][C]; if (!b || !c) continue; const rs = Object.keys(b).filter((r) => c[r]); if (!rs.length) continue; const av = (o, q) => rs.reduce((p, r) => p + (o[r][q] ?? 0) * o[r].n, 0) / rs.reduce((p, r) => p + o[r].n, 0); const s = (o, q) => rs.reduce((p, r) => p + (o[r][q] ?? 0), 0); const d = av(c, 'tExtMed') - av(b, 'tExtMed');
  console.log(`- ${k}: 다 뻗는 때 ${av(b, 'tExtMed').toFixed(3)} → ${av(c, 'tExtMed').toFixed(3)} s (${d >= 0 ? '+' : ''}${d.toFixed(3)}${d > 0.05 ? ' **밖**' : ''}) · 넘어짐 ${s(b, 'falls')} → ${s(c, 'falls')} / ${s(b, 'n')} · 좋은 탭 ${s(b, 'good')} → ${s(c, 'good')}`); }
