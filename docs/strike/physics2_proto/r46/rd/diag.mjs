// r46 읽는 쪽 진단 — 가까운 장면 한 판(씨앗 · 무기)에서 스텝 a ~ b 동안 칼날 ↔ 과녁 토막 쌍의 엔진 닿음(닿음 수 · 푸는 닿음 수 · 충격량)과 장부 · 뼈 콜라이더를 찍음. 읽기만.
//  node diag.mjs --root=<칸> --seed=4015 --w=rapier --part=chest --a=20 --b=45
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, rng } = await imp('tools/sim/wb_measure.mjs'); const THREE = H.THREE; const M = makeMeasure(H);
const s = +args.seed, W = String(args.w ?? 'rapier'), A = +(args.a ?? 20), Bk = +(args.b ?? 45), PART = String(args.part ?? 'chest');
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
const tipOf = (P) => { const a = new THREE.Vector3(0, 1, 0).applyQuaternion(P.sword.rotation()); return new THREE.Vector3().copy(P.sword.translation()).addScaledVector(a, P.weaponCfg.hiltLength + P.weaponCfg.bladeLength); };
const tapDist = (G, P, E) => { const tip = tipOf(P); let best = Infinity; for (const n in E.bodies) { const col = E.bodies[n].collider(0); if (!col || !G.combat.info.get(col.handle)) continue; const pj = col.projectPoint(tip, false); const d = tip.distanceTo(new THREE.Vector3().copy(pj.point)); best = Math.min(best, pj.isInside ? -d : d); } return best; };
const STOP = {}; let tries = 0, best = null;
for (;;) { let d = null; try { M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 0, wb: true, onTap: (G, P, E) => { d = tapDist(G, P, E); M.freeWorld(G); throw STOP; } }); } catch (e) { if (e !== STOP) throw e; } if (best == null || d > best.d) best = { d, gn }; if (d > 0.05 || ++tries > 9) break; gn += Math.max(0.02, 0.06 - d); }
M.runThrust(s, W, { gap: best.gn, pelvisGap: best.gn, post: 0.5, wb: true, onTap: (G, P, E) => {
  const C = G.combat; const vcol = E.bodies[PART].collider(0); let k = 0; const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) {
    if (k >= A && k <= Bk) { let nc = 0, ns = 0, J = 0; for (const bc of P.swordColliders) { if (C.info.get(bc.handle)?.part !== 'blade') continue; world.contactPair(bc, vcol, (m) => { nc += m.numContacts(); ns += m.numSolverContacts(); for (let i = 0; i < m.numContacts(); i++) J += m.contactImpulse(i); }); }
      const pk = `${P.index}:${vcol.handle}`; const p = C.pierce.get(pk); const v = P.sword.linvel();
      console.log(k, 'open', !!p, 'bone', p?.eng?.kind ?? '-', 'broke', p?.boneOff ?? '-', '| 칼날↔토막 닿음', nc, '푸는', ns, 'J', J.toFixed(3), '| 칼 빠르기', Math.hypot(v.x, v.y, v.z).toFixed(3)); }
    oAS(world, eq); k++;
  };
} });
