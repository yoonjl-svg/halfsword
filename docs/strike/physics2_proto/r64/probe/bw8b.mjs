const root = process.argv[2];
const { newRound, CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
const { bwAtkStart } = await import(root + '/src/burst_whiff.js');
const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.3 }); G.ai.update = () => {}; G.enemy.strength = 0.7;
while (G.t < CONFIG.ARENA.startHold + 0.1) G.step();
const X = G.player, Y = G.enemy, g = X.gait;
const stand = () => { X.move.set(0, 0); for (let i = 0; i < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); i++) G.step(); };
const swing = () => { G.ai.mode = 'attack'; G.ai.phase = 'strike'; bwAtkStart(Y); };
stand(); swing(); X.move.set(0, -1); let i = 0; for (; i < 60 && !Y.bwAtk.burst; i++) G.step(); console.log('back', i, Y.bwAtk.burst, g.fastK);
{ X.move.set(0, 0); let k = 0; for (; k < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); k++) G.step(); console.log("stand2 steps", k, g.walking, g.fastK, g.kickStep, g.legs.F.stance, g.legs.B.stance); } swing(); console.log("after swing", Y.bwAtk.burst);
g.burst = { fore: 0, side: 1, lat: 1 }; X.move.set(1, 0);
for (i = 0; i < 60 && g.burst; i++) { G.step(); if (Y.bwAtk.burst) { console.log('flag at', i, JSON.stringify(g.burst), g.fastK); break; } }
console.log('end', i, JSON.stringify(g.burst), Y.bwAtk.burst);
