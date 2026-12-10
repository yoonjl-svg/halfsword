// 밀기 · 버티기 장면(stamina_clinch 시험의 실물리 판)을 따라가며 거리 · 걷기 · 고쳐 딛기 수 · 붙음을 찍음 — node clinch.mjs <뿌리>
const root = process.argv[2];
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const g = newRound({ weapon: 'longsword', seed: 7, gap: 1.6, sameLook: true });
const fs = [g.player, g.enemy]; g.ai.update = () => {}; fs[0].canShove = true; fs[1].canShove = false;
let phase = 'approach', releaseAt = null, pressAt = null, drained = 0, firstDrain = null;
g.before = (t) => {
  if (t > 2 && phase === 'approach' && fs[0].foeDistance() < 0.7) { phase = 'release'; releaseAt = t; }
  if (phase === 'release' && t - releaseAt > 0.15) { phase = 'press'; pressAt = t; }
  if (phase === 'press' && t - pressAt > 3) phase = 'after';
  fs.forEach((f, i) => { const v = t < 2 ? 0 : phase === 'approach' ? 1 : phase === 'press' ? (i === 0 ? 1 : 0) : 0; f.move.set(0, v); f.stickX = 0; f.stickY = v;
    const off = f.handOffset, dx = 0.18 - off.x, dy = -0.28 - off.y, k = Math.min(1, DT / Math.max(Math.hypot(dx, dy), 1e-9)); off.x += dx * k; off.y += dy * k; });
};
const rows = [];
for (let i = 0; i < 120 * 9; i++) { const c0 = fs[0].stamina.spent.clinch; g.step(); if (fs[0].stamina.spent.clinch > c0) { drained++; firstDrain ??= g.t; }
  if (i % 60 === 59) rows.push(`${g.t.toFixed(1)}:${phase[0]}:d${fs[0].foeDistance().toFixed(2)}:w${fs[0].gait.walking ? 1 : 0}${fs[1].gait.walking ? 1 : 0}:sF${fs[0].gait.speedF.toFixed(2)}:st${fs[0].gait.settles}/${fs[1].gait.settles}:${fs[0].state[0]}${fs[1].state[0]}:b${fs[0].barge?.phase ?? '-'}`); }
console.log(`붙어서 기력이 든 스텝 ${drained} · 처음 ${firstDrain?.toFixed(2) ?? '-'} s · 끝 단계 ${phase}`); console.log('  ' + rows.join(' '));
g.world.free();
