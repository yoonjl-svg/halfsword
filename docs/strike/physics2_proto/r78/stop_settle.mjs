// stop_settle.mjs — 멈춤 고침: 스틱을 놓은 뒤 '선 몸'(걸러진 골반 빠르기 |vf| < 0.3 — 박차기 · 파고들기가 걸리는 문턱 burstStandV)이 되는 때와, 선 뒤의 흔들림을 재는 탐침(재기만 · 12/14)
//  node stop_settle.mjs <칸 뿌리> <무기> [trace <자리>]   → 여덟 자리(놓는 때를 0.07 s 씩 옮김)마다 한 줄(JSON): first30 = 처음 0.3 아래로 든 때 · late = 1.5 s 뒤 |vf| 의 가장 큰 값 · lateBack = 1.5 s 뒤 뒤쪽 빠르기의 가장 큰 값 · walkOff = 걷기 깃발이 꺼진 때 · d = 3 s 에 간 거리
const root = process.argv[2], w = process.argv[3] ?? 'longsword', trace = process.argv[4] === 'trace';
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const r3 = (x) => (x == null ? null : +x.toFixed(3));
for (let i = 0; i < 8; i++) { if (trace && i !== +(process.argv[5] ?? 0)) continue;
  const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {};
  const P = G.player, g = P.gait; const T0 = 2.5, T1 = T0 + 2.5 + i * 0.07;
  let p1 = null, f1 = null, first30 = null, late = 0, lateBack = 0, t30 = null, t25 = null, tWalkOff = null, last30 = null, last25 = null, dEnd = null, steps = 0, wasSw = false; const rows = [];
  G.before = () => { const y = G.t >= T0 && G.t < T1 ? 1 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  while (G.t < T1 + 3.0) {
    G.step(); if (P.state !== 'stand') break; if (G.t < T1) continue;
    const c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
    if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; }
    const dt = G.t - T1, vf = Math.hypot(g.vf.x, g.vf.z), d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z;
    const sw = !(g.legs.F.stance && g.legs.B.stance); if (sw && !wasSw) steps++; wasSw = sw;
    if (first30 == null && vf < 0.3) first30 = dt; if (dt > 1.5) { late = Math.max(late, vf); lateBack = Math.min(lateBack, v.x * f1.x + v.z * f1.z); } if (vf >= 0.3) last30 = dt; if (vf >= 0.25) last25 = dt;
    if (tWalkOff == null && !g.walking) tWalkOff = dt;
    dEnd = d;
    if (trace && i === +(process.argv[5] ?? 0) && Math.round(dt * 120) % 12 === 0) rows.push({ t: r3(dt), vf: r3(vf), vp: r3(v.x * f1.x + v.z * f1.z), d: r3(d), walking: g.walking, cmd: r3(Math.hypot(P.cmdVel.x, P.cmdVel.z)), sw });
  }
  console.log(JSON.stringify({ cell: root.split('/').pop(), w, i, first30: r3(first30), late: r3(late), lateBack: r3(lateBack), last30: r3(last30), last25: r3(last25), walkOff: r3(tWalkOff), steps, d: r3(dEnd) }));
  for (const r of rows) console.log(JSON.stringify(r));
  G.world.free();
}
