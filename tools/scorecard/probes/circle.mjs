// circle.mjs — 가만히 선 상대 곁을 옆으로만 걷기 (사람 몸 · 칼질 없음 · 스틱 0.5 · 0.7 · 1.0 × 좌우 × 거리 열여섯 = 96 판). 칸마다 '넘어진 판/판 v 평균 빠르기(m/s)'
//  node circle.mjs <칸 뿌리> <유파> <무기> [첫 씨앗=1] [거리 더함 m=0] [secs=5]   (physics2_proto/r103/circle.mjs 를 옮김 · 걸음의 수는 밖에서 cfg.mjs 로)
const [root, school, weapon] = process.argv.slice(2); const s0 = +(process.argv[5] ?? 1), dg = +(process.argv[6] ?? 0), secs = +(process.argv[7] ?? 5);
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const { allNodeIds, kitFromNodes } = await import(root + '/src/skill_tree_data.js');
const K = CONFIG.TIME.k; CONFIG.ARENA.startHold = 0; const R = {};
for (const mag of [0.5, 0.7, 1]) for (const s of [1, -1]) { let n = 0, f = 0, ts = [], sp = 0, m = 0;
  for (let i = 0; i < 16; i++) { const gap = 1.5 + dg + 0.1 * i;
    const G = newRound({ weapon, weapon2: 'longsword', seed: s0 + i, gap, walls: false, kit: kitFromNodes(school, allNodeIds(school)), onFighter(x) { if (x.index === 0) x.humanInput = true; } });
    const P = G.player, E = G.enemy; G.ai.update = () => E.move.set(0, 0); P.skill.autoGuard = true; let fell = null, d = 0, prev = null, tt = 0;
    for (let t = 0; t < K; t += DT) { P.move.set(0, 0); P.stickX = P.stickY = 0; G.step(); }
    for (let t = 0; t < secs * K; t += DT) { P.move.set(mag * s, 0); P.stickX = mag * s; P.stickY = 0; G.step(); const c = P.bodies.pelvis.translation(); if (prev && t > K) { d += Math.hypot(c.x - prev.x, c.z - prev.z); tt += DT; } prev = { x: c.x, z: c.z }; if (P.state !== 'stand') { fell = t / K; break; } }
    G.world.free(); n++; if (fell != null) { f++; ts.push(fell.toFixed(1)); } if (tt > 0) { sp += d / tt; m++; } }
  R[`${mag}${s > 0 ? '+' : '-'}`] = `${f}/${n} v${(sp / (m || 1)).toFixed(2)}`; }
console.log(`circle ${school} ${weapon} | ` + Object.entries(R).map(([k, v]) => `${k}: ${v}`).join(' · '));
