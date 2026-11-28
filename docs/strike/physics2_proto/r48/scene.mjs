// r48 실제 장면 — 칼끝 장부의 살 속 버팀 갈래마다(칼끝 가름 · 축 마찰 · 빼기 · 옆 · 뼈 · 뚫리기 전 살갗) 걸린 스텝 · 상한이 자른 몫 · 준 힘 ÷ 값,
//  장부마다 칼이 살 속을 옆으로 간 거리(토막 좌표에서 들어온 점 E 와 지금 칼날 중심선 사이의 거리 · 최고). 읽기만: 게임 함수를 감싸 적을 뿐 · 힘 · 자리 · 빠르기를 걸지 않음.
//  node scene.mjs --root=<칸> --scene=near|fight [--w=rapier,longsword] [--seeds=…] [--secs=30] --json=<파일>
//  장면 꾸밈은 docs/strike/physics2_proto/r44/tools/pmeasure.mjs 그대로 (near = rng(s*7+1) 간격 · runThrust · fight = AI 대 AI walls)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = H.THREE; const { Combat } = await imp('src/combat.js'); const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE;
const M = makeMeasure(H); const DT = H.DT;
const SCENE = String(args.scene ?? 'near'); const WS = String(args.w ?? 'rapier,longsword').split(',');
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w); const Y = new THREE.Vector3(0, 1, 0);
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(4));
let ON = false, K = 0, RUN = null;
// 갈래 장부
const oPP = Combat.prototype.piercePush;
Combat.prototype.piercePush = function (p, sw, vb, X, n, J, s) {
  if (ON && RUN) {
    const mu = this.pierceMu(sw, vb, X, n);
    const ax = Y.clone().applyQuaternion(q3(sw.rotation())); const cfg = p.pr.w.fighter.weaponCfg;
    const tip = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength + cfg.bladeLength);
    const na = n.x * ax.x + n.y * ax.y + n.z * ax.z; const Q = PIERCE.post;
    let br, F;
    if (Math.abs(na) < 0.5) { br = 'side'; F = Q.side * (p.Lin > 0 ? p.Lin : PIERCE.sideMin); }
    else if (Math.hypot(X.x - tip.x, X.y - tip.y, X.z - tip.z) < 1e-5) {
      if (!p.pierced) { br = 'skin'; F = Math.min(p.FP, (p.FP / PIERCE.XP) * p.Lin); }
      else { const bone = (p.boneSteps || 0) > (p.__bs || 0); p.__bs = p.boneSteps || 0; br = bone ? 'bone' : 'cut'; F = Q.cut + (bone ? PIERCE.bone[p.zone].F : 0); }
    } else { br = na > 0 ? 'fric' : 'out'; F = (na > 0 ? Q.fric : Q.out) * p.Lin; }
    const b = (RUN.br[br] ||= { steps: 0, capped: 0, ratio: [], J: 0 });
    b.steps++; b.J += J; if (F > 0) { if (J < F * DT * (1 - 1e-6) && J >= mu * s * (1 - 1e-6)) b.capped++; b.ratio.push(+(J / (F * DT)).toFixed(4)); }
  }
  return oPP.call(this, p, sw, vb, X, n, J, s);
};
// 장부마다 옆으로 간 거리
const oPS = Combat.prototype.pierceStep;
Combat.prototype.pierceStep = function (world, p, dt) {
  const r = oPS.call(this, world, p, dt);
  if (ON && RUN && p.entered && p.Eb) {
    if (!p.__r) { p.__r = { W: RUN.W, seed: RUN.seed, att: p.pr.w.fighter.index, part: p.pr.v.part, k0: K, dev: 0, kDev: K, LinMax: 0, pierced: false, steps: 0 }; RUN.led.push(p.__r); }
    const R = p.__r; const sw = p.pr.w.body, vb = p.pr.v.body; const qi = q3(vb.rotation()).invert(); const ob = v3(vb.translation());
    const o = v3(sw.translation()).sub(ob).applyQuaternion(qi); const ax = Y.clone().applyQuaternion(q3(sw.rotation())).applyQuaternion(qi);
    const rel = p.Eb.clone().sub(o); rel.addScaledVector(ax, -rel.dot(ax)); const d = rel.length();
    R.steps++; if (d > (R.devAll || 0)) R.devAll = d; if (p.Lin > 0.005 && d > R.dev) { R.dev = d; R.kDev = K; R.LinAtDev = r4(p.Lin); } R.LinMax = Math.max(R.LinMax, p.Lin || 0); R.pierced = !!p.pierced; R.end = p.end ?? null;
  }
  return r; // dev = 칼날 중심선이 토막 안에 5 mm 넘게 든 스텝만 (빠져나가는 스텝 뺌) · devAll = 모든 스텝
};
const out = { scene: SCENE, pierce: PIERCE, runs: [] };
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
function hookStep(G) { const C = G.combat; const o = C.afterStep.bind(C); C.afterStep = function (w, e) { o(w, e); if (ON) K++; }; }
if (SCENE === 'near') {
  const seeds = seedList(args.seeds ?? '4001-4040');
  for (const W of WS) for (const s of seeds) {
    RUN = { W, seed: s, br: {}, led: [] }; ON = false; K = 0;
    const onTap = (G) => { hookStep(G); ON = true; K = 0; };
    const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
    M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap });
    ON = false; for (const L of RUN.led) { L.dev = r4(L.dev); L.devAll = r4(L.devAll); L.LinMax = r4(L.LinMax); }
    out.runs.push(RUN); RUN = null;
  }
} else {
  const seeds = seedList(args.seeds ?? '1-6'); const secs = +(args.secs ?? 30);
  for (const W of WS) for (const s of seeds) {
    const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI }); RUN = { W, seed: s, br: {}, led: [] }; hookStep(G); ON = true; K = 0;
    for (let i = 0; i < Math.round(secs / DT); i++) G.step();
    ON = false; for (const L of RUN.led) { L.dev = r4(L.dev); L.devAll = r4(L.devAll); L.LinMax = r4(L.LinMax); }
    out.runs.push(RUN); M.freeWorld(G); RUN = null;
  }
}
writeFileSync(String(args.json), JSON.stringify(out));
console.log(`${SCENE} ${WS} 판 ${out.runs.length} 장부 ${out.runs.reduce((a, r) => a + r.led.length, 0)}`);
