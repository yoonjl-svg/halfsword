// speed_table.mjs — 덩이 5(느려짐 배율이 걷는 한도 뒤에도 듣게 · N-057)의 빠르기 표를 재는 탐침(재기만 · 12/16)
//  서 있다가 스틱을 한쪽으로 다 민 채 6 s 걷는다. 걷기 시작 뒤 3 ~ 6 s 의 평균 빠르기 · 1 s 에 간 거리 · 넘어짐을 판마다 한 줄(JSON)로 낸다.
//  node speed_table.mjs <칸 뿌리> <무기> [각본,각본 …] [판 수 = 8]
//  지침은 그 칸의 STAMINA.moveTired · moveSevere 를 읽어 이 몸의 stamina.speed 읽기만 덮어쓰고, 판금은 이 몸의 wearsPlate 만 참으로 덮어쓴다(게임 코드는 안 건드림 · 옛 몸 칸에서도 같은 대본).
const root = process.argv[2], w = process.argv[3] ?? 'longsword';
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { STAMINA } = await import(`${root}/src/config.js`);
const N = +(process.argv[5] ?? 8);
const r3 = (x) => (x == null ? null : +x.toFixed(3));
// y · x: 스틱(앞 + · 오른쪽 +) · tire: 1 지침 · 2 크게 지침 · plate: 판금
const SC = {
  fwd: { y: 1 },
  back: { y: -1 },
  side: { x: 1 },
  tire1: { y: 1, tire: 1 },
  tire2: { y: 1, tire: 2 },
  plate: { y: 1, plate: true },
  tire1Plate: { y: 1, tire: 1, plate: true },
  tire1Back: { y: -1, tire: 1 },
  tire2Back: { y: -1, tire: 2 },
  plateBack: { y: -1, plate: true },
};
const only = process.argv[4] && process.argv[4] !== 'all' ? process.argv[4].split(',') : Object.keys(SC);
for (const name of only) {
  const s = SC[name];
  for (let i = 0; i < N; i++) {
    const G = newRound({ walls: false, seed: i + 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } });
    G.ai.update = () => {};
    const P = G.player;
    const T0 = 2.5 + i * 0.05, sp = s.tire === 1 ? STAMINA.moveTired : s.tire === 2 ? STAMINA.moveSevere : 1;
    if (s.tire) Object.defineProperty(P.stamina, 'speed', { get: () => sp, configurable: true });
    if (s.plate) P.wearsPlate = () => true;
    const y = s.y ?? 0, x = s.x ?? 0;
    G.before = () => {
      const on = G.t >= T0;
      P.move.set(on ? x : 0, on ? y : 0); P.stickX = on ? x : 0; P.stickY = on ? y : 0;
    };
    let p0 = null, u = null, fell = false, fellAt = null, d1 = null, d3 = null, d6 = null;
    while (G.t < T0 + 6.0) {
      G.step();
      if (P.state !== 'stand') { fell = true; fellAt = G.t - T0; break; }
      if (G.t < T0) continue;
      const c = P.bodies.pelvis.translation();
      if (!p0) { p0 = { x: c.x, z: c.z }; const f = P.forward(), r = P.right(); const m = Math.hypot(x, y); u = { x: (f.x * y + r.x * x) / m, z: (f.z * y + r.z * x) / m }; }
      const d = (c.x - p0.x) * u.x + (c.z - p0.z) * u.z, t = G.t - T0;
      if (d1 == null && t >= 1 - 1e-9) d1 = d;
      if (d3 == null && t >= 3 - 1e-9) d3 = d;
      if (t >= 6 - 1e-6) d6 = d;
    }
    console.log(JSON.stringify({ cell: root.split('/').pop(), w, name, i, sp, fell, fellAt: r3(fellAt), d1: r3(d1), v36: r3(d3 != null && d6 != null ? (d6 - d3) / 3 : null) }));
    G.world.free();
  }
}
