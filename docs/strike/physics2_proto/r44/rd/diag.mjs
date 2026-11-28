// 진단: 한 판에서 스텝마다 칼날 ↔ 상대 토막: 중심선 안 깊이 · 엔진 solver 닿음 · 옛 가르는 장부 · 칼끝 장부 (읽기만)
// node diag.mjs --root=<칸> --scene=near|fight --w=rapier --seed=4011 [--k0=0 --k1=400] [--part=abdomen]
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const M = makeMeasure(H);
const W = String(args.w ?? 'rapier'); const s = +(args.seed ?? 4011); const k0 = +(args.k0 ?? 0), k1 = +(args.k1 ?? 1e9); const PART = args.part ? String(args.part) : null;
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
let k = 0;
function hook(G, pairs) { const C = G.combat; const o = C.afterStep.bind(C); C.afterStep = function (world, eq) { o(world, eq); if (k >= k0 && k <= k1) for (const [att, vic] of pairs) { if (!att.sword) continue; const cfg = att.weaponCfg; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(att.sword.rotation())); const b0 = v3(att.sword.translation()).addScaledVector(ax, cfg.hiltLength);
  for (const [h, inf] of C.info) { if (inf.fighter !== vic || inf.kind === 'weapon') continue; if (PART && inf.part !== PART) continue; const col = world.getCollider(h); let n = 0, dm = 0; for (let i = 0; i < 100; i++) { const pt = b0.clone().addScaledVector(ax, cfg.bladeLength * (i + 0.5) / 100); if (col.containsPoint(pt)) { n++; const pj = col.projectPoint(pt, false); dm = Math.max(dm, pt.distanceTo(v3(pj.point))); } } if (!n) continue;
   let sc = 0, nc = 0, J = 0, dist = 1; for (const bc of att.swordColliders) { if (C.info.get(bc.handle)?.part !== 'blade') continue; world.contactPair(bc, col, (m) => { sc += m.numSolverContacts(); nc += m.numContacts(); for (let q = 0; q < m.numContacts(); q++) { J += m.contactImpulse(q); dist = Math.min(dist, m.contactDist(q)); } }); }
   const cut = [...C.cutting.entries()].filter(([kk, c]) => c.vc === h && c.pr?.w?.fighter === att).map(([kk, c]) => `cut(app ${c.applied ? 1 : 0} stuck ${c.stuck ? 1 : 0})`).join(',');
   const led = C.pierce?.get(`${att.index}:${h}`);
   console.log(`k ${k} att ${att.index} ${inf.part} in ${(n).toString().padStart(3)} d ${(dm * 100).toFixed(1)}cm sc ${sc} nc ${nc} J ${J.toFixed(3)} dist ${dist.toFixed(3)} ${cut} ${led ? `led(ent ${led.entered ? 1 : 0} pier ${led.pierced ? 1 : 0} Lin ${(led.Lin * 100).toFixed(1)} end ${led.end ?? '-'})` : ''} ghost ${att.instantGhost > 0 || att.holdGhost > 0 ? 1 : 0} vic ${vic.state} thr ${att.skill?.thrustPush ? 1 : 0}`); } }
  k++; }; }
if (args.scene === 'fight') { const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI }); hook(G, [[G.player, G.enemy], [G.enemy, G.player]]); for (let i = 0; i < Math.min(3600, k1 + 2); i++) G.step(); }
else { const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } }; const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; } M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap: (G, P, E) => { k = 0; hook(G, [[P, E]]); } }); }
