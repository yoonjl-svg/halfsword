// 다시 셈(따로 짠 셈): 가까운 장면에서 옆 버팀 스텝마다 상한이 묶였는지 · 준 힘 ÷ 값 · 장부마다 E 와 칼날(선분 · 무한 선) 거리 · 칼 축이 처음 축에서 돈 각
//  node scene_chk.mjs --root=<칸> --w=rapier --seeds=4001-4010 --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root)); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = H.THREE; const { Combat } = await imp('src/combat.js'); const { PIERCE } = await imp('src/config.js');
const M = makeMeasure(H); const DT = H.DT; const W = String(args.w ?? 'rapier');
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w); const Y = new THREE.Vector3(0, 1, 0);
let ON = false, K = 0; const side = { steps: 0, bound: 0, ratio: [] }; const led = new Map(); let seed = 0; let cur = null;
// 옆 갈래: pierceStep 안의 ⑤ 를 같은 상태에서 다시 셈 — 앞 갈래(칼끝 · 축)가 건 충격량 뒤의 빠르기가 필요하므로, piercePush 를 부를 때마다 그 차례를 셈
const oPP = Combat.prototype.piercePush;
Combat.prototype.piercePush = function (p, sw, vb, X, n, J, s) {
  if (ON && cur === p) {
    const ax = Y.clone().applyQuaternion(q3(sw.rotation()));
    const dot = n.x * ax.x + n.y * ax.y + n.z * ax.z;
    if (Math.abs(dot) < (args.tol ? +args.tol : 1e-6)) { // 옆 갈래는 축에 수직인 방향만 (축 갈래는 ±축)
      const cfg = p.pr.w.fighter.weaponCfg; const vcol = this._w.getCollider(p.pr.vc);
      const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); const g = this.pierceInside(vcol, b0, ax, cfg.bladeLength, p.pr.w.fighter.R);
      const Ls = g.inLen > 0 ? g.inLen : PIERCE.sideMin; const Fv = PIERCE.post.side * Ls; const mu = this.pierceMu(sw, vb, X, n);
      side.steps++; if (mu * s < Fv * DT * (1 - 1e-9)) side.bound++; side.ratio.push(J / (Fv * DT));
    }
  }
  return oPP.call(this, p, sw, vb, X, n, J, s);
};
const oPS = Combat.prototype.pierceStep;
Combat.prototype.pierceStep = function (world, p, dt) {
  this._w = world; cur = p; const r = oPS.call(this, world, p, dt); cur = null;
  if (ON && p.entered && p.Eb) {
    const key = p; let L = led.get(key); if (!L) { L = { seed, part: p.pr.v.part, k0: K, dLine: 0, dSeg: 0, ang: 0, angAtMax: 0, pierced: false }; led.set(key, L); }
    const sw = p.pr.w.body, vb = p.pr.v.body; const qi = q3(vb.rotation()).invert(); const ob = v3(vb.translation()); const cfg = p.pr.w.fighter.weaponCfg;
    const ax = Y.clone().applyQuaternion(q3(sw.rotation())).applyQuaternion(qi); const b0 = v3(sw.translation()).sub(ob).applyQuaternion(qi).addScaledVector(ax, cfg.hiltLength);
    const t = p.Eb.clone().sub(b0).dot(ax); const line = b0.clone().addScaledVector(ax, t); const seg = b0.clone().addScaledVector(ax, Math.max(0, Math.min(cfg.bladeLength, t)));
    const dl = p.Eb.distanceTo(line), ds = p.Eb.distanceTo(seg); const ang = Math.acos(Math.max(-1, Math.min(1, ax.dot(p.ub)))) * 180 / Math.PI;
    if (p.Lin > 0.005) { if (dl > L.dLine) { L.dLine = dl; L.angAtMax = ang; } L.dSeg = Math.max(L.dSeg, ds); }
    L.ang = Math.max(L.ang, ang); L.pierced = !!p.pierced;
  }
  return r;
};
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
for (const s of seedList(args.seeds ?? '4001-4010')) {
  seed = s; ON = false; K = 0;
  const onTap = (G) => { const C = G.combat; const o = C.afterStep.bind(C); C.afterStep = function (w, e) { o(w, e); if (ON) K++; }; ON = true; K = 0; };
  const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
  M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap }); ON = false;
}
const rs = side.ratio.slice().sort((a, b) => a - b); const L = [...led.values()]; const P = L.filter((l) => l.pierced);
const q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null; };
const dl = P.map((l) => l.dLine * 100), ds = P.map((l) => l.dSeg * 100);
const res = { side: { steps: side.steps, boundFrac: side.bound / side.steps, ratioMed: rs[rs.length >> 1] }, ledgers: L.length, pierced: P.length,
  dLine: [q(dl, 0.5), q(dl, 0.9), Math.max(...dl)], dSeg: [q(ds, 0.5), q(ds, 0.9), Math.max(...ds)], over10: P.filter((l) => l.dLine > 0.1).map((l) => ({ seed: l.seed, part: l.part, k0: l.k0, dLine: +(l.dLine * 100).toFixed(1), dSeg: +(l.dSeg * 100).toFixed(1), angAtMax: +l.angAtMax.toFixed(1) })) };
console.log(JSON.stringify(res, null, 1)); if (args.json) writeFileSync(String(args.json), JSON.stringify({ res, L }));
