// mord_cap.mjs — 폼멜 찍기의 앞 반걸음 한도('두 가슴 상자가 맞닿는 데까지')가 실제로 걸리는 장면을 잼 (재기만): node mord_cap.mjs <뿌리>
//  가슴 사이 0.3 ~ 0.5 m 에 세우고 상대를 제자리에서 0 · 90 · −90°(옆으로 선 상대) 돌린 뒤 곧(0.02 s) 냄.
//  보는 것: 낼 때 실제 가슴 사이 · 걸은 반걸음 · 한도(가슴 사이 − 두 반 두께)가 걸음을 막았는가 · 맞은 자리 · 내가 넘어짐 · 상대가 그 걸음에 넘어짐/밀린 거리 · 두 가슴 사이 가장 작은 값
const root = process.argv[2];
const { newRound, DT, CONFIG, THREE } = await import(`${root}/tools/sim/harness_m.mjs`);
const { TRADITIONS } = await import(`${root}/src/schools.js`);
class Still { constructor(me, foe) { this.me = me; this.foe = foe; } update() { this.me.move.set(0, 0); } }
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
const halfX = (f) => { const b = f.bodies.chest; for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); if (c.shapeType() === 1) return c.halfExtents().x; } return 0; };
function turn(f, deg) {
  const th = (deg * Math.PI) / 180, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), th), o = f.bodies.pelvis.translation(), O = new THREE.Vector3(o.x, o.y, o.z);
  for (const b of [...Object.values(f.bodies), f.sword]) { if (!b) continue; const p = b.translation(), r = b.rotation(); const v = new THREE.Vector3(p.x, p.y, p.z).sub(O).applyQuaternion(q).add(O); const R = q.clone().multiply(new THREE.Quaternion(r.x, r.y, r.z, r.w)); b.setTranslation({ x: v.x, y: v.y, z: v.z }, true); b.setRotation({ x: R.x, y: R.y, z: R.z, w: R.w }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  f.heading += th;
}
for (const deg of [0, 90, -90]) for (const gap of [0.3, 0.35, 0.4, 0.45, 0.5]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed: 7, walls: false, AIClass: Still });
  const P = g.player, E = g.enemy; P.skill.corr = CONFIG.SKILL.corr; P.skill.autoGuard = true; P.canShove = true; P.foe = E; E.foe = P;
  if (deg) turn(E, deg);
  for (let i = 0; i < Math.round(0.02 / DT); i++) g.step();
  const g0 = cg(P, E), cap = g0 - halfX(P) - halfX(E), e0 = { ...E.bodies.pelvis.translation() }; const hits = [];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === P) hits.push(`${r.zone}:${pr.w.part}:${Math.round(r.energy)}`); };
  const ok = P.skill.secret({ S: TRADITIONS.german.playerSecret, ctx: { ev: 'press' } });
  let fell = false, efell = false, gmin = g0, stiff = false, n = 0;
  for (let i = 0; i < Math.round(3 / DT) && P.skill.sec; i++) { g.step(); n++; if (P.state !== 'stand') fell = true; if (E.state !== 'stand' && !hits.length) efell = true; gmin = Math.min(gmin, cg(P, E)); if (P.skill.sec?.stage === 'stiff') stiff = true; }
  const e1 = E.bodies.pelvis.translation(), cl = P.instantResult?.clip;
  console.log(`상대 ${String(deg).padStart(3)}° · 세운 ${gap}: 낼 때 ${g0.toFixed(2)} m · 한도 ${cap.toFixed(2)} · 걸음 ${cl?.step ?? '-'}${cl && cl.step >= cap - 0.005 && cl.step < 0.3 ? ' (한도가 막음)' : ''} · 냄 ${ok} · 맞음 [${hits.join(' ')}] · 내 넘어짐 ${fell} · 맞기 앞 상대 넘어짐 ${efell} · 굳음까지 ${stiff} · 가슴 사이 가장 작음 ${gmin.toFixed(2)} · 상대 골반 옮김 ${Math.hypot(e1.x - e0.x, e1.z - e0.z).toFixed(2)} m`);
  g.world.free();
}
