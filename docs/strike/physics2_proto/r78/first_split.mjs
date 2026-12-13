// first_split.mjs — 첫걸음의 늦음을 몫으로 가름: 선 자리에서 스틱을 앞으로 밀 때 '조종 속도가 오르는 시간 · 걸음 시작 문턱 · 첫 발을 떼기 앞 무게 옮김'의 몫 (재기만 · 감사 12/13 공짜 실험 (나))
//  node first_split.mjs <뿌리> <무기> [스틱=1] [이름=값,이름=값 …]   — 뒤의 묶음은 GAIT 값을 이 판에서만 바꿈(임시 · 본판 값은 안 건드림). 한 줄(JSON)
//  내는 것: 걷기로 바뀐 때 · 첫 발이 뜬 때 · 디딘 때 · 골반이 뒤로 밀린 가장 큰 거리 · 앞 빠르기가 0.1 m/s 를 넘어 0.1 s 이어진 첫 때 · 처음 자리보다 1 cm 앞에 온 때 ·
//           0.2 · 0.35 · 0.6 s 에 간 거리(계속 밀 때) · 0.2 · 0.35 · 0.6 s 만 밀고 0.65 s 쉬기를 열 번 한 평균 거리 · 넘어짐 ·
//           3 s 걷다가 스틱을 놓은 뒤 멈출 때까지 흘러간 거리와 시간
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? 1), ovS = process.argv[5] ?? '';
const { GAIT } = await import(`${root}/src/config.js`);
const ov = {}; for (const kv of ovS.split(',').filter(Boolean)) { const [k, v] = kv.split('='); if (!(k in GAIT)) throw new Error(`GAIT.${k} 없음`); ov[k] = +v; GAIT[k] = +v; }
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const mk = () => { const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {}; return G; };
const r3 = (x) => (x == null ? null : +x.toFixed(3));
// ① 계속 밀기: 처음 0.9 s
const out = { root: root.split('/').pop(), w, stick, ov };
{ const G = mk(), P = G.player, g = P.gait; let T0 = Infinity, calm = 0; // 미는 때 = 2.5 s 뒤 두 발이 땅에 있고 골반이 0.03 m/s 보다 느린 채 0.5 s 이어진 때(자세 고쳐 딛기가 끝난 고요한 몸 · 늦어도 8 s)
  G.before = () => { const y = G.t >= T0 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  let p0 = null, f0 = null, walkAt = null, lift = null, land = null, back = 0, tPos = null, tFwd = null, run = 0; const dAt = {};
  while (G.t < T0 + 0.9) {
    G.step();
    if (T0 === Infinity) { const v = P.bodies.pelvis.linvel(); calm = g.legs?.F?.stance && g.legs?.B?.stance && Math.hypot(v.x, v.z) < 0.03 ? calm + 1 / 120 : 0; if ((G.t >= 2.5 && calm >= 0.5) || G.t >= 8) { T0 = G.t; out.t0 = +T0.toFixed(2); } continue; }
    const t = G.t - T0, c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
    if (!p0) { p0 = { x: c.x, z: c.z }; const f = P.forward(); f0 = { x: f.x, z: f.z }; }
    const d = (c.x - p0.x) * f0.x + (c.z - p0.z) * f0.z, vf = v.x * f0.x + v.z * f0.z;
    const sw = ['F', 'B'].filter((k) => g.legs?.[k] && !g.legs[k].stance);
    if (walkAt == null && g.walking) walkAt = t;
    if (lift == null && sw.length) lift = { t, leg: sw[0] };
    if (lift != null && land == null && !sw.length) land = t;
    back = Math.min(back, d);
    if (tPos == null && d > 0.01) tPos = t;
    if (vf > 0.1) { run += 1 / 120; if (tFwd == null && run >= 0.1) tFwd = t - run; } else run = 0;
    for (const q of [0.2, 0.35, 0.6]) if (dAt[q] == null && t >= q) dAt[q] = d;
  }
  Object.assign(out, { walkAt: r3(walkAt), liftAt: r3(lift?.t), liftLeg: lift?.leg, landAt: r3(land), back: r3(back), tFwd: r3(tFwd), tPos: r3(tPos), d20: r3(dAt[0.2]), d35: r3(dAt[0.35]), d60: r3(dAt[0.6]) });
  G.world.free(); }
// ② 끊어 밀기: 미는 시간 0.2 · 0.35 · 0.6 s · 쉬는 시간 0.65 s · 열 번
out.pulse = {}; out.fell = false;
for (const on of [0.2, 0.35, 0.6]) {
  const G = mk(), P = G.player, off = 0.65, T0 = 2.5; const gains = [];
  const pos = () => { const t = P.bodies.pelvis.translation(), f = P.forward(); return t.x * f.x + t.z * f.z; };
  let p0 = null, k = -1;
  G.before = () => { const t = G.t - T0; const ph = t < 0 ? -1 : Math.floor(t / (on + off)); const inOn = t >= 0 && t - ph * (on + off) < on; const y = inOn && ph < 10 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
    if (ph !== k && ph >= 0) { if (p0 != null) gains.push(pos() - p0); p0 = pos(); k = ph; } };
  while (G.t < T0 + 10.5 * (on + off)) { G.step(); if (P.state !== 'stand') out.fell = true; }
  out.pulse[on] = r3(gains.slice(0, 10).reduce((x, y) => x + y, 0) / Math.max(1, Math.min(10, gains.length)));
  G.world.free();
}
// ③ 걷다가 놓기: 스틱 앞으로 3 s 걷다가 놓은 뒤 — 0.5 · 1 · 1.5 · 3 s 뒤까지 흘러간 거리(앞쪽) · 앞 빠르기가 0.1 m/s 밑으로 내려와 0.2 s 이어진 첫 때 · 넘어졌는가
{ const G = mk(), P = G.player, T0 = 2.5, T1 = T0 + 3; let p1 = null, f1 = null, v1 = null, slow = 0, tStop = null; const cAt = {};
  G.before = () => { const y = G.t >= T0 && G.t < T1 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  while (G.t < T1 + 3.05) { G.step(); if (P.state !== 'stand') { out.coastFell = true; break; } if (G.t < T1) continue;
    const c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel(), t = G.t - T1;
    if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; v1 = v.x * f1.x + v.z * f1.z; }
    const d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z, vf = v.x * f1.x + v.z * f1.z;
    if (tStop == null) { slow = vf < 0.1 ? slow + 1 / 120 : 0; if (slow >= 0.2) tStop = t - slow; }
    for (const q of [0.5, 1, 1.5, 3]) if (cAt[q] == null && t >= q) cAt[q] = d; }
  Object.assign(out, { vAtRelease: r3(v1), coast05: r3(cAt[0.5]), coast10: r3(cAt[1]), coast15: r3(cAt[1.5]), coast30: r3(cAt[3]), coastStopS: r3(tStop), coastFell: !!out.coastFell });
  G.world.free(); }
console.log(JSON.stringify(out));
