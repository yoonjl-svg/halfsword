// 재는 대본: burst_whiff ① · ② 장면 그대로 — 굳음이 언제 · 왜 풀리는지
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const bw = await import(root + '/src/burst_whiff.js');
const { ARENA, BURST_WHIFF } = CONFIG;
const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.6 });
G.ai.update = () => {}; G.enemy.strength = 0.7;
while (G.t < ARENA.startHold + 0.1) G.step();
const X = G.player, Y = G.enemy;
const cb = G.combat ?? G.world?.combat; const keys = Object.keys(G).join(','); console.log('Gkeys', keys.slice(0,300)); if (cb) { const s0 = cb.strike.bind(cb); cb.strike = (pr, pt, pa) => { console.log('strike fT', pr.w.fighter.fightT?.toFixed(4), 'bwEnd', JSON.stringify(pr.w.fighter.bwEnd?.t), 'bwAtk', !!pr.w.fighter.bwAtk, pr.w.fighter.index, '->', pr.v.fighter.index, pr.v.part, 'pt', pt.x?.toFixed(2), pt.y?.toFixed(2)); return s0(pr, pt, pa); }; }
G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y); bw.bwBurst(X); bw.bwAtkEnd(Y, false);
console.log('stiff', BURST_WHIFF.stiff, 'DT', DT, 'd', X.foeDistance?.().toFixed(3));
const n = Math.round(BURST_WHIFF.stiff / DT);
for (let i = 0; i < n + 2; i++) { const s0 = Y.bwStiffT; G.step(); if (i < 4 || Y.bwStiffT === 0 && s0 > 0) console.log(i, 'fightT', Y.fightT?.toFixed(4), 'lastDt', Y.lastDt?.toFixed(4), 'stiffT', Y.bwStiffT?.toFixed(4), 'Ystate', Y.state, 'Xstate', X.state, 'stats', JSON.stringify({ s: Y.bwStats?.stiff, late: Y.bwStats?.late, t: Y.bwStats?.touched })); if (Y.bwStiffT === 0) break; }
G.world.free();
