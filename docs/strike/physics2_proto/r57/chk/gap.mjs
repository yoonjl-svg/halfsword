// 판 시작 정지 동안 가슴 사이가 벌어지는지 (밀치기 · close_latch 장면)
const root = process.argv[2];
const { newRound, CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
for (const gap of [0.6, 0.85]) {
  const G = newRound({ weapon: 'longsword', seed: 4, gap, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {};
  const d = () => G.player.foeDistance().toFixed(2); const r = [d()];
  const n = Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep);
  for (let i = 0; i < n; i++) { G.step(); if (i === Math.round(n / 2)) r.push(d()); }
  r.push(d()); console.log('gap', gap, 'start/mid/end', r.join(' '), 'states', G.player.state, G.enemy.state);
  G.world.free();
}
