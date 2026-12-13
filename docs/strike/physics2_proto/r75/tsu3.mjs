// tsu3.mjs — 제비 베기 견줌 판: 상대 꼴 · 시간을 바꿔 한 벌이 나는지 (재기만): node tsu3.mjs <뿌리>
const root = process.argv[2];
const M = await import(`${root}/tools/sim/schielhau_strike.mjs`);
for (const [name, opt] of [['가만히 선 상대 · 14 s(시험 그대로)', { dur: 14 }], ['가만히 선 상대 · 30 s', { dur: 30 }], ['낮은 칼 상대(foe ai) · 14 s', { dur: 14, foe: 'ai' }], ['낮은 칼 상대(foe ai) · 30 s', { dur: 30, foe: 'ai' }]]) for (const seed of [1, 2, 3]) {
  let fell = false, dmin = 9;
  const r = M.tsubameRun(seed, { immortal: true, ghostDown: true, ...opt, onStep: (G) => { if (G.player.state !== 'stand') fell = true; dmin = Math.min(dmin, G.player.foeDistance()); } });
  const d = M.tsubameSummary([r]);
  console.log(`${name} · 씨앗 ${seed}: 한 벌 ${d.combos} · 제비 베기 ${d.firedCombos} · 아래 칼 닿음 ${d.downContacts} · 가장 가까움 ${dmin.toFixed(2)} m · 사람 넘어짐 ${fell}`);
}
