// tsu2.mjs — 제비 베기 견줌 판에서 사람 몸이 다가가는 자취 (재기만): node tsu2.mjs <뿌리>
const root = process.argv[2];
const M = await import(`${root}/tools/sim/schielhau_strike.mjs`);
const { MEASURED } = await import(`${root}/src/weapon_measured.js`);
const rows = []; let G0 = null, n = 0;
const r = M.tsubameRun(1, { immortal: true, dur: 14, ghostDown: true, onStep: (G) => { G0 = G; if (n++ % 120 === 0) rows.push(`${G.t.toFixed(1)}:d${G.player.foeDistance().toFixed(2)}:${G.player.state[0]}:w${G.player.gait.walking ? 1 : 0}:arm${G.player.armed ? 1 : 0}:ex${G.player.stamina.exhausted ? 1 : 0}`); } });
console.log(`닿는 거리 REACH ${(MEASURED.uchigatana ?? MEASURED.longsword)[1]} · CONTACT ${(MEASURED.uchigatana ?? MEASURED.longsword)[0]} · 낸 한 벌 ${r.rows?.length ?? '-'}`); console.log(rows.join(' '));
