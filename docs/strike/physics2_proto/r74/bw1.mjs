// 뒤 박차기 헛침 뒤 굳음이 언제 · 왜 풀리는지 (시험 ① 과 같은 판) — node bw1.mjs <뿌리>
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const bw = await import(`${root}/src/burst_whiff.js`);
const { BURST_WHIFF, ARENA } = CONFIG;
for (const [gap, str] of [[1.6, 0.7], [1.8, 0.7], [1.6, 0.55]]) {
  const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap });
  G.ai.update = () => {}; G.enemy.strength = str;
  while (G.t < ARENA.startHold + 0.1) G.step();
  const X = G.player, Y = G.enemy;
  G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y);
  bw.bwBurst(X); const ended = bw.bwAtkEnd(Y, false, false);
  const n = Math.round(BURST_WHIFF.stiff / DT); let off = null; const w0 = G.wounds?.length ?? 0;
  for (let i = 0; i < n + 4; i++) { G.step(); if (off == null && !bw.bwStiff(Y)) off = i + 1; }
  console.log(`가슴 사이 ${gap} · 힘 ${str}: 굳음 시작 ${ended} · 굳음이 풀린 스텝 ${off} / ${n} (${off ? (off * DT).toFixed(3) : '-'} s · 정한 ${BURST_WHIFF.stiff.toFixed(3)} s) · Y 상태 ${Y.state} · X 상태 ${X.state} · 상처 ${(G.wounds?.length ?? 0) - w0} · 닿음 기록 ${JSON.stringify(Y.bwStats ?? {})} · 가슴 사이 끝 ${Math.hypot(X.bodies.chest.translation().x - Y.bodies.chest.translation().x, X.bodies.chest.translation().z - Y.bodies.chest.translation().z).toFixed(2)}`);
  G.world.free();
}
