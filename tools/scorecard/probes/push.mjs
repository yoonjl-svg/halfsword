// push.mjs — 서 있다가 스틱을 앞 / 옆 / 뒤로 T 초(0.35 · 0.6 · 1.0) 민 거리 + 놓은 뒤 1.5 s 에 흘러간 거리 (사람 몸 · 여섯 판 평균 m)
//  node push.mjs <칸 뿌리> <유파> <무기> [첫 씨앗=1] [거리 더함 m=0]   (physics2_proto/r103/push.mjs 를 옮김)
const [root, school, weapon] = process.argv.slice(2); const s0 = +(process.argv[5] ?? 1), dg = +(process.argv[6] ?? 0);
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs'); const { allNodeIds, kitFromNodes } = await import(root + '/src/skill_tree_data.js');
const K = CONFIG.TIME.k; CONFIG.ARENA.startHold = 0; const o = [];
for (const [nm, mx, my, gap] of [['앞', 0, 1, 6], ['옆', 1, 0, 2.5], ['뒤', 0, -1, 2.5]]) for (const T of [0.35, 0.6, 1.0]) { let d = 0, stop = 0, f = 0; const N = 6;
  for (let i = 0; i < N; i++) { const G = newRound({ weapon, weapon2: 'longsword', seed: s0 + i, gap: gap + dg + 0.05 * i, walls: false, kit: kitFromNodes(school, allNodeIds(school)), onFighter(x) { if (x.index === 0) x.humanInput = true; } });
    const P = G.player; G.ai.update = () => G.enemy.move.set(0, 0); P.skill.autoGuard = true; const S = (x, y) => { P.move.set(x, y); P.stickX = x; P.stickY = y; };
    for (let t = 0; t < (1 + 0.03 * i) * K; t += DT) { S(0, 0); G.step(); } const a = { ...P.bodies.pelvis.translation() }; for (let t = 0; t < T * K; t += DT) { S(mx, my); G.step(); } const b = { ...P.bodies.pelvis.translation() }; for (let t = 0; t < 1.5 * K; t += DT) { S(0, 0); G.step(); } const c = P.bodies.pelvis.translation(); d += Math.hypot(b.x - a.x, b.z - a.z) / N; stop += Math.hypot(c.x - b.x, c.z - b.z) / N; if (P.state !== 'stand') f++; G.world.free(); }
  o.push(`${nm}${T} ${d.toFixed(3)}+${stop.toFixed(3)}${f ? ' 넘어짐' + f : ''}`); }
console.log(`push ${school} ${weapon} | ${o.join(' · ')}`);
