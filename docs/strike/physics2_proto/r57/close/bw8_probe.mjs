// 재는 대본: burst_whiff ⑧ 장면 그대로 — 서 있다가 스틱 곧장 뒤 · 박찬 걸음이 걸리고 떼어지는지
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const bw = await import(root + '/src/burst_whiff.js');
const { ARENA, GAIT } = CONFIG;
const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.3 });
G.ai.update = () => {}; G.enemy.strength = 0.7;
while (G.t < ARENA.startHold + 0.1) G.step();
const X = G.player, Y = G.enemy, g = X.gait;
X.move.set(0, 0); let i = 0;
for (; i < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); i++) G.step();
console.log('stand after', i, 'steps · humanInput', X.humanInput, 'aiControlled', X.aiControlled, 'P.burst', g.P?.burst, 'burstStick', GAIT.burstStick, 'burstStandV', GAIT.burstStandV, 'walkMin', GAIT.walkMin);
G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y);
X.move.set(0, -1);
for (let k = 0; k < 120; k++) { G.step(); if (k % 6 === 0 || Y.bwAtk?.burst) console.log(k, 'walking', g.walking, 'speedF', g.speedF?.toFixed(3), 'vf', Math.hypot(g.vf.x, g.vf.z).toFixed(3), 'burst', JSON.stringify(g.burst && { f: g.burst.fore, s: g.burst.side }), 'stF/B', g.legs.F.stance, g.legs.B.stance, 'fastK', g.fastK.toFixed(3), 'bwBurstAt', X.bwBurstAt?.toFixed(3), 'Yburst', Y.bwAtk?.burst, 'Bkind', g.legs.B.kind, 'Fkind', g.legs.F.kind, 'cmd', X.cmdVel && Math.hypot(X.cmdVel.x, X.cmdVel.z).toFixed(3), 'live', Y.bwAtk?.live); if (Y.bwAtk?.burst) break; }
G.world.free();
