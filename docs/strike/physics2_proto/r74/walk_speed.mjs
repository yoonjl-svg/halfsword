// walk_speed.mjs — 빈 곳에서 스틱을 끝까지 앞으로 민 몸의 걷는 빠르기 (재기만): node walk_speed.mjs <뿌리> [무기=longsword]
//  상대는 멀리 세워 둠. 2 s 부터 6 s 까지 골반이 간 거리 ÷ 4 s (m/s) · 넘어지면 적음. 걷는 한도를 바꾼 칸은 환경 변수로(시험 페이지 사본 — r74 기록).
const [root, weapon = 'longsword'] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const out = [];
for (const seed of [1, 2, 3, 4]) {
  const g = newRound({ weapon, weapon2: 'longsword', seed, gap: 9, walls: false }); g.park?.(); if (!g.park) g.ai.update = () => {};
  const P = g.player; let p2 = null, fell = false;
  for (let i = 0; i < Math.round(6 / DT); i++) { P.move.set(0, 1); P.stickX = 0; P.stickY = 1; g.step(); if (P.state !== 'stand') fell = true; if (i === Math.round(2 / DT)) p2 = { ...P.bodies.pelvis.translation() }; }
  const p6 = P.bodies.pelvis.translation(); out.push(`${(Math.hypot(p6.x - p2.x, p6.z - p2.z) / 4).toFixed(2)}${fell ? '(넘어짐)' : ''}`);
  g.world.free();
}
console.log(`${root.split('/').pop()} ${weapon} 한도 ${globalThis.__stillnessP2Walk ?? '-'}: 걷는 빠르기 ${out.join(' · ')} m/s`);
