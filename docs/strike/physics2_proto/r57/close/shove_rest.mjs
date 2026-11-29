// 재는 대본: de_dirty '실제 몸 밀치기' 시험의 나머지 단언을 시작 거리 단언만 빼고 그대로 · close_latch ② 를 걸어 들어온 뒤 그대로
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const K = CONFIG.TIME.k;
{
  const G = newRound({ weapon: 'longsword', seed: 4, gap: 0.85, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {}; const P = G.player; P.canShove = true;
  for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) G.step();
  const push = (y) => { P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  push(0.9); let tPress = null; const t0 = G.t;
  for (let i = 0; i < 400 && tPress == null; i++) { G.step(); if (P.barge?.phase === 'press') tPress = G.t; }
  console.log('A press', tPress != null, 'after', tPress && ((tPress - t0) / K).toFixed(2), 's(실제) shoves', P.shoves, 'hold', P.barge?.hold?.toFixed(3));
  push(0); let tEnd = null;
  for (let i = 0; i < 600 && tEnd == null; i++) { G.step(); if (!P.barge) tEnd = G.t; }
  console.log('  held', tEnd && ((tEnd - tPress) / K).toFixed(3), 'end', P.bargeEnd, 'trap.release', P.closeLog?.trap?.release?.toFixed(3), 'holdCool', P.holdCool?.toFixed(3), 'Astate', G.enemy.state, 'Pstate', P.state);
  push(0.9); for (let i = 0; i < 200 && !P.barge; i++) G.step();
  console.log('  re-shove', !!P.barge, 'd', P.foeDistance().toFixed(3), 'hold', P.barge?.hold);
  G.world.free();
}
{
  const g = newRound({ weapon: 'longsword', seed: 7, gap: 0.6, sameLook: true });
  g.ai.update = () => g.enemy.move.set(0, 0); const P = g.player; P.canShove = true;
  for (let i = 0; i < 2.2 / DT; i++) g.step();
  g.before = () => { P.move.set(0, 1); P.stickX = 0; P.stickY = 1; };
  let n = 0; for (; n < 600 && !P.barge; n++) g.step();
  console.log('B barge after', (n * DT / K).toFixed(2), 's(실제) d', P.foeDistance().toFixed(3));
  P.barge = null; P.bargeEnd = 'exhausted';
  for (let i = 0; i < 10; i++) g.step();
  console.log('  re-latched (should be null)', P.barge);
  g.before = () => { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; }; g.step();
  g.before = () => { P.move.set(0, 1); P.stickX = 0; P.stickY = 1; };
  let m = 0; for (; m < 10 && !P.barge; m++) g.step();
  console.log('  after release+push barge', !!P.barge, 'steps', m, 'd', P.foeDistance().toFixed(3));
  g.world.free();
}
