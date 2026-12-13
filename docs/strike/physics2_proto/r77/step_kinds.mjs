// step_kinds.mjs — 일본 걸음의 디딤 꼴(걷는 디딤 · 받아 딛기 · 고쳐 딛기 …)과 빠르기를 방향마다: 후보가 걸음의 꼴을 바꾸는가 (재기만)
//  node step_kinds.mjs <뿌리> <무기> — 스틱 (앞 · 뒤 · 옆 · 비스듬히) × 크기 (0.45 · 1) · 상대 멀리 · 8 s · 흔듦 여덟(세운 거리)
const root = process.argv[2], w = process.argv[3] ?? 'uchigatana';
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const DIRS = { 앞: [0, 1], 뒤: [0, -1], 옆: [1, 0], '비스듬히 앞': [0.7, 0.7], '비스듬히 뒤': [0.7, -0.7] };
for (const [name, d] of Object.entries(DIRS)) for (const mag of [0.45, 1]) {
  const T = { n: 0, falls: 0, dist: 0, kinds: {}, reach: 0, reachN: 0, maxSpread: 0 };
  for (let v = 0; v < 8; v++) {
    const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 12 + 0.07 * v, AIClass: AI, persona: { proficiency: 4 } });
    const P = G.player; G.ai.update = () => {};
    G.before = () => { const k = G.t > 1.5 ? mag : 0; P.move.set(d[0] * k, d[1] * k); P.stickX = d[0] * k; P.stickY = d[1] * k; };
    const g = P.gait; let last = null, p0 = null, fell = false;
    while (G.t < 9.5) {
      G.step(); if (G.t < 1.5) continue;
      const t = P.bodies.pelvis.translation(); if (!p0) p0 = { x: t.x, z: t.z };
      const k = `${g.lastTDKind ?? '-'}@${(g.sinceTD ?? 0) < 0.02 ? 'new' : ''}`;
      if ((g.sinceTD ?? 1) < 1 / 120 + 1e-6 && g.lastTDKind) T.kinds[g.lastTDKind] = (T.kinds[g.lastTDKind] ?? 0) + 1;
      for (const s of ['F', 'B']) { const l = g.legs?.[s]; if (l?.hip && l?.plant && l.stance) { const r = Math.hypot(l.hip.x - l.plant.x, l.hip.z - l.plant.z); T.reach += r; T.reachN++; T.maxSpread = Math.max(T.maxSpread, r); } }
      if (P.state !== 'stand') fell = true;
      last = t;
    }
    T.n++; if (fell) T.falls++; else T.dist += Math.hypot(last.x - p0.x, last.z - p0.z);
    G.world.free();
  }
  const steps = Object.values(T.kinds).reduce((a, x) => a + x, 0);
  console.log(`${w} · ${name} · 스틱 ${mag}: 넘어짐 ${T.falls}/${T.n} · 빠르기 ${(T.dist / Math.max(1, T.n - T.falls) / 8).toFixed(2)} m/s · 디딤 ${(steps / T.n / 8).toFixed(2)} /s · 꼴 ${Object.entries(T.kinds).map(([k, n]) => `${k} ${(100 * n / steps).toFixed(0)}%`).join(' ')} · 딛은 발 ↔ 엉덩이 평균 ${(T.reach / T.reachN).toFixed(2)} · 가장 멂 ${T.maxSpread.toFixed(2)} m`);
}
