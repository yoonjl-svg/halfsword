// 재는 대본: de_dirty '실제 몸 밀치기' 장면(gap 0.85 · seed 4) 그대로 + close_latch ② 장면(gap 0.6 · seed 7)
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
{
  const G = newRound({ weapon: 'longsword', seed: 4, gap: 0.85, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {}; const P = G.player, A = G.enemy; P.canShove = true;
  const ds = []; for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) { G.step(); if (i % 40 === 0) ds.push(P.foeDistance().toFixed(2)); }
  console.log('A shove · startHold', CONFIG.ARENA.startHold, 'd over time', ds.join(' '), '→ start', P.foeDistance().toFixed(3), 'pelvisX', P.bodies.pelvis.translation().x.toFixed(2), A.bodies.pelvis.translation().x.toFixed(2), 'states', P.state, A.state);
  P.move.set(0, 0.9); P.stickX = 0; P.stickY = 0.9;
  let ph = null; for (let i = 0; i < 400; i++) { G.step(); const p = P.barge?.phase ?? null; if (p !== ph) { console.log('  t', G.t.toFixed(2), 'phase', p, 'd', P.foeDistance().toFixed(3), 'end', P.bargeEnd, 'shoves', P.shoves, 'Astate', A.state); ph = p; } if (P.barge?.phase === 'press' && P.barge.holdT > 0.3) break; }
  G.world.free();
}
{
  const g = newRound({ weapon: 'longsword', seed: 7, gap: 0.6, sameLook: true });
  g.ai.update = () => g.enemy.move.set(0, 0); const P = g.player; P.canShove = true;
  for (let i = 0; i < 2.2 / DT; i++) g.step();
  console.log('B latch · d at 2.2s', P.foeDistance().toFixed(3), 'reach', CONFIG.CLOSE.reach(P.weapon), 'startD', CONFIG.CLOSE.startD, 'human', P.humanInput, 'ai', P.aiControlled, 'states', P.state, g.enemy.state, 'req', !!P.gait.req, 'armed', P.closeArmed, 'bargeEnd', P.bargeEnd);
  g.before = () => { P.move.set(0, 1); P.stickX = 0; P.stickY = 1; };
  P.move.set(0, 1); P.stickX = 0; P.stickY = 1;
  for (let i = 0; i < 40 && !P.barge; i++) { g.step(); if (i % 5 === 0) console.log('  i', i, 'd', P.foeDistance().toFixed(3), 'req', P.gait.req?.kind ?? null, 'armed', P.closeArmed, 'state', P.state, 'swing', P.skill.swinging, 'tap', !!P.skill.tap, 'feetHeld', P.feetHeld, 'active', P.gait.active); }
  console.log('  barge', !!P.barge, P.barge?.phase, 'end', P.bargeEnd);
  g.world.free();
}
