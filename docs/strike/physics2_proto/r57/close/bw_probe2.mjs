// 재는 대본: burst_whiff 장면(가슴 사이 1.6 · AI 멈춤) — 판 시작 정지 뒤 0.3 s 동안 쉬는 칼이 상대 몸에 닿는 수 · 가슴 · 골반 자리
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(root + '/tools/sim/harness_m.mjs');
const { ARENA } = CONFIG;
const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.6 });
G.ai.update = () => {}; G.enemy.strength = 0.7;
const hits = {}; const s0 = G.combat.strike.bind(G.combat); G.combat.strike = (pr, pt, pa) => { if (G.t >= ARENA.startHold) { const k = `${pr.w.fighter.index}->${pr.v.part}`; hits[k] = (hits[k] ?? 0) + 1; } return s0(pr, pt, pa); };
while (G.t < ARENA.startHold + 0.4) G.step();
const X = G.player, Y = G.enemy; const tr = (b) => b?.translation(); const f = (v) => v ? `${v.x.toFixed(2)},${v.y.toFixed(2)}` : '-';
console.log('d', X.foeDistance().toFixed(3), 'pelvis', f(tr(X.bodies.pelvis)), f(tr(Y.bodies.pelvis)), 'chest', f(tr(X.bodies.chest ?? X.bodies.torso)), f(tr(Y.bodies.chest ?? Y.bodies.torso)), 'hits', JSON.stringify(hits), 'Xhand', JSON.stringify(X.handOffset), 'Yhand', JSON.stringify(Y.handOffset));
G.world.free();
