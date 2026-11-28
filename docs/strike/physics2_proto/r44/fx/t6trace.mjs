// 한 판 자취 (읽기만): 탭 뒤 스텝마다 칼날 몸 안 길이 · 깊이 · 탭 t · 칼끝 축 상대 빠르기 · 두 골반 간격 · 손 목표와 실제 손의 차
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const M = makeMeasure(H); const DT = H.DT;
const W = String(args.w ?? 'rapier'); const s = +(args.seed ?? 4007); const every = +(args.every ?? 6); const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
let u = null, P0 = null, E0 = null;
const onTap = (G, P, E) => { const pp = v3(P.bodies.pelvis.translation()), ep = v3(E.bodies.pelvis.translation()); u = ep.clone().sub(pp).setY(0).normalize(); P0 = pp; E0 = ep; };
const onStep = (G, P, E, i) => { if (i % every) return; const c = P.weaponCfg; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(P.sword.rotation())); const b0 = v3(P.sword.translation()).addScaledVector(ax, c.hiltLength); const tip = b0.clone().addScaledVector(ax, c.bladeLength);
  let len = 0, dm = 0, part = ''; const pt = new THREE.Vector3();
  for (const [h, inf] of G.combat.info) { if (inf.fighter !== E || inf.kind === 'weapon') continue; const col = G.world.getCollider(h); let n = 0; for (let k = 0; k < 100; k++) { pt.copy(b0).addScaledVector(ax, c.bladeLength * (k + 0.5) / 100); if (col.containsPoint(pt)) { n++; const pj = col.projectPoint(pt, false); dm = Math.max(dm, pt.distanceTo(v3(pj.point))); } } if (n) { len += n * c.bladeLength / 100; part += inf.part + ' '; } }
  const vt = P.sword.velocityAtPoint(tip), ve = E.bodies.chest.velocityAtPoint(tip); const sAx = (vt.x - ve.x) * ax.x + (vt.y - ve.y) * ax.y + (vt.z - ve.z) * ax.z;
  const gap = v3(E.bodies.pelvis.translation()).sub(v3(P.bodies.pelvis.translation())).setY(0).length();
  const hand = v3(P.sword.translation()).sub(v3(P.bodies.pelvis.translation())).dot(u);
  const led = [...(G.combat.pierce?.values() ?? [])].map((p) => `${p.pierced ? 'P' : p.entered ? 'E' : 'o'}${(p.Lin * 100).toFixed(0)}`).join(',');
  console.log(`t ${(i * DT).toFixed(2)} tap ${P.skill.tap ? P.skill.tap.t.toFixed(2) : '-'} len ${(len * 100).toFixed(1)} d ${(dm * 100).toFixed(1)} ${part}| sAx ${sAx.toFixed(2)} gap ${gap.toFixed(3)} handFwd ${hand.toFixed(3)} tipFwd ${tip.clone().sub(v3(P.bodies.pelvis.translation())).dot(u).toFixed(3)} dP ${(v3(P.bodies.pelvis.translation()).sub(P0).dot(u)*100).toFixed(1)} dEp ${(v3(E.bodies.pelvis.translation()).sub(E0).dot(u)*100).toFixed(1)} dEc ${(v3(E.bodies.chest.translation()).sub(E0).dot(u)*100).toFixed(1)} led ${led} Pst ${P.state} gait ${P.gait?.req?.kind ?? '-'}`); };
M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: +(args.post ?? 2.0), wb: true, onTap, onStep });
