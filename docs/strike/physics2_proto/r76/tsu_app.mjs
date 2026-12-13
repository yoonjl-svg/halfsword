// tsu_app.mjs — 제비 베기 견줌 판: 다가가는 스틱 · 씨앗마다 (재기만): node tsu_app.mjs <뿌리> <스틱들> <씨앗들> [끝 s]
const root = process.argv[2]; const sticks = (process.argv[3] ?? '0.45,0.7').split(',').map(Number); const seeds = (process.argv[4] ?? '1,2,3').split(',').map(Number); const dur = +(process.argv[5] ?? 14);
const M = await import(`${root}/tools/sim/schielhau_strike.mjs`);
for (const approach of sticks) for (const seed of seeds) {
  let dmin = 9, tFirst = null, fellBefore = false;
  const r = M.tsubameRun(seed, { immortal: true, dur, ghostDown: true, approach, onStep: (G, P, cur) => { dmin = Math.min(dmin, P.foeDistance()); if (cur && tFirst == null) tFirst = G.t; if (tFirst == null && P.state !== 'stand') fellBefore = true; } });
  const d = M.tsubameSummary([r]);
  console.log(`스틱 ${approach} · 씨앗 ${seed}: 한 벌 ${d.combos} · 제비 베기 ${d.firedCombos} · 아래 칼 닿음 ${d.downContacts} · 첫 한 벌 ${tFirst?.toFixed(1) ?? '-'} s · 그 앞에 넘어짐 ${fellBefore} · 넘어진 수 ${r.falls} · 가장 가까움 ${dmin.toFixed(2)}`);
}
