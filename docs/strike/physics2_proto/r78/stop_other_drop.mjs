// stop_other_drop.mjs — 멈춤 고침: 스틱이 아닌 까닭으로 목표가 줄 때(지침 · 진흙 · 다친 다리 · 멍함)를 재는 탐침(재기만 · 12/14)
//  둘째 반박이 '안 잰 것'으로 적은 몫. 스틱은 쥔 채 2.5 s 걷다가 T1 에 까닭 하나를 걸고 3 s 를 본다. T1 을 여덟 자리(0.07 s 씩)로 옮겨 걸음의 여러 때를 훑는다.
//  node stop_other_drop.mjs <칸 뿌리> <무기> [각본,각본 …]   → 각본 · 자리마다 한 줄(JSON): 넘어짐 · T1 뒤 0.5 / 1 / 2 / 3 s 에 간 거리 · 2 ~ 3 s 평균 빠르기 · 조종 속도가 한 스텝에 준 가장 큰 값
//  지침 · 진흙은 조종 입력에 같은 자리에서 곱해지므로(fighter.driveBalance — terrainScale × stamina.speed) 하나로 잰다: 이 몸의 stamina.speed 읽기만 탐침이 덮어씀(게임 코드는 안 건드림)
const root = process.argv[2], w = process.argv[3] ?? 'longsword';
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const mk = () => { const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {}; return G; };
const r3 = (x) => (x == null ? null : +x.toFixed(3));
// stick: T0 부터 쥐는 스틱(앞 +) · sp: T1 부터의 지침 / 진흙 배율 · leg: T1 부터의 두 다리 기능 · daze: T1 에 한 번 거는 멍함
const SC = {
  tire7: { stick: 1, sp: 0.7 },
  tire4: { stick: 1, sp: 0.4 },
  tireBack: { stick: -1, sp: 0.4 },
  inj: { stick: 1, leg: 0.5 },
  daze: { stick: 1, daze: 1 },
  dazeStand: { stick: 0, daze: 1 },
};
const only = process.argv[4] ? process.argv[4].split(',') : Object.keys(SC);
for (const name of only) {
  const s = SC[name];
  for (let i = 0; i < 8; i++) {
    const G = mk(), P = G.player;
    const T0 = 2.5, T1 = T0 + 2.5 + i * 0.07;
    let spK = 1, hit = false, p1 = null, f1 = null, fell = false, fellAt = null, cmdJump = 0, prevC = null, vSum = 0, vN = 0;
    const at = {};
    Object.defineProperty(P.stamina, 'speed', { get: () => spK, configurable: true });
    G.before = () => {
      const y = G.t >= T0 ? s.stick : 0;
      P.move.set(0, y); P.stickX = 0; P.stickY = y;
      if (G.t >= T1) {
        if (s.sp != null) spK = s.sp;
        if (s.leg != null) { P.limbs.legF = s.leg; P.limbs.legB = s.leg; }
        if (s.daze != null && !hit) P.daze = s.daze;
        hit = true;
      }
    };
    while (G.t < T1 + 3.0) {
      G.step();
      if (P.state !== 'stand') { fell = true; fellAt = G.t - T1; break; }
      if (G.t < T1) continue;
      const c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
      if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; }
      const d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z;
      const cm = Math.hypot(P.cmdVel.x, P.cmdVel.z); if (prevC != null) cmdJump = Math.max(cmdJump, prevC - cm); prevC = cm;
      for (const q of [0.5, 1, 2, 3]) if (at[q] == null && G.t - T1 >= q - 1e-9) at[q] = d;
      if (G.t - T1 >= 2) { vSum += v.x * f1.x + v.z * f1.z; vN++; }
    }
    console.log(JSON.stringify({ cell: root.split('/').pop(), w, name, i, fell, fellAt: r3(fellAt), d05: r3(at[0.5]), d10: r3(at[1]), d20: r3(at[2]), d30: r3(at[3]), v23: r3(vN ? vSum / vN : null), cmdJump: r3(cmdJump) }));
    G.world.free();
  }
}
