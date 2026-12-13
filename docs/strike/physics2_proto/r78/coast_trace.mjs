// coast_trace.mjs — 3 s 걷다가 스틱을 놓은 뒤: 조종 속도 · 골반 앞 빠르기 · 간 거리 · 뗀 발(걸음 갈래)을 0.1 s 마다 — 놓은 뒤 흘러가는 거리의 까닭 가르기 (재기만 · 감사 12/13)
//  node coast_trace.mjs <뿌리> <무기> [스틱=1]
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? 1);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {};
const P = G.player, g = P.gait, T0 = 2.5, T1 = T0 + 3; let p1 = null, f1 = null; const prev = { F: true, B: true }; const ev = [], rows = []; let cmd0At = null, dCmd0 = null, lifts = { walk: 0, catch: 0, settle: 0, other: 0 }, liftsAfter0 = 0;
G.before = () => { const y = G.t >= T0 && G.t < T1 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
while (G.t < T1 + 2.5) { G.step(); if (G.t < T1) { for (const k of ['F', 'B']) prev[k] = g.legs[k].stance; continue; }
  const t = G.t - T1, c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
  if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; }
  const d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z, vf = v.x * f1.x + v.z * f1.z, cmd = P.cmdVel ? Math.hypot(P.cmdVel.x, P.cmdVel.z) : 0;
  if (cmd0At == null && cmd < 1e-3) { cmd0At = t; dCmd0 = d; }
  for (const k of ['F', 'B']) { const l = g.legs[k]; if (prev[k] && !l.stance) { const kind = l.kind in lifts ? l.kind : 'other'; lifts[kind]++; if (cmd0At != null) liftsAfter0++; ev.push(`${t.toFixed(2)} 뗌 ${k} ${l.kind}`); } if (!prev[k] && l.stance) ev.push(`${t.toFixed(2)} 디딤 ${k}`); prev[k] = l.stance; }
  if (Math.round(t * 120) % 12 === 0) rows.push(`${t.toFixed(1)}: 조종 ${cmd.toFixed(2)} · 골반 ${vf.toFixed(2)} · 간 ${d.toFixed(2)} · ${g.walking ? '걷기' : '서기'}`);
  if (P.state !== 'stand') { ev.push(`${t.toFixed(2)} 넘어짐`); break; } }
console.log(`${root.split('/').pop()} · ${w}: 조종 속도가 0 이 된 때 ${cmd0At?.toFixed(2)} s(그때까지 간 ${dCmd0?.toFixed(2)} m) · 놓은 뒤 뗀 발 — 걷는 ${lifts.walk} · 받아 딛기 ${lifts.catch} · 고쳐 딛기 ${lifts.settle} · 그 밖 ${lifts.other} (조종 0 뒤에 뗀 ${liftsAfter0})`);
console.log('  ' + rows.join('\n  ')); console.log('  ' + ev.join(' / '));
