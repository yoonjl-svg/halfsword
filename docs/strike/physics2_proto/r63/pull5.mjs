// r59 뽑기 재기 — r49 t6 dig.mjs 의 가까운 찌르기 장면을 바탕으로, 맞은 뒤 0.8 s 동안 스텝마다 손 목표 · 손 · 골반 · 꿴 토막 · 몸 안 칼날 ·
//  판정 충격량 · 엔진 닿음 · 박힘 풀기 · 팔 관절 토크(어깨 · 팔꿈치 · 손목) · 팔이 칼에 축으로 낸 힘을 적는다.
//  hT = 손 목표 − 맞은 순간의 손 (축 몫). 게임 파일은 그대로. 반사실(--cf=D,T)은 (손 목표 = 맞은 순간의 손 자리 − 축 × D × min(1, t/T)) · 이 대본 안에서 친 쪽 싸움꾼 객체의 armIK 를 감싸 손 목표를 덮어쓴다(맞은 스텝부터만).
//  node pull.mjs --root=<칸> --w=rapier [--seeds=4001-4040] [--cf=0.3,0.3] --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const { Combat } = await imp('src/combat.js');
const M = makeMeasure(H); const DT = H.DT; const W = String(args.w ?? 'rapier');
const CF_AT = String(args.cfAt ?? 'hit'); // hit = 맞은 스텝부터 · stuck = 칼이 몸 안에서 멈춘(붙듦 시계가 걸린) 스텝부터
const CF = args.cf ? String(args.cf).split(',').map(Number) : null; // [D m, T s]
const WIN = Math.round(0.8 / DT), POST = Math.round(Number(args.post ?? 1.6) / DT); const EV = String(args.ev ?? ''); const GADD = Number(args.gapAdd ?? 0);
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(4)); const NS = 100;
function bladeLine(f) { const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); return { ax, b0, L: cfg.bladeLength, tip: b0.clone().addScaledVector(ax, cfg.bladeLength) }; }
const sdep = (col, pt) => { const pj = col.projectPoint(pt, false); if (!pj) return null; const d = Math.hypot(pj.point.x - pt.x, pj.point.y - pt.y, pj.point.z - pt.z); return pj.isInside ? d : -d; };
function inLen(vcol, bl) { let n = 0; const pt = new THREE.Vector3(); for (let i = 0; i < NS; i++) { pt.copy(bl.b0).addScaledVector(bl.ax, (bl.L * (i + 0.5)) / NS); if (vcol.containsPoint(pt)) n++; } return (n * bl.L) / NS; }
// 엔진 닿음: 칼 쪽이 받은 법선 충격량 벡터 (manifold normal = collider1 → collider2; flipped 면 뒤집힘) — r49 와 같은 셈 · 마찰 빠짐 [어림]
function cJ(world, a, b) { const out = new THREE.Vector3(); world.contactPair(a, b, (m, flipped) => { if (m.numSolverContacts() === 0) return; const n = v3(m.normal()); const sgn = flipped ? 1 : -1; for (let q = 0, k = m.numContacts(); q < k; q++) out.addScaledVector(n, sgn * Math.max(0, m.contactImpulse(q))); }); return out; }
function tapPhase(sk) { const tp = sk.tap; if (!tp) return 'none'; if (tp.abort) return 'abort'; if (tp.down) return 'down'; const K = tp.K, t = tp.t; return t < K.aim ? 'aim' : t < K.aim + K.extend ? 'extend' : t < K.aim + K.extend + K.hold ? 'hold' : 'recover'; }
const rotvecZ = (q) => { const w = Math.max(-1, Math.min(1, q.w)); let a = 2 * Math.acos(Math.abs(w)); const s = Math.sqrt(Math.max(1e-12, 1 - w * w)); const sg = w < 0 ? -1 : 1; return a < 1e-9 ? 2 * q.z * sg : (q.z / s) * a * sg; };

let run = null;
function anchorW(j) { const a = j.joint.anchor2(); return v3(a).applyQuaternion(q3(j.child.rotation())).add(v3(j.child.translation())); }
function elbowO() { return anchorW(run.P.jointByName.farmS); } function shO() { return anchorW(run.P.jointByName.uarmS); }
function Lof(bodies, O) { const L = new THREE.Vector3(); for (const b of bodies) { const m = b.mass(); const c = v3(b.worldCom()); const v = v3(b.linvel()), w = v3(b.angvel()); const R = q3(b.rotation()).multiply(q3(b.principalInertiaLocalFrame())); const I = v3(b.principalInertia()); const wl = w.clone().applyQuaternion(R.clone().invert()); const Iw = new THREE.Vector3(I.x * wl.x, I.y * wl.y, I.z * wl.z).applyQuaternion(R); L.add(Iw).add(c.sub(O).cross(v.multiplyScalar(m))); } return L; }
function Lof0(snap, bodies, O) { const hs = new Set(bodies.map((b) => b.handle)); const L = new THREE.Vector3(); for (const s of snap) { if (!hs.has(s.h)) continue; const wl = s.w.clone().applyQuaternion(s.R.clone().invert()); L.add(new THREE.Vector3(s.I.x * wl.x, s.I.y * wl.y, s.I.z * wl.z).applyQuaternion(s.R)).add(s.c.clone().sub(O).cross(s.v.clone().multiplyScalar(s.m))); } return L; }
function extT(bodies, O, vstep, dt) { const T = new THREE.Vector3(); const hs = new Set(bodies.map((b) => b.handle)); const all = run.grpS;
  for (let i = 0; i < all.length; i++) { const b = all[i]; if (!hs.has(b.handle)) continue; const m = b.mass(); const c = v3(b.worldCom()); const g = new THREE.Vector3(0, -9.81 * m * b.gravityScale() * dt, 0); T.add(c.clone().sub(O).cross(g));
    const vs = vstep?.[i]; if (vs) { const ld = b.linearDamping(), ad = b.angularDamping(); T.add(c.clone().sub(O).cross(vs.v.clone().multiplyScalar(-m * ld * dt))); const R = q3(b.rotation()).multiply(q3(b.principalInertiaLocalFrame())); const I = v3(b.principalInertia()); const wl = vs.w.clone().applyQuaternion(R.clone().invert()); T.add(new THREE.Vector3(I.x * wl.x, I.y * wl.y, I.z * wl.z).applyQuaternion(R).multiplyScalar(-ad * dt)); } }
  for (const d of DECL) { if (!hs.has(d.h)) continue; const c = d.p ?? v3(d.rb.worldCom()); if (d.kind === 'f') T.add(c.clone().sub(O).cross(d.v.clone().multiplyScalar(dt))); else if (d.kind === 't') T.add(d.v.clone().multiplyScalar(dt)); else if (d.kind === 'J') T.add(c.clone().sub(O).cross(d.v)); else T.add(d.v); }
  return T; }
function ikW(P, ax) { const g = P._ikGeo; if (!g) return null; const c = P.bodies.chest; const w = g.W.clone().applyQuaternion(q3(c.rotation())).add(v3(c.translation())); return r4(w.sub(H.handPos(P)).dot(ax)); }
function farmAng(P) { const j = P.jointByName.farmS; const qr = j.restInv.clone().multiply(q3(j.parent.rotation()).invert().multiply(q3(j.child.rotation()))); return rotvecZ(qr); }
// 판정이 칼에 건 충격량: afterStep 안의 applyImpulseAtPoint (칼 몸 · 친 쪽만) — 읽기만
let wrapped = false, inAS = false; let inMus = false; const WALK = args.walk != null ? Number(args.walk) : 0;
const DECL = []; let grpH = null; // {h, kind:'f'|'t'|'J'|'T', v, p}
let protoDone = false;
function wrapProto(rb) { if (protoDone) return; protoDone = true; const pr = Object.getPrototypeOf(rb);
  const rec = (kind, name) => { const o = pr[name]; pr[name] = function (a, b, w) { if (run?.on && grpH && grpH.has(this.handle) && !inMus) DECL.push({ h: this.handle, kind, v: v3(a), p: (name === 'addForceAtPoint' || name === 'applyImpulseAtPoint') ? v3(b) : null, rb: this }); return o.call(this, a, b, w); }; };
  rec('f', 'addForce'); rec('f', 'addForceAtPoint'); rec('t', 'addTorque'); rec('J', 'applyImpulse'); rec('J', 'applyImpulseAtPoint'); rec('T', 'applyTorqueImpulse'); }
function wrapRB(rb) { if (wrapped) return; wrapped = true; const proto = Object.getPrototypeOf(rb); const o = proto.applyImpulseAtPoint;
  proto.applyImpulseAtPoint = function (J, P, w) { if (inAS && run?.on && run.swH === this.handle) run.Jj.add(v3(J)); if (inAS && run?.on && run.segH === this.handle) run.JjSeg.add(v3(J)); return o.call(this, J, P, w); }; }
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre = null) { const r = oS.call(this, pr, point, passing, pre); if (run?.on && pr.w.fighter === run.P && pr.v.fighter === run.E) run.strikes.push({ k: run.k, passing: !!passing, r: !!r, part: pr.v.part, stuck: !!r?.stuck }); return r; };

function attach(G) {
  const C = G.combat, P = run.P, E = run.E; run.G = G; wrapProto(P.sword); wrapRB(P.sword); run.grpE = [P.bodies.farmS, P.sword]; run.grpS = [P.bodies.uarmS, P.bodies.farmS, P.sword]; grpH = new Set(run.grpS.map((b) => b.handle)); run.Lprev2 = null; DECL.length = 0; run.swH = P.sword.handle;
  run.P0 = v3(P.bodies.pelvis.translation()); run.E0 = v3(E.bodies.pelvis.translation()); run.dir = run.E0.clone().sub(run.P0).setY(0).normalize();
  run.mSw = P.sword.mass(); run.ldSw = P.sword.linearDamping();
  // 박힘 풀기: filterContactPair 안에서 지운 장부 = 풀기
  const oF = C.filterContactPair.bind(C); C.filterContactPair = function (c1, c2) { const n0 = C.cutting.size; const r = oF(c1, c2); if (run?.on && C.cutting.size < n0 && r === 1) run.relNow = true; return r; };
  // 어깨 (손 쓴 근육): manualMuscle 의 uarmS 토크와 상한 maxT
  const oMM = P.manualMuscle.bind(P); P.manualMuscle = function (j, k, d, maxT) { if (j.name !== 'uarmS' || !run?.on) return oMM(j, k, d, maxT); const rb = j.child; const oA = Object.getPrototypeOf(rb).addTorque; let t = null; rb.addTorque = function (T, w) { t = v3(T); return oA.call(this, T, w); }; inMus = true; try { return oMM(j, k, d, maxT); } finally { inMus = false; delete rb.addTorque; run.sh = t; run.shCap = maxT; } };
  // 팔꿈치 중력 보상
  const oEG = P.elbowGravity.bind(P); P.elbowGravity = function () { if (!run?.on) return oEG(); const rb = P.bodies.farmS; const oA = Object.getPrototypeOf(rb).addTorque; let t = null; rb.addTorque = function (T, w) { t = v3(T); return oA.call(this, T, w); }; inMus = true; try { return oEG(); } finally { inMus = false; delete rb.addTorque; run.elG = t; } };
  // 팔꿈치 모터 (엔진): 건 목표 · 빠르기 · k · d
  const jE = P.joints.find((j) => j.name === 'farmS'); run.jE = jE; const raw = jE.joint.rawSet;
  if (!raw.__r59) { raw.__r59 = true; const oc = raw.jointConfigureMotor.bind(raw); raw.jointConfigureMotor = function (h, axis, t, v, k, d) { if (run?.on && run.jE && h === run.jE.joint.handle) run.elM = { t, v, k, d }; return oc(h, axis, t, v, k, d); }; }
  // 손목: driveSword 안에서 칼에 건 토크
  const oDS = P.driveSword.bind(P); P.driveSword = function (...a) { if (!run?.on || !P.sword) return oDS(...a); const rb = P.sword; const oA = Object.getPrototypeOf(rb).addTorque; const t = new THREE.Vector3(); rb.addTorque = function (T, w) { t.add(v3(T)); return oA.call(this, T, w); }; try { return oDS(...a); } finally { delete rb.addTorque; run.wr = t.length(); } };
  // 반사실: 손 목표 덮어쓰기 (맞은 스텝 뒤만 · 창 안만)
  const oIK = P.armIK.bind(P); P.armIK = function (target, ...rest) { if (CF && run?.on && this._ikMain && run.cfK != null && run.k > run.cfK && run.k - run.cfK <= WIN) { const t = (run.k - run.cfK) * DT; target.copy(run.cfT0).addScaledVector(run.cfAx, -CF[0] * Math.min(1, t / CF[1])); run.cfUsed = (run.cfUsed ?? 0) + 1; } return oIK(target, ...rest); };
  { const cut = C.cutting; const oDel = cut.delete.bind(cut); cut.delete = function (key) { const c = cut.get(key); if (inAS && c && run?.on && c.pr.w.fighter === P) run.delNow = true; return oDel(key); }; }
  const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) {
    run.Jj = new THREE.Vector3(); run.JjSeg = new THREE.Vector3(); const vPre = P.sword ? v3(P.sword.linvel()) : null;
    if (run.on) pre(world, C, vPre);
    inAS = true; try { oAS(world, eq); } finally { inAS = false; }
    if (run.on && P.sword && run.cT) { const OE = run.OE, OS = run.OS; const LE1 = Lof(run.grpE, OE), LS1 = Lof(run.grpS, OS); if (run.snap0) { run.LE0 = Lof0(run.snap0, run.grpE, OE); run.LS0 = Lof0(run.snap0, run.grpS, OS); const jE = P.jointByName.farmS; const axw = new THREE.Vector3(0, 0, 1).applyQuaternion(q3(jE.parent.rotation())); const tE = LE1.clone().sub(run.LE0).sub(extT(run.grpE, OE, run.vstep, DT)).sub(run.cT.E).divideScalar(DT); const tS = LS1.clone().sub(run.LS0).sub(extT(run.grpS, OS, run.vstep, DT)).sub(run.cT.S).divideScalar(DT); run.amE = Math.abs(tE.dot(axw)); run.amS = tS.length(); } else { run.amE = null; run.amS = null; } }
    DECL.length = 0; if (run.on && P.sword) { const OE = elbowO(), OS = shO(); run.snap0 = run.grpS.map((b) => ({ h: b.handle, m: b.mass(), c: v3(b.worldCom()), v: v3(b.linvel()), w: v3(b.angvel()), R: q3(b.rotation()).multiply(q3(b.principalInertiaLocalFrame())), I: v3(b.principalInertia()) })); }
    if (run.on) per(world, C, vPre); run.relNow = false; run.delNow = false; run.vPost = P.sword ? v3(P.sword.linvel()) : null; run.k++;
  };
}
// world.step 직후 · 판정 앞: 엔진이 칼에 준 것 (닿음 · 관절)
function pre(world, C, vPre) {
  const { P, E } = run; run.Jc = new THREE.Vector3(); run.JcE = new THREE.Vector3();
  if (!P.sword) return;
  run.cT = { E: new THREE.Vector3(), S: new THREE.Vector3() }; run.vstep = run.grpS.map((b) => ({ v: v3(b.linvel()), w: v3(b.angvel()) }));
  { const OE = elbowO(), OS = shO(); run.OE = OE; run.OS = OS; const hS = new Set(run.grpS.map((b) => b.handle)); const hE = new Set(run.grpE.map((b) => b.handle));
    const cols = [...P.swordColliders, P.bodies.farmS.collider(0), P.bodies.uarmS.collider(0)].filter(Boolean);
    for (const col of cols) { const ob = col.parent()?.handle; world.contactPairsWith(col, (o) => { const obh = o.parent()?.handle; world.contactPair(col, o, (m, flipped) => { if (m.numSolverContacts() === 0) return; const n = v3(m.normal()); const sgn = flipped ? 1 : -1; const c1 = flipped ? o : col; const t1 = v3(c1.translation()), q1 = q3(c1.rotation());
      for (let i = 0, k = m.numContacts(); i < k; i++) { const im = Math.max(0, m.contactImpulse(i)); if (!im) continue; const lp = m.localContactPoint1(i); if (!lp) continue; const pw = v3(lp).applyQuaternion(q1).add(t1); const J = n.clone().multiplyScalar(sgn * im);
        if (hE.has(ob) && !hE.has(obh)) run.cT.E.add(pw.clone().sub(OE).cross(J)); if (hS.has(ob) && !hS.has(obh)) run.cT.S.add(pw.clone().sub(OS).cross(J)); } }); }); } }
  for (const sc of P.swordColliders) { world.contactPairsWith(sc, (o) => { const j = cJ(world, sc, o); run.Jc.add(j); const inf = C.info.get(o.handle); if (inf && inf.fighter === E && inf.kind !== 'weapon') run.JcE.add(j); }); }
}
function per(world, C, vPre) {
  const { P, E } = run; const k = run.k;
  // 맞은 순간 = 친 쪽 칼이 과녁에 처음 strike (가르는 장부 처음 닿음 · 튕김 판정 둘 다)
  if (run.hitK == null && run.strikes.some((x) => x.passing)) { run.hitK = k; run.hitPart = run.strikes.find((x) => x.passing).part; }
  // 장부 (P → E)
  let led = null; for (const [, c] of C.cutting) if (c.pr.w.fighter === P && c.pr.v.fighter === E && c.applied) { if (!led || c.stuckT > 0) led = c; }
  if (led && !run.led) run.led = led;
  if (run.hitK == null || !P.sword || !P.armed) { if (run.hitK != null && run.dropK == null && (!P.sword || !P.armed)) run.dropK = k - run.hitK; return; }
  const bl = bladeLine(P); const rel = k - run.hitK;
  if (rel === 0) { run.ax = bl.ax.clone(); run.hT0 = v3(P.handTarget); run.h0 = H.handPos(P); run.tip0 = bl.tip.clone(); run.seg = E.bodies[run.hitPart] ?? E.bodies.chest; run.hTmh0 = v3(P.handTarget).sub(H.handPos(P)).dot(bl.ax); run.segH = run.seg.handle; run.seg0 = v3(run.seg.translation()); run.Pp0 = v3(P.bodies.pelvis.translation()); run.Ep0 = v3(E.bodies.pelvis.translation()); if (CF_AT === 'hit') { run.cfK = k; run.cfT0 = H.handPos(P); run.cfAx = bl.ax.clone(); } run.stateHit = P.state; }
  if (CF_AT === 'stuck' && run.cfK == null && led && !(led.Eleft > 0) && led.stuckT > 0) { run.cfK = k; run.cfT0 = H.handPos(P); run.cfAx = bl.ax.clone(); }
  { const tp = P.skill.tap; if (tp && run.tapEnd == null) run.tapLive = rel; if (!tp && run.tapEnd == null && rel > 0) run.tapEnd = rel;
    let n = 0; for (const [, c2] of C.cutting) if (c2.pr.w.fighter === P && c2.pr.v.fighter === E) n++; if (n) run.lastCut = rel;
    const ht = v3(P.handTarget); const c = P.bodies.chest.translation(); ht.sub(v3(c)); if (run.htPrev && rel >= 1 && rel <= POST) { const dd = ht.distanceTo(run.htPrev); if (dd > (run.dHT ?? 0)) { run.dHT = dd; run.dHTk = [rel, tapPhase(P.skill), P.skill.tap?.pull ? r4(P.skill.tap.pull.deep) : null, P.bladeInLive ? 1 : 0, r4(P.skill.thrustPose.w), P.state, E.state]; } } run.htPrev = ht;
    if (EV === 'fallE' && run.evK == null && run.cfK != null && k >= run.cfK) { run.evK = rel; E.knockDown(true); }
    if (EV === 'fallP' && run.evK == null && run.cfK != null && k >= run.cfK) { run.evK = rel; P.knockDown(true); } }
  if (rel <= Math.round(3.0 / DT)) { let L2 = 0; const bl2 = bladeLine(P); for (const [h, inf] of C.info) if (inf.fighter === E && inf.kind !== 'weapon') { const col = world.getCollider(h); if (col) L2 += inLen(col, bl2); } if (L2 >= 0.005) run.lastIn = rel; }
  if (rel > POST) return;
  const ax = run.ax;
  let L = 0; const vcols = [];
  for (const [h, inf] of C.info) if (inf.fighter === E && inf.kind !== 'weapon') { const col = world.getCollider(h); if (!col) continue; L += inLen(col, bl); }
  if (CF_AT === 'stop' && run.cfK == null && L >= 0.03 && run.Lprev != null && L <= run.Lprev) { run.cfK = k; run.cfT0 = H.handPos(P); run.cfAx = bl.ax.clone(); }
  run.Lprev = L;
  const hT = v3(P.handTarget).sub(run.h0).dot(ax), h = H.handPos(P).sub(run.h0).dot(ax);
  const dPp = v3(P.bodies.pelvis.translation()).sub(run.Pp0).dot(ax), dSeg = v3(run.seg.translation()).sub(run.seg0).dot(ax), dTip = bl.tip.clone().sub(run.tip0).dot(ax);
  const dEp = -v3(E.bodies.pelvis.translation()).sub(run.Ep0).dot(run.dir);
  // 팔이 칼에 낸 힘 (축 몫 · N): 엔진 스텝 동안 칼 운동량 변화 − 중력 − 닿음 − 감쇠 (+ = 칼끝 쪽으로 밀기 · − = 당기기) [잰 · 감쇠 어림]
  let Farm = null;
  if (run.vPost && vPre) { const dp = vPre.clone().sub(run.vPost).multiplyScalar(run.mSw); const g = new THREE.Vector3(0, -9.81 * run.mSw * DT, 0); const damp = run.vPost.clone().multiplyScalar(-run.ldSw * run.mSw * DT); Farm = dp.sub(g).sub(run.Jc).sub(damp).dot(ax) / DT; }
  // 팔꿈치 토크 어림: 모터 τ̂ = k(t − e) + d(v − ω) (스텝 뒤 자리) + 중력 보상
  let tauEl = null, elCap = null;
  if (run.elM) { const jE = run.jE; const qp = q3(jE.parent.rotation()), qc = q3(jE.child.rotation()); const qr = jE.restInv.clone().multiply(qp.clone().invert().multiply(qc)); const e = rotvecZ(qr); const axw = new THREE.Vector3(0, 0, 1).applyQuaternion(qp); const wr = v3(jE.child.angvel()).sub(v3(jE.parent.angvel())).dot(axw); tauEl = Math.abs(run.elM.k * (run.elM.t - e) + run.elM.d * (run.elM.v - wr) + (run.elG ? run.elG.dot(axw) : 0)); elCap = (jE.max * run.elM.k) / jE.k; }
  const c = led; const cut = c ? (c.Eleft > 0 ? 'drag' : c.stuckT > 0 ? 'stuck' : 'open') : 'none';
  run.tr.push([rel, r4(L), r4(hT), r4(h), r4(dPp), r4(dSeg), r4(dTip), tapPhase(P.skill), r4(run.sh?.length()), r4(run.shCap), r4(tauEl), r4(elCap), r4(run.wr), r4(run.Jj.dot(ax)), r4(run.Jj.length()), r4(run.JcE.dot(ax)), r4(run.JcE.length()), r4(Farm), cut, c ? r4(c.stuckT) : null, run.relNow ? 1 : 0, r4(run.JjSeg.length()), r4(dEp), P.state, r4(bl.ax.dot(ax)), r4(P.handBase?.[0]), r4(P.skill.thrustPose.hand?.[0]), r4(P.skill.thrustPose.w), r4(P.closeReach()), r4(P.muscle), r4(P.stamina?.power), r4(v3(P.handTarget).distanceTo(H.handPos(P))), ikW(P, ax), r4(farmAng(P)), r4(run.amE), r4(run.amS), r4(bl.tip.x), r4(bl.tip.y), r4(bl.tip.z), E.state, P.gripping ? 1 : 0, (() => { const a = H.handPos(P), b = P.bodies.pelvis.translation(), e = E.bodies.chest.translation(); return [a.x, a.y, a.z, b.x, b.z, e.x, e.z].map((x) => x.toFixed(6)).join(','); })()]);
  { const tp = P.skill.tap; let any = 0; for (const [, c2] of C.cutting) if (c2.pr.w.fighter === P && c2.pr.v.fighter === E) any = Math.max(any, c2.applied ? 2 : 1);
    const ch = P.bodies.chest; const cq = q3(ch.rotation()), co = v3(ch.translation()); const Sm = new THREE.Vector3(0, 0.1, 0.2 * P.side).applyQuaternion(cq).add(co), So = new THREE.Vector3(0, 0.1, -0.2 * P.side).applyQuaternion(cq).add(co);
    const jO = P.jointByName.farmO; let elO = null; if (jO) { const qr = jO.restInv.clone().multiply(q3(jO.parent.rotation()).invert().multiply(q3(jO.child.rotation()))); elO = rotvecZ(qr); }
    const pom = v3(P.sword.translation()).addScaledVector(bl.ax, P.weaponCfg.gripAlong ?? -0.14);
    run.tr[run.tr.length - 1].push(tp ? r4(tp.t) : null, any, r4(v3(P.handTarget).distanceTo(Sm)), r4(pom.distanceTo(So)), r4(elO), tp?.pull ? r4(tp.pull.hold) : null, tp?.pull?.out ? 1 : 0, run.delNow ? 1 : 0, P.gripping ? 1 : 0); }
  if (run.relNow && run.relK == null) run.relK = rel;
  if (L >= 0.02) run.wasIn = true;
  if (rel > 0 && run.wasIn && L < 0.005 && run.outK == null) run.outK = rel;
  if (run.outK != null && run.strikes.some((s) => s.k > run.hitK + run.outK) && run.reHit == null) run.reHit = rel;
}
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } }; const GAP_MIN = 0.05;
function tapDist(G, P, E) { const { tip } = bladeLine(P); let best = Infinity; for (const name in E.bodies) { const col = E.bodies[name].collider(0); if (!col || !G.combat.info.get(col.handle)) continue; const sd = sdep(col, tip); if (sd != null) best = Math.min(best, -sd); } return best; }
const out = { cell: ROOT, w: W, cf: CF, cfAt: CF_AT, cols: ['rel', 'L', 'hT', 'h', 'dPpel', 'dSeg', 'dTip', 'phase', 'tauSh', 'shCap', 'tauEl', 'elCap', 'tauWr', 'Jj_ax', 'Jj', 'JcE_ax', 'JcE', 'Farm_ax', 'cut', 'stuckT', 'rel', 'JjSeg', 'dEpel', 'state', 'cosAx', 'xBase', 'xThrust', 'thW', 'closeReach', 'muscle', 'stamPow', 'tgtGap', 'ikWax', 'elbowAng', 'amE', 'amS', 'tipX', 'tipY', 'tipZ', 'Estate', 'grip', 'hsh', 'tpT', 'anyCut', 'dS', 'dO', 'elO', 'pHold', 'pOut', 'delNow', 'grip2'], runs: [] };
for (const s of seedList(args.seeds ?? '4001-4040')) {
  run = { seed: s, wounds: [], on: false, k: 0, tr: [], strikes: [], hitK: null, outK: null, relK: null };
  const onTap = (G, P, E) => { run.P = P; run.E = E; attach(G);
    { const ow = G.combat.hooks.onWound; G.combat.hooks.onWound = (A, Vc, r, ...x) => { ow?.(A, Vc, r, ...x); if (run?.on && A === P && Vc === E) run.wounds.push({ k: run.k, type: r?.type, sev: r?.severity != null ? r4(r.severity) : null, zone: r?.zone }); if (run?.on && A === E && Vc === P) (run.woundsE ??= []).push({ k: run.k, sev: r?.severity != null ? r4(r.severity) : null }); }; }
    if (EV === 'mutual') { const g = P.swordColliders[0].collisionGroups(); for (const c of E.swordColliders) c.setCollisionGroups(g); E.skill.level = 0.7; run.eTh = E.skill.thrust(); } run.on = true; run.k = 0; run.pelP0 = v3(P.bodies.pelvis.translation()); };
  const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
  const STOP = {}; let tries = 0, best = null;
  for (;;) { let d = null; try { M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 0, wb: true, onTap: (G, P, E) => { d = tapDist(G, P, E); M.freeWorld(G); throw STOP; } }); } catch (e) { if (e !== STOP) throw e; }
    if (best == null || d > best.d) best = { d, gn }; if (d > GAP_MIN || ++tries > 9) break; gn += Math.max(0.02, GAP_MIN + 0.01 - d); }
  let fellP = null, preHash = null; best.gn += GADD;
  M.runThrust(s, W, { gap: best.gn, pelvisGap: best.gn, post: Number(args.postRun ?? 2.6), wb: true, onTap: (G, P, E) => { onTap(G, P, E); if (WALK) E.move.set(0, WALK); }, onStep: (G, P, E) => { if (WALK) E.move.set(0, WALK); if (run.hitK != null && run.k === run.hitK + 1) { const p = P.bodies.pelvis.translation(), h = H.handPos(P); preHash = [p.x, p.y, p.z, h.x, h.y, h.z].map((x) => x.toFixed(6)).join(','); } if (run.hitK != null && fellP == null && P.state !== 'stand' && P.state !== 'kneel' && run.k - run.hitK <= POST) fellP = r4((run.k - run.hitK) * DT); } });
  const c = run.led;
  out.runs.push({ seed: s, hitK: run.hitK, outK: run.outK, relK: run.relK, reHit: run.reHit ?? null, dropK: run.dropK ?? null, nStrikes: run.strikes.length, strikes: run.strikes.slice(0, 4), hTmh0: r4(run.hTmh0), fellP, preHash, cfUsed: run.cfUsed ?? 0, cfRel: run.cfK != null ? run.cfK - run.hitK : null,
    lastIn: run.lastIn ?? null, lastCut: run.lastCut ?? null, tapEnd: run.tapEnd ?? null, tapLive: run.tapLive ?? null, dHT: r4(run.dHT), dHTk: run.dHTk ?? null, evK: run.evK ?? null, eTh: run.eTh ?? null, wounds: run.wounds, woundsE: run.woundsE ?? [], Pst: run.P?.state, Est: run.E?.state, led: c ? { part: c.pr.v.part, stuck: !!c.stuck, mFree: r4(c.mFree) } : null, tr: run.tr });
  run = null;
}
writeFileSync(String(args.json), JSON.stringify(out));
console.log(`${W} cf=${CF ?? '-'} 판 ${out.runs.length} · 맞음 ${out.runs.filter((r) => r.hitK != null).length}`);
