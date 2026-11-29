// 서 있다가 스틱을 뒤로 쥔 채 — 0.3 · 0.5 · 0.8 s 에 물러난 거리 · 가장 빠른 골반 빠르기 · 넘어짐
const root = process.argv[2];
const { newRound, CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
const bw = await import(root + '/src/burst_whiff.js');
const { ARENA } = CONFIG; const K = CONFIG.TIME?.k ?? 1;
for (const seed of [2, 5, 11]) {
const G = newRound({ seed, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.3 });
G.ai.update = () => {}; G.enemy.strength = 0.7;
while (G.t < ARENA.startHold + 0.1) G.step();
const X = G.player, Y = G.enemy, g = X.gait;
X.move.set(0, 0); for (let i = 0; i < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); i++) G.step();
G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y);
const p0 = X.bodies.chest.translation(), x0 = { x: p0.x, z: p0.z }; const t0 = G.t;
X.move.set(0, -1); const out = {}; let vmax = 0, fell = null, mark = null;
for (let i = 0; i < 400; i++) { G.step(); const dt = (G.t - t0) / K; const v = X.bodies.pelvis.linvel(); vmax = Math.max(vmax, Math.hypot(v.x, v.z));
  if (Y.bwAtk.burst && mark == null) mark = dt.toFixed(2); if (X.state !== 'stand' && fell == null) fell = dt.toFixed(2);
  for (const T of [0.3, 0.5, 0.8]) if (out[T] == null && dt >= T) { const p = X.bodies.chest.translation(); out[T] = Math.hypot(p.x - x0.x, p.z - x0.z).toFixed(2); } if (dt > 0.85) break; }
console.log('seed', seed, 'mark', mark, 'fastK', g.fastK.toFixed(2), 'd@0.3/0.5/0.8', out[0.3], out[0.5], out[0.8], 'vmax', vmax.toFixed(2), 'fell', fell);
G.world.free(); }
