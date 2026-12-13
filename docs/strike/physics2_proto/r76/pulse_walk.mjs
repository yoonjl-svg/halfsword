// pulse_walk.mjs — 짧게 끊어 미는 앞걸음: 상대가 멀리 있을 때(칼 · 몸이 안 닿음) 스틱을 잠깐씩 앞으로 밀면 한 번에 얼마나 가나 (재기만 · 감사 12/13 셋째 물음의 남은 몫)
//  node pulse_walk.mjs <뿌리> <무기> [스틱=0.75]   — 미는 시간 0.2 · 0.35 · 0.6 · 1.2 s · 쉬는 시간 0.65 s · 열 번씩 · 한 번에 간 거리와 미는 동안 평균 빠르기
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? 0.75);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
for (const on of [0.2, 0.35, 0.6, 1.2]) {
  const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } });
  const P = G.player; G.ai.update = () => {};
  const off = 0.65, T0 = 2.5; let fell = false; const gains = [], during = [];
  const pos = () => { const t = P.bodies.pelvis.translation(), f = P.forward(); return t.x * f.x + t.z * f.z; };
  let p0 = null, p1 = null, k = -1;
  G.before = () => { const t = G.t - T0; const ph = t < 0 ? -1 : Math.floor(t / (on + off)); const inOn = t >= 0 && t - ph * (on + off) < on; const y = inOn && ph < 10 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
    if (ph !== k && ph >= 0) { if (p0 != null) gains.push(pos() - p0); p0 = pos(); p1 = null; k = ph; }
    if (!inOn && p1 == null && p0 != null && ph >= 0) { p1 = pos(); during.push((p1 - p0) / on); } };
  while (G.t < T0 + 10.5 * (on + off)) { G.step(); if (P.state !== 'stand') fell = true; }
  const m = (a) => (a.reduce((x, y) => x + y, 0) / (a.length || 1));
  console.log(`${w} · 스틱 ${stick} · 미는 시간 ${on} s: 한 번에 간 거리 평균 ${m(gains.slice(0, 10)).toFixed(3)} m · 미는 동안 평균 빠르기 ${m(during.slice(0, 10)).toFixed(2)} m/s · 넘어짐 ${fell}`);
  G.world.free();
}
