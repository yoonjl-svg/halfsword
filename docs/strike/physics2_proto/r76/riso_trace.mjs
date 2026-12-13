// riso_trace.mjs — 먼 데서 낸 런지 뒤 몸 · 칼끝의 길 (재기만): node riso_trace.mjs <뿌리> <거리>
const root = process.argv[2], gap = +(process.argv[3] ?? 3.2);
const { newRound, CONFIG, DT, THREE } = await import(`${root}/tools/sim/harness_m.mjs`);
const { applyWeaponMeasure } = await import(`${root}/tools/sim/weapon_measures.mjs`);
const { PlayerSecretWatch } = await import(`${root}/src/secret.js`);
const { PlayerParryGuard } = await import(`${root}/src/parry_button.js`);
const K = CONFIG.TIME.k; CONFIG.SECRET.risolutoSlide = 0.6;
const G = newRound({ weapon: 'rapier', weapon2: 'longsword', gap, seed: 9 });
applyWeaponMeasure(G.ai, 'longsword');
const P = G.player, A = G.enemy; G.ai.update = () => {}; P.foe = A; A.foe = P;
for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.3) / DT); i++) G.step();
P.stamina.controller = new PlayerParryGuard(P, A);
const ps = new PlayerSecretWatch(P, A); ps.openWindow({ ev: 'risoluto', path: 'touch', held: 0 });
const o = ps.fire(); P.skill.secret(o);
const t0 = G.t; const tip = new THREE.Vector3();
const ow = G.combat.hooks.onWound;
G.combat.hooks.onWound = (att, vic, r, ...rest) => { ow?.(att, vic, r, ...rest); console.log(`  상처 @${((G.t - t0) / K).toFixed(3)} s: ${att === P ? '내가' : '상대가'} ${r.type} ${r.energy?.toFixed(1)} J 심각도 ${(r.severity ?? 0).toFixed(3)} 부위 ${r.part ?? r.region ?? r.body ?? '?'}`); };
const cg = () => Math.hypot(P.bodies.chest.translation().x - A.bodies.chest.translation().x, P.bodies.chest.translation().z - A.bodies.chest.translation().z);
for (let i = 0; i < Math.round(1.2 * K / DT); i++) {
  G.step();
  if (i % 12 === 0) {
    P.bladePoint(1, tip); const c = A.bodies.chest.translation();
    console.log(`${((G.t - t0) / K).toFixed(2)} s: 가슴 사이 ${cg().toFixed(2)} · 칼끝-가슴 ${Math.hypot(tip.x - c.x, tip.y - c.y, tip.z - c.z).toFixed(2)} · 칼끝 높이 ${tip.y.toFixed(2)} · 내 꼴 ${P.state} · 비기 ${P.skill.sec?.stage ?? '-'} · 걷는 중 ${!!P.gait?.walking} · 골반 높이 ${P.bodies.pelvis.translation().y.toFixed(2)} · 상대 꼴 ${A.state} · 상대 칼끝-내 가슴 ${(() => { const b = A.bladePoint(1); const m = P.bodies.chest.translation(); return Math.hypot(b.x - m.x, b.y - m.y, b.z - m.z).toFixed(2); })()}`);
  }
}
