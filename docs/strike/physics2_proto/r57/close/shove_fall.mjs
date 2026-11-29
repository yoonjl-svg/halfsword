// 재는 대본: 밀치기 장면에서 누르기 중 미는 쪽이 넘어지는 까닭 — legDrive 값을 바꿔 봄 · 넘어질 때 무엇이 났는지
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const K = CONFIG.TIME.k;
console.log('CLOSE.legDrive', CONFIG.CLOSE.legDrive);
for (const ld of [CONFIG.CLOSE.legDrive, CONFIG.CLOSE.legDrive * 0.5, 0]) {
  const keep = CONFIG.CLOSE.legDrive; CONFIG.CLOSE.legDrive = ld;
  const G = newRound({ weapon: 'longsword', seed: 4, gap: 0.85, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {}; const P = G.player, A = G.enemy; P.canShove = true;
  for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) G.step();
  const push = (y) => { P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  push(0.9); let tPress = null;
  for (let i = 0; i < 400 && tPress == null; i++) { G.step(); if (P.barge?.phase === 'press') tPress = G.t; }
  push(0); let tEnd = null, fallT = null, why = null, dmin = 9, vmax = 0;
  for (let i = 0; i < 600 && tEnd == null; i++) { G.step(); dmin = Math.min(dmin, P.foeDistance()); const v = P.bodies.pelvis.linvel(); vmax = Math.max(vmax, Math.hypot(v.x, v.z)); if (P.state !== 'stand' && fallT == null) { fallT = G.t; why = P.fallCause ?? P.lastFall ?? P.downWhy ?? null; } if (!P.barge) tEnd = G.t; }
  console.log('legDrive', ld, 'held', tEnd && ((tEnd - tPress) / K).toFixed(2), 'end', P.bargeEnd, 'Pfall', fallT && ((fallT - tPress) / K).toFixed(2), JSON.stringify(why)?.slice(0, 80), 'Astate', A.state, 'dmin', dmin.toFixed(2), 'pelvis vmax', vmax.toFixed(2));
  CONFIG.CLOSE.legDrive = keep; G.world.free();
}
