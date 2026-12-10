// 줍기 거리 0.9 판: 칼자루 0.85 m 에서 누를 때 몸이 칼 쪽으로 얼마나 가고 손이 어떻게 닿는지 (시험과 같은 판 + 각도 · 거리 몇 가지) — node pick.mjs <뿌리>
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const { swordReachDist } = await import(`${root}/src/pickup.js`);
const PU = CONFIG.PICKUP;
const run = (g, s) => { for (let i = 0; i < s / DT; i++) g.step(); };
function placeSword(g, d, a) {
  const P = g.player, p = P.bodies.pelvis.translation(), s = P.sword.translation(), F = P.forward(), R = P.right(), th = (a * Math.PI) / 180;
  P.sword.setTranslation({ x: p.x + (F.x * Math.cos(th) + R.x * Math.sin(th)) * d, y: s.y, z: p.z + (F.z * Math.cos(th) + R.z * Math.sin(th)) * d }, true);
  P.sword.setLinvel({ x: 0, y: 0, z: 0 }, true); P.sword.setAngvel({ x: 0, y: 0, z: 0 }, true);
}
for (const [d, a] of [[0.85, 20], [0.85, -20], [0.85, 0], [0.7, 20], [0.5, 20]]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 3, walls: true }); g.park();
  const P = g.player; let press = false;
  g.before = () => { P.move.set(0, 0); P.stickX = P.stickY = 0; P.pickupPress = press; };
  run(g, 1); P.dropSword(); run(g, 2.5); placeSword(g, d, a); run(g, 0.3);
  const d0 = swordReachDist(P);
  const p0 = { ...P.bodies.pelvis.translation() }, s0 = { ...P.sword.translation() };
  press = true; let maxStep = 0, prev = null, fell = false, n = 0, feetMoved = 0; const f0 = { ...P.bodies.footF?.translation?.() ?? {} };
  for (let i = 0; i < 2 / DT && !(P.armed && !P.pickup); i++) { g.step(); n++; fell ||= P.state !== 'stand'; const s = P.sword.translation(); if (prev && P.pickup) maxStep = Math.max(maxStep, Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z)); prev = { ...s }; }
  const p1 = P.bodies.pelvis.translation(), s1 = P.sword.translation(), L = P.pickupLog?.[0];
  const toward = ((p1.x - p0.x) * (s0.x - p0.x) + (p1.z - p0.z) * (s0.z - p0.z)) / Math.hypot(s0.x - p0.x, s0.z - p0.z);
  console.log(`칼자루 ${d} m · ${a}°: 처음 거리 ${d0.toFixed(2)} · 주움 ${P.armed} · 넘어짐 ${fell} · ${(n * DT).toFixed(2)} s · 골반이 칼 쪽으로 ${toward.toFixed(2)} m · 한 스텝 칼 옮김 가장 큰 ${maxStep.toFixed(3)} m · 기록 ${L ? JSON.stringify({ ok: L.ok, step: L.step, hand: L.hand, d: L.d }) : '-'}`);
  g.world.free();
}
