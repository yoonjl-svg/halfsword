// ⑧ 장면 그대로 · 둘째 칼을 낼 때 첫 뒤 박차기에서 얼마나 지났는지 · 넘어졌는지
const root = process.argv[2];
const { newRound, CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
const bw = await import(root + '/src/burst_whiff.js');
const { ARENA, GAIT } = CONFIG;
const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.3 });
G.ai.update = () => {}; G.enemy.strength = 0.7;
while (G.t < ARENA.startHold + 0.1) G.step();
const X = G.player, Y = G.enemy, g = X.gait;
const stand = () => { X.move.set(0, 0); let i = 0; for (; i < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); i++) G.step(); return i; };
console.log('stand1', stand());
G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y);
X.move.set(0, -1); let k = 0;
for (; k < 60 && !Y.bwAtk.burst; k++) G.step();
console.log('mark at', k, 'fastK', g.fastK.toFixed(2), 'burstT', GAIT.burstT);
const p0 = X.bodies.chest.translation(); const x0 = { x: p0.x, z: p0.z };
const s2 = stand();
const p1 = X.bodies.chest.translation();
console.log('stand2 steps', s2, 'since burst', ((X.fightT ?? 0) - X.bwBurstAt).toFixed(3), 'state', X.state, 'moved', Math.hypot(p1.x - x0.x, p1.z - x0.z).toFixed(2));
let fell = null; for (let i = 0; i < 240; i++) { G.step(); if (X.state !== 'stand' && fell == null) fell = i; }
console.log('after 2 s more: X fell at', fell, 'state', X.state);
G.world.free();
