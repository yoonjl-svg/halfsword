// pulse_back.mjs — 끊어 밀기를 한 번씩 뜯어 봄(재기만 · 12/14): 민 시간 on · 쉰 시간 off 로 열 번 — 판마다 간 거리 · 박찬 걸음이 걸린 스텝 수 · 발을 뗀 수 · 밀기 시작할 때 골반 빠르기와 조종 속도
//  node pulse_back.mjs <칸 뿌리> <무기> <스틱 y> [on=0.6] [off=0.65]
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? -1), on = +(process.argv[5] ?? 0.6), off = +(process.argv[6] ?? 0.65);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {};
const P = G.player, g = P.gait, T0 = 2.5;
const pos = () => { const t = P.bodies.pelvis.translation(), f = P.forward(); return t.x * f.x + t.z * f.z; };
const rows = []; let k = -1, cur = null, fell = false;
G.before = () => { const t = G.t - T0; const ph = t < 0 ? -1 : Math.floor(t / (on + off)); const inOn = t >= 0 && t - ph * (on + off) < on; const y = inOn && ph < 10 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
  if (ph !== k && ph >= 0) { if (cur) { cur.d = +(pos() - cur.p0).toFixed(3); rows.push(cur); } const v = P.bodies.pelvis.linvel(); cur = { ph, p0: pos(), v0: +Math.hypot(v.x, v.z).toFixed(3), c0: +Math.hypot(P.cmdVel?.x ?? 0, P.cmdVel?.z ?? 0).toFixed(3), kick: 0, steps: 0 }; k = ph; } };
let prevAir = false;
while (G.t < T0 + 10.5 * (on + off)) { G.step(); if (P.state !== 'stand') fell = true; if (cur) { if (g.fastK > 1 && g.kickNow()) cur.kick++; const air = !g.legs.F.stance || !g.legs.B.stance; if (air && !prevAir) cur.steps++; prevAir = air; } }
const R = rows.slice(0, 10);
console.log(JSON.stringify({ cell: root.split('/').pop(), w, stick, on, off, fell, mean: +(R.reduce((a, r) => a + r.d, 0) / R.length).toFixed(3), d: R.map((r) => r.d), kickSteps: R.map((r) => r.kick), lifts: R.map((r) => r.steps), v0: R.map((r) => r.v0), c0: R.map((r) => r.c0) }));
