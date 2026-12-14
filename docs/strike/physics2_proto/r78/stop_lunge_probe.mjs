// stop_lunge_probe.mjs — 멈춤 고침의 둘째 반박(12/14)이 쓴 탐침(재기만): 2.5 s 걷다가 런지 걸음을 부탁하고 그 앞뒤로 스틱을 놓거나 · 반으로 줄이거나 · 옆 · 뒤로 바꿈
//  node stop_lunge_probe.mjs <칸 뿌리> <무기> [각본,각본 …]   → 각본마다 한 줄(JSON): 부탁한 때부터 0.3 · 0.6 · 1 · 2 s 에 간 거리(앞 d · 옆 s) · 가장 작은 clipK · 조종 속도가 한 스텝에 준 가장 큰 값
const root = process.argv[2], w = process.argv[3] ?? 'longsword';
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const mk = () => { const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {}; return G; };
const r3 = (x) => (x == null ? null : +x.toFixed(3));
// scenario: stick (sx,sy) before T1, (ax,ay) after T1+rel; lunge requested at T1 if lunge
const SC = {
  lungeRel:   { lunge: 0.45, rel: 0.08, a: [0, 0] },
  lungeHold:  { lunge: 0.45, rel: 0.08, a: [0, 1] },
  lungeHalf:  { lunge: 0.45, rel: 0.08, a: [0, 0.5] },
  half:       { rel: 0, a: [0, 0.5] },
  side:       { rel: 0, a: [1, 0] },
  back:       { rel: 0, a: [0, -1] },
  diag:       { rel: 0, a: [0.7, 0.7] },
  holdOnly:   { rel: 0, a: [0, 1] },
  lr0:  { lunge: 0.45, rel: 0.0, a: [0, 0] },
  lr4:  { lunge: 0.45, rel: 0.04, a: [0, 0] },
  lr15: { lunge: 0.45, rel: 0.15, a: [0, 0] },
  lr25: { lunge: 0.45, rel: 0.25, a: [0, 0] },
  lr40: { lunge: 0.45, rel: 0.40, a: [0, 0] },
  injRel:     { rel: 0, a: [0, 0], inj: 0.4 },
  sideHalf:   { rel: 0, a: [0.5, 0] },
};
const only = process.argv[4] ? process.argv[4].split(',') : Object.keys(SC);
for (const name of only) {
  const s = SC[name]; const G = mk(), P = G.player, g = P.gait; const T0 = 2.5, T1 = T0 + 2.5; if (s.inj != null) P.legHealth = s.inj;
  let reqd = false, p1 = null, f1 = null, r1 = null, fell = false, minClip = 1, cuts = 0, maxVf = -9, maxVs = 0, cmdJump = 0, prevC = null; const at = {}, sat = {};
  G.before = () => { let x = 0, y = 0; if (G.t >= T0 && G.t < T1 + s.rel) y = 1; else if (G.t >= T1 + s.rel) [x, y] = s.a; P.move.set(x, y); P.stickX = x; P.stickY = y;
    if (s.lunge && !reqd && G.t >= T1) { reqd = g.requestStep({ kind: 'lunge', fwd: s.lunge, duration: 0.3 }); } };
  while (G.t < T1 + 2.0) {
    if (s.inj != null) P.legHealth = s.inj; G.step(); if (P.state !== 'stand') { fell = true; break; }
    if (G.t < T1) continue;
    const c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
    if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; r1 = { x: -f.z, z: f.x }; }
    const d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z, ds = (c.x - p1.x) * r1.x + (c.z - p1.z) * r1.z;
    const vf = v.x * f1.x + v.z * f1.z; maxVf = Math.max(maxVf, vf); maxVs = Math.max(maxVs, Math.abs(v.x * r1.x + v.z * r1.z));
    if (g.clipK != null) minClip = Math.min(minClip, g.clipK);
    const cm = Math.hypot(P.cmdVel.x, P.cmdVel.z); if (prevC != null) cmdJump = Math.max(cmdJump, prevC - cm); prevC = cm;
    for (const q of [0.3, 0.6, 1, 2]) if (at[q] == null && G.t - T1 >= q - 1e-9) { at[q] = d; sat[q] = ds; }
  }
  console.log(JSON.stringify({ cell: root.split('/').pop(), w, name, reqd, fell, d03: r3(at[0.3]), d06: r3(at[0.6]), d10: r3(at[1]), d20: r3(at[2]), s10: r3(sat[1]), s20: r3(sat[2]), maxVf: r3(maxVf), maxVs: r3(maxVs), minClip: r3(minClip), maxCmdDropPerStep: r3(cmdJump) }));
  G.world.free();
}
