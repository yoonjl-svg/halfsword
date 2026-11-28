// T6 까닭 가르기 (읽기만): 가까운 장면 탭 뒤 스텝마다 칼날이 상대 몸 안 1 cm 넘는지 · 탭이 살아 있는지 · 두 골반이 탭 때보다 얼마나 움직였는지(P→E 방향)
// node t6diag.mjs --root=<칸> --w=rapier --seeds=4001-4040
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const M = makeMeasure(H); const DT = H.DT;
const W = String(args.w ?? 'rapier'); const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
function bl(f) { const c = f.weaponCfg; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(f.sword.rotation())); const b0 = v3(f.sword.translation()).addScaledVector(ax, c.hiltLength); return { ax, b0, L: c.bladeLength }; }
function depthIn(G, P, E) { const b = bl(P); let dm = 0, ln = 0; const pt = new THREE.Vector3();
  for (const [h, inf] of G.combat.info) { if (inf.fighter !== E || inf.kind === 'weapon') continue; const col = G.world.getCollider(h); if (!col) continue;
    for (let i = 0; i < 50; i++) { pt.copy(b.b0).addScaledVector(b.ax, b.L * (i + 0.5) / 50); if (col.containsPoint(pt)) { ln += b.L / 50; const pj = col.projectPoint(pt, false); if (pj) dm = Math.max(dm, pt.distanceTo(v3(pj.point))); } } }
  return args.len ? ln : dm; }
const CFG = await imp('src/config.js'); if (args.post && CFG.PIERCE) Object.assign(CFG.PIERCE.post, JSON.parse(String(args.post)));
const rows = [];
for (const s of seedList(String(args.seeds ?? '4001-4040'))) {
  const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
  let st = null;
  const onTap = (G, P, E) => { const pp = v3(P.bodies.pelvis.translation()), ep = v3(E.bodies.pelvis.translation()); const u = ep.clone().sub(pp).setY(0).normalize(); st = { G, P, E, pp, ep, u, pre: depthIn(G, P, E), run: 0, best: 0, bestEnd: -1, tapEnd: null, inAtEnd: 0, inGuard: 0, guardSteps: 0, dP: 0, dE: 0, dPmax: 0 }; };
  const onStep = (G, P, E, i) => { if (!st) return; const d = depthIn(G, P, E); const tap = !!P.skill.tap; if (!tap && st.tapEnd == null) st.tapEnd = i;
    if (d > 0.01) { st.run++; if (st.run > st.best) { st.best = st.run; st.bestEnd = i; } } else st.run = 0;
    const pp = v3(P.bodies.pelvis.translation()), ep = v3(E.bodies.pelvis.translation()); st.dP = pp.clone().sub(st.pp).dot(st.u); st.dE = ep.clone().sub(st.ep).dot(st.u); st.dPmax = Math.max(st.dPmax, st.dP);
    if (!tap && i * DT > 1.0) { st.guardSteps++; if (d > 0.01) st.inGuard++; }
    st.inAtEnd = d; st.gap = ep.clone().sub(pp).setY(0).length(); st.led = G.combat.pierce?.size ?? 0; st.stE = E.state; };
  M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap, onStep });
  if (!st) continue;
  rows.push({ seed: s, gap0: +gn.toFixed(3), pre: +(st.pre * 100).toFixed(1), stuck: +(st.best * DT).toFixed(2), tapEnd: st.tapEnd == null ? null : +(st.tapEnd * DT).toFixed(2), guardInFrac: st.guardSteps ? +(st.inGuard / st.guardSteps).toFixed(2) : null, endIn: +(st.inAtEnd * 100).toFixed(1), dP: +(st.dP * 100).toFixed(1), dPmax: +(st.dPmax * 100).toFixed(1), dE: +(st.dE * 100).toFixed(1), gapEnd: +st.gap.toFixed(3), led: st.led, Estate: st.stE });
}
console.log(JSON.stringify(rows));
