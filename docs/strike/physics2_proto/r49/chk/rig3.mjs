// r49 층 장치 견주기 — 칸의 실제 칼 · 실제 과녁 토막 · 칸의 config 값. 게임 코드는 그대로 (읽기만).
//  node rig2.mjs --root=<칸> --cand=K0,KB,KL,K1,K2,K3 --test=T13,T14,T15,PAIR [--w=rapier,longsword] [--vf=0.001,0.005] [--anchor=move|fix] [--dt=120] [--out=<jsonl>]
//  K0 · KB = 칸의 셈 그대로 (K0 = 살 · 살갗의 스텝 뒤 충격량 · KB = 굳은 뼈 모양 + 힘 문턱). T14 K0 는 r48 시험 틀을 칸에 돌려 읽음.
//  KL · K1 · K2 · K3 = 이 틀 안에서만 지은 관절 장치 (칼 ↔ 과녁 쪽 몸). 과녁 토막과 칼의 닿음은 끔.
//   과녁 쪽 몸 T: 붙박은 시험에서는 과녁 토막 자리에 둔 고정 몸(돌림 = 처음 칼 돌림 — 엔진의 generic · prismatic 관절은 축을 두 몸 local 에 같은 수로 받으므로),
//   PAIR 에서는 과녁 토막과 같은 질량 · 꼴의 움직이는 몸.
import { pathToFileURL } from 'node:url'; import { join, resolve, dirname } from 'node:path'; import { appendFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root)); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const THREE = H.THREE; const R = H.RAPIER;
const { Combat } = await imp('src/combat.js'); const CFG = await imp('src/config.js'); const P = CFG.PIERCE;
const list = (k, d) => String(args[k] ?? d).split(',');
const DT = args.dt ? 1 / Number(args.dt) : H.DT;
const OUT = args.out ? String(args.out) : null; const out = (o) => { const s = JSON.stringify(o); if (OUT) appendFileSync(OUT, s + '\n'); else console.log(s); };
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const Y = new THREE.Vector3(0, 1, 0); const r4 = (x) => (x == null || !Number.isFinite(x) ? x : +x.toFixed(4));
const ob = (v) => ({ x: v.x, y: v.y, z: v.z });

// ── 장면 ──
function scene(W, part, { keepContact = false } = {}) {
  const G = H.newRound({ seed: 4001, weapon: W, weapon2: W, walls: false });
  const w = G.world; w.gravity = { x: 0, y: 0, z: 0 }; w.timestep = DT;
  const A = G.player, V = G.enemy;
  w.removeImpulseJoint(A.gripJoint, true); A.gripJoint = null;
  if (A.gripCone) { for (const j of A.gripCone) w.removeImpulseJoint(j, true); A.gripCone = null; }
  for (const n in A.bodies) { const rb = A.bodies[n]; const t = rb.translation(); rb.setTranslation({ x: t.x - 40, y: t.y, z: t.z + 40 }, true); rb.setBodyType(R.RigidBodyType.Fixed, true); }
  for (const n in V.bodies) if (n !== part) { const b = V.bodies[n]; b.setBodyType(R.RigidBodyType.Fixed, true); for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(0); }
  const vb = V.bodies[part]; const vt = vb.translation(), vq = vb.rotation();
  const anc = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(vt.x, vt.y, vt.z).setRotation(vq));
  w.createImpulseJoint(R.JointData.fixed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), anc, vb, true);
  const vcol = vb.collider(0); if (!keepContact) vcol.setCollisionGroups(0);
  // 들어갈 겉 (r48 과 같음 · 공은 −x 쪽 겉)
  const cp = v3(vcol.translation()), cq = q3(vcol.rotation()); let nOut;
  let hext = 0;
  if (vcol.shapeType() === 0) { nOut = new THREE.Vector3(-1, 0, 0); hext = vcol.radius(); }
  else { const he = vcol.halfExtents(); const tw = new THREE.Vector3(-1, 0, 0).applyQuaternion(cq.clone().invert()); let kb = 'x'; for (const k of ['x', 'y', 'z']) if (Math.abs(tw[k]) > Math.abs(tw[kb])) kb = k; const nl = new THREE.Vector3(); nl[kb] = Math.sign(tw[kb]); nOut = nl.applyQuaternion(cq); hext = he[kb]; }
  const Ew = cp.clone().addScaledVector(nOut, hext); const axis = nOut.clone().negate();
  const sw = A.sword; const cfg = A.weaponCfg; const sq = new THREE.Quaternion().setFromUnitVectors(Y, axis);
  let edgeL = new THREE.Vector3(1, 0, 0), flatL = new THREE.Vector3(0, 0, 1);
  for (const bc of A.swordColliders) if (G.combat.info.get(bc.handle)?.part === 'blade' && bc.shapeType() === 1) { const h = bc.halfExtents(); if (h.z > h.x) { edgeL = new THREE.Vector3(0, 0, 1); flatL = new THREE.Vector3(1, 0, 0); } break; }
  const place = (s0) => { const tip = Ew.clone().addScaledVector(axis, s0); const org = tip.addScaledVector(axis, -(cfg.hiltLength + cfg.bladeLength)); sw.setTranslation(ob(org), true); sw.setRotation(sq, true); sw.setLinvel({ x: 0, y: 0, z: 0 }, true); sw.setAngvel({ x: 0, y: 0, z: 0 }, true); };
  const tipW = () => v3(sw.translation()).addScaledVector(Y.clone().applyQuaternion(q3(sw.rotation())), cfg.hiltLength + cfg.bladeLength);
  return { G, w, A, V, vb, vcol, sw, cfg, Ew, axis, sq, edgeL, flatL, place, tipW, tipLocal: new THREE.Vector3(0, cfg.hiltLength + cfg.bladeLength, 0) };
}
const cellStep = (G) => { G.player.cacheState(); G.enemy.cacheState(); G.world.step(G.eventQueue, G.combat.physicsHooks); G.combat.afterStep(G.world, G.eventQueue); G.t += DT; };
const plainStep = (G) => { G.world.step(G.eventQueue, G.combat.physicsHooks); G.t += DT; }; // 걸이 표시가 있는 콜라이더가 있어 걸이 없이 돌리면 엔진이 멈춤 [잰]
function KE(bs) { let e = 0; for (const b of bs) { const v = b.linvel(), wv = b.angvel(); e += 0.5 * b.mass() * (v.x * v.x + v.y * v.y + v.z * v.z); const I = b.effectiveAngularInertia(); const Iw = { x: I.m11 * wv.x + I.m12 * wv.y + I.m13 * wv.z, y: I.m12 * wv.x + I.m22 * wv.y + I.m23 * wv.z, z: I.m13 * wv.x + I.m23 * wv.y + I.m33 * wv.z }; e += 0.5 * (wv.x * Iw.x + wv.y * Iw.y + wv.z * Iw.z); } return e; }
function mom(bs) { const p = new THREE.Vector3(), L = new THREE.Vector3(); for (const b of bs) { const m = b.mass(), v = v3(b.linvel()), c = v3(b.worldCom()), wv = b.angvel(); p.addScaledVector(v, m); L.add(c.clone().cross(v.clone().multiplyScalar(m))); const I = b.effectiveAngularInertia(); L.add(new THREE.Vector3(I.m11 * wv.x + I.m12 * wv.y + I.m13 * wv.z, I.m12 * wv.x + I.m22 * wv.y + I.m23 * wv.z, I.m13 * wv.x + I.m23 * wv.y + I.m33 * wv.z)); } return { p, L }; }
function addMass(S, m) { const t = S.sw.translation(); const b = S.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(t.x, t.y, t.z).setRotation(S.sw.rotation())); S.w.createCollider(R.ColliderDesc.ball(0.05).setMass(m).setCollisionGroups(0), b); S.w.createImpulseJoint(R.JointData.fixed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), b, S.sw, true); return b; }

// ── 층 (config 값 그대로) ──
const LAYER = {
  chest: { kind: 'bone', F: P.bone.chest.F, th: P.bone.chest.thick, depth: P.bone.chest.depth },
  head: { kind: 'bone', F: P.bone.head.F, th: P.bone.head.thick, depth: P.bone.head.depth },
  skin: { kind: 'skin', F: P.FP, th: P.XP, depth: 0 },
};
const Elayer = (ly) => (ly.kind === 'skin' ? 0.5 * ly.F * ly.th : ly.F * ly.th);

// ── 관절 장치 ──
//  모터 세기 0 은 엔진에서 '무른 정도 0 = 굳은 잠금'이 됨 [잰 cal3 · 이 틀] → 끔은 아주 작은 세기 CMIN 으로
const CMIN = 1e-6;
//  층의 축 값 Fax(s, 방향) · 옆 값 Fside(L) — 층의 셈 (s = 그 층 겉에서 칼끝 깊이 · flesh 는 든 길이)
function makeMech(S, T, K, o, ly) {
  const { w, sw } = S; const raw = w.impulseJoints.raw;
  const qT0inv = q3(T.rotation()).invert();
  const axL = Y.clone(), eL = S.edgeL.clone(), fL = S.flatL.clone(); // T 의 local 수 = 칼의 local 수 (T 돌림 = 처음 칼 돌림)
  const toTL = (pw) => pw.clone().sub(v3(T.translation())).applyQuaternion(q3(T.rotation()).invert());
  const swW = (pl) => pl.clone().applyQuaternion(q3(sw.rotation())).add(v3(sw.translation()));
  const st = { passed: false, shifts: 0, sideCap: 0 };
  // 닻: 칼 축 위 '몸 안 칼날 가운데' (살) · 칼끝 (뼈 · 살갗)
  const hl = S.cfg.hiltLength + S.cfg.bladeLength;
  const anchorS = () => { if (ly.kind === 'flesh') { const s = depthNow(); return new THREE.Vector3(0, hl - 0.5 * Math.max(s, 0.002), 0); } return new THREE.Vector3(0, hl, 0); };
  const EwT = toTL(S.Ew), axT = S.axis.clone().applyQuaternion(qT0inv);
  const depthNow = () => { const Ew = EwT.clone().applyQuaternion(q3(T.rotation())).add(v3(T.translation())); const ax = axT.clone().applyQuaternion(q3(T.rotation())); return S.tipW().sub(Ew).dot(ax) - (ly.depth || 0) + (ly.kind === 'flesh' ? 0 : 0); };
  const joints = [];
  const mk = (data) => w.createImpulseJoint(data, T, sw, true);
  const a2 = anchorS(); const a1 = toTL(swW(a2));
  if (K === 'KL') joints.push({ j: mk(R.JointData.fixed(ob(a1), { x: 0, y: 0, z: 0, w: 1 }, ob(a2), { x: 0, y: 0, z: 0, w: 1 })), dir: null });
  if (K === 'K5') K = 'K4';
  if (K === 'K1' || K === 'K3' || K === 'K4') {
    for (const [dir, ax] of [['ax', axL], ['edge', eL], ['flat', fL]]) {
      const j = mk(R.JointData.generic(ob(a1), ob(a2), ob(ax), 0)); raw.jointConfigureMotorModel(j.handle, 0, 1); joints.push({ j, dir, ax, a1: a1.clone() });
    }
  }
  if (K === 'K2') { const j = mk(R.JointData.prismatic(ob(a1), ob(a2), ob(axL))); j.configureMotorModel(R.MotorModel.ForceBased); joints.push({ j, dir: 'ax', ax: axL }); }
  if (K === 'NONE') {}
  const kS = (val) => val / o.y0; // K3 옆 강성 (값을 y0 처짐에 냄)
  // 점 빠르기를 linvel + angvel × r 로 셈 (velocityAtPoint 는 setLinvel 바로 뒤에 옛 값을 내줌 [잰 · 이 틀])
  const vAt = (b, pw) => { const l = v3(b.linvel()), wv = v3(b.angvel()); return l.add(wv.cross(pw.clone().sub(v3(b.worldCom())))); };
  const relV = (pw, axW) => vAt(sw, pw).sub(vAt(T, pw)).dot(axW);
  // 층의 축 값: 이번 스텝에 칼끝이 갈 길 [s, s + v·dt] 가운데 층 [0, 두께) 안에 드는 몫의 힘 적분 ÷ 길 — 한 스텝에 층을 건너도 가져가는 일 = 값 × 든 길이
  function values(vax = 0) {
    const s = depthNow();
    if (ly.kind === 'flesh') { const L = Math.max(s, P.sideMin); return { s, push: P.post.cut + P.post.fric * L, pull: P.post.out * L, side: P.post.side * L }; }
    if (!st.passed && s >= ly.th) st.passed = true;
    const Fs = (x) => (ly.kind === 'skin' ? ly.F * x / ly.th : ly.F); const IF = (x) => (ly.kind === 'skin' ? 0.5 * ly.F * x * x / ly.th : ly.F * x);
    const cl = (x) => Math.min(ly.th, Math.max(0, x)); const ds = Math.max(vax, 0) * DT;
    let Fin = 0;
    if (!st.passed) { if (ds < 1e-7 || o.predict === false) Fin = s >= 0 && s < ly.th ? Fs(Math.max(s, 0)) : 0; else Fin = (IF(cl(s + ds)) - IF(cl(s))) / ds; }
    const Lside = Math.max((ly.depth || 0) + Math.max(s, 0), P.sideMin);
    return { s, push: Fin, pull: ly.kind === 'skin' ? 0 : Fin, side: P.post.side * Lside };
  }
  function pre() {
    if (K === 'KL' || K === 'NONE') return;
    const qT = q3(T.rotation());
    const as = anchorS(); const pw = swW(as);
    const axW0 = axL.clone().applyQuaternion(qT); const vax0 = st.prev ? toTL(pw).sub(st.prev(as)).dot(axL) / DT : relV(pw, axW0);
    const V = values(vax0);
    for (const J of joints) {
      if (o.anchor === 'move' && J.dir) { J.j.setAnchor2(ob(as)); if (K !== 'K3' || J.dir === 'ax') J.j.setAnchor1(ob(toTL(pw))); }
      const axW = J.ax.clone().applyQuaternion(qT); const pT = toTL(pw);
      // 지난 스텝의 평균 빠르기 (닻 점의 T 안 자리 변화 ÷ dt) — 스텝 끝 빠르기는 풀이의 잘게 나눈 감쇠에 이미 죽어 있어 쓰지 않음
      const v = st.prev && o.vmode !== 'end' ? pT.clone().sub(st.prev(as)).dot(J.ax) / DT : relV(pw, axW);
      if (J.dir === 'ax' && K === 'K4') {
        // K4: 빠를 때(값이 한 스텝에 못 세우는 빠르기 v* = 값·dt/칼 질량 넘음)는 거의 일정한 힘 모터(낮은 강성 자리 모터 · 목표 1 m 앞) — 엔진 풀이 안에서 값만큼만 밂.
        //     느릴 때는 K1 의 감쇠 잠금. 값은 이번 스텝에 갈 길(v·dt − ½·(값/칼 질량)·dt²) 가운데 층 안 몫.
        //     유효 질량 μ: 지난 스텝에 일정 힘을 걸었으면 그 힘·dt ÷ 빠르기 변화로 잼(팔 · 덤이 붙으면 커짐) · 아니면 칼 질량.
        //     빠른 쪽에서 막 느려진 스텝은 잠금(세기 = 값 ÷ 바닥 빠르기) — 세우는 충격량 μ·v ≤ 값·dt 이므로 값을 안 넘음.
        const v0 = relV(pw, axW); const msw = sw.mass();
        if (st.Fprev > 0 && Math.sign(st.vs) === Math.sign(v0) && Math.abs(st.vs) - Math.abs(v0) > 1e-4) st.mu = Math.max(msw, st.Fprev * DT / (Math.abs(st.vs) - Math.abs(v0)));
        const mu = st.mu ?? (o.mu0 === 'known' && o.muKnown ? o.muKnown : msw);
        // 에너지 갈래: 이번 스텝 길 d 위 층의 일 W = ∫값. ½μv² ≤ W (이 스텝 안에서 섬) 이고 느려지는 중(또는 막 닿음)이면 잠금 — 세우는 충격량이 값의 적분을 안 넘음.
        //  아니면 일정 힘 F = W ÷ d_실(감속을 넣은 길 · 두 번 고쳐 셈). 밖에서 값보다 세게 밀어 빨라지는 중이면 K1 규칙(감쇠 · 지난 스텝 평균 빠르기).
        const sg = v0 >= 0 ? 1 : -1; const s0 = V.s; const IFn = (x) => (ly.kind === 'flesh' ? (sg > 0 ? V.push : V.pull) * x : ly.kind === 'skin' ? 0.5 * ly.F * x * x / ly.th : ly.F * x);
        const W = (d) => { if (ly.kind === 'flesh') return IFn(d); if (st.passed || sg < 0) return sg < 0 && ly.kind === 'bone' && s0 >= 0 && s0 < ly.th ? ly.F * d : 0; const cl = (x) => Math.min(ly.th, Math.max(0, x)); return IFn(cl(s0 + d)) - IFn(cl(s0)); };
        const vabs = Math.abs(v0); const dP = vabs * DT; const Wp = W(dP); const Eax = 0.5 * mu * v0 * v0;
        if (st.out == null) st.out = s0 < 0;
        const wasCF = st.Fprev > 0; const decel = wasCF || st.out; st.Fprev = 0; st.vs = v0; st.out = Wp <= 0 && (ly.kind !== 'flesh');
        if (Wp > 0 && Eax <= Wp && decel && vabs > o.vf) { raw.jointConfigureMotorVelocity(J.j.handle, 0, 0, Math.max((ly.kind === 'skin' ? ly.F : (sg > 0 ? V.push : V.pull)) / o.vf, CMIN)); st.lock = (st.lock || 0) + 1; }
        else if (Wp > 0 && Eax > Wp && decel) { let F = Wp / dP; for (let it = 0; it < 2; it++) { const dA = Math.max(1e-6, dP - 0.5 * (F / mu) * DT * DT); F = W(dA) / dA; } const kc = F / o.kcL; raw.jointConfigureMotor(J.j.handle, 0, -sg * o.kcL, 0, kc, 0); st.cf = (st.cf || 0) + 1; st.Fprev = F; }
        else { const Fs = v >= 0 ? V.push : V.pull; raw.jointConfigureMotorVelocity(J.j.handle, 0, 0, Math.max(Fs / Math.max(Math.abs(v), o.vf), CMIN)); }
      } else if (J.dir === 'ax') { const F = v >= 0 ? V.push : V.pull; const c = Math.max(F / Math.max(Math.abs(v), o.vf), CMIN); if (K === 'K2') J.j.configureMotorVelocity(0, c); else raw.jointConfigureMotorVelocity(J.j.handle, 0, 0, c); }
      else if (K === 'K1' || K === 'K4') { const c = Math.max(V.side / Math.max(Math.abs(v), o.vf), CMIN); raw.jointConfigureMotorVelocity(J.j.handle, 0, 0, c); }
      else if (K === 'K3') {
        if (o.anchor !== 'move') J.j.setAnchor2(ob(as));
        const k = kS(V.side); const a1w = v3(J.j.anchor1()).applyQuaternion(qT).add(v3(T.translation()));
        let defl = pw.clone().sub(a1w).dot(axW); const lim = V.side / k;
        if (Math.abs(defl) > lim) { const sh = defl - Math.sign(defl) * lim; J.j.setAnchor1(ob(v3(J.j.anchor1()).addScaledVector(J.ax, sh))); st.shifts++; defl -= sh; }
        // 축 쪽 움직임은 닻 1 을 따라 옮김 (옆 처짐만 남김)
        const a1n = v3(J.j.anchor1()).applyQuaternion(qT).add(v3(T.translation())); const along = pw.clone().sub(a1n); along.addScaledVector(axW, -along.dot(axW));
        const eOther = along; // 다른 두 방향 성분은 그 방향의 관절이 맡음 — 닻 1 을 그쪽으로 옮겨 이 관절의 거리 = 이 방향 처짐만
        J.j.setAnchor1(ob(toTL(a1n.clone().add(eOther))));
        const m = sw.mass(); raw.jointConfigureMotor(J.j.handle, 0, 0, 0, k, 2 * Math.sqrt(k * m));
      }
    }
    const sp = v3(sw.translation()), sq_ = q3(sw.rotation()), tp = v3(T.translation()), tq = q3(T.rotation());
    st.prev = (pl) => pl.clone().applyQuaternion(sq_).add(sp).sub(tp).applyQuaternion(tq.clone().invert());
  }
  return { pre, st, values, depthNow, joints };
}

// ── PAIR: 중력 없는 두 몸 (칼 + 과녁과 같은 질량 · 꼴의 움직이는 몸) ──
function pairCase(c) {
  const S = scene(c.W, 'chest'); const { w, sw, vb } = S;
  const ly = c.scen === 'bone' ? LAYER.chest : { kind: 'flesh', depth: 0 };
  S.place(c.scen === 'bone' ? ly.depth - 0.001 : 0.08);
  const he = S.vcol.halfExtents(); const relq = q3(sw.rotation()).invert().multiply(q3(S.vcol.rotation()));
  const t0 = vb.translation();
  const T = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(t0.x, t0.y, t0.z).setRotation(sw.rotation()));
  w.createCollider(R.ColliderDesc.cuboid(he.x, he.y, he.z).setRotation({ x: relq.x, y: relq.y, z: relq.z, w: relq.w }).setMass(vb.mass()).setCollisionGroups(0), T);
  const M = makeMech(S, T, c.cand, c, ly);
  const bs = [sw, T];
  const vL = c.scen === 'bone' ? S.axis.clone().multiplyScalar(Math.sqrt(2 * 2 * Elayer(ly) / sw.mass())) : S.axis.clone().multiplyScalar(0.6).add(S.edgeL.clone().applyQuaternion(S.sq).multiplyScalar(0.4));
  sw.setLinvel(ob(vL), true); sw.setAngvel(c.scen === 'bone' ? { x: 0, y: 0, z: 0 } : ob(S.flatL.clone().applyQuaternion(S.sq).multiplyScalar(2)), true);
  const m0 = mom(bs); let E = KE(bs), pos = 0, maxW = 0; const N = Math.round(0.3 / DT);
  for (let i = 0; i < N; i++) { M.pre(); plainStep(S.G); const e = KE(bs); if (e - E > 0.05) pos++; maxW = Math.max(maxW, e - E); E = e; }
  const m1 = mom(bs);
  return { ...c, dP: r4(m1.p.sub(m0.p).length()), P0: r4(m0.p.length()), dL: r4(m1.L.sub(m0.L).length()), L0: r4(m0.L.length()), posSteps: pos, maxWork: r4(maxW), KEend: r4(E) };
}

// ── 칸의 셈 (K0 · KB) ──
function cellCase(c) {
  const part = c.layer === 'skin' ? 'abdomen' : c.layer; const ly = LAYER[c.layer];
  const S = scene(c.W, part, { keepContact: true }); const { G, sw } = S; const C = G.combat;
  const pk = `${S.A.index}:${S.vcol.handle}`;
  const setV = (v) => { sw.setLinvel(ob(S.axis.clone().multiplyScalar(v)), true); sw.setAngvel({ x: 0, y: 0, z: 0 }, true); };
  const s = () => S.tipW().sub(S.Ew).dot(S.axis);
  S.place(c.layer === 'skin' ? -0.03 : -0.004); // 살갗: 첫 닿음 앞에 몇 스텝 날게 (문은 지난 스텝 상태가 있어야 엶 — 'nostate' [잰])
  const res = { ...c };
  if (c.layer !== 'skin') { // 뼈 겉 1 mm 앞까지 실제로 찔러 넣음 (r48 과 같은 길 — 칼 빠르기를 틀이 정함)
    const tgt = ly.depth - 0.001; let k = 0;
    for (; k < 400; k++) { const rem = tgt - s(); if (C.pierce.get(pk)?.pierced && Math.abs(rem) < 0.0005) break; setV(s() <= 0 ? 1.0 : Math.max(-1, Math.min(1, rem / DT))); cellStep(G); }
    for (let i = 0; i < 30; i++) { setV(0.01); cellStep(G); } // 뼈 겉에 1 cm/s 로 닿게 (닿음 충격량 ≈ 1.3 N·dt — 값보다 훨씬 작음)
    for (let i = 0; i < 12; i++) { setV(0); cellStep(G); }
    const p = C.pierce.get(pk); if (!p) { res.fail = 'no ledger'; return res; }
  }
  const bs = [sw]; if (c.madd) bs.push(addMass(S, c.madd));
  const base = s(); const p0 = C.pierce.get(pk);
  if (c.test === 'T13') {
    const L0 = p0.Lin; const val = ly.F + P.post.cut + P.post.fric * L0; const F = c.mult * val; const N = Math.round(0.6 / DT); let t5 = null;
    for (let i = 0; i < N; i++) { sw.applyImpulse(ob(S.axis.clone().multiplyScalar(F * DT)), true); cellStep(G); if (t5 == null && s() - base > 0.005) t5 = (i + 1) * DT; }
    const p = C.pierce.get(pk); const sb = s() - ly.depth;
    Object.assign(res, { val: r4(val), dist: r4(s() - base), sBone: r4(sb), t5: r4(t5), broke: p?.boneBroke ?? null });
    res.ok = c.mult < 1 ? s() - base < 0.005 : sb > ly.th;
  } else { // T15
    const E = Elayer(ly); const Mtot = bs.reduce((a, b) => a + b.mass(), 0); const v0 = c.v0 ?? Math.sqrt(2 * c.k * E / Mtot);
    for (const b of bs) b.setLinvel(ob(S.axis.clone().multiplyScalar(v0)), true);
    const KE0 = KE(bs); const N = Math.round(0.6 / DT); let Ecross = null, sMax = -1; const end = ly.depth + ly.th;
    for (let i = 0; i < N; i++) { cellStep(G); const x = s(); sMax = Math.max(sMax, x); if (Ecross == null && x >= end) Ecross = KE(bs); }
    const p = C.pierce.get(pk); const lost = Ecross != null ? KE0 - Ecross : null;
    Object.assign(res, { v0: r4(v0), KE0: r4(KE0), E: r4(E), kE: r4(KE0 / E), sMax: r4(sMax - ly.depth), passed: Ecross != null, lostRatio: lost != null ? r4(lost / E) : null, broke: p?.boneBroke ?? null, pierced: p?.pierced ?? null });
    const want = KE0 / E >= 1; const went = res.passed || (p?.boneBroke ?? 0) > 0; res.went = went;
    res.ok = c.v0 ? null : (went === want && (!res.passed || Math.abs(lost / E - 1) <= 0.2) && (!want || res.passed));
  }
  return res;
}

// ── 반박용 붙박은 시험 (r49 chk) ──
//  c: test T13|T14|T15|ROT|LEN · tilt(도) · mh(대리 손 kg) · handrot(손 돌림 풀기) · off(힘 점을 칼날 따라 칼자루 쪽으로 m) · hold(s) · mult · combo(뼈 + 살 함께) · v0 · iters
function mechCase3(c) {
  const part = ['T13', 'T15'].includes(c.test) ? (c.layer === 'skin' ? 'abdomen' : c.layer) : c.part;
  const S = scene(c.W, part); const { w, sw } = S; if (c.iters) w.numSolverIterations = c.iters;
  const ly = ['T14', 'ROT'].includes(c.test) ? { kind: 'flesh', depth: 0 } : LAYER[c.layer];
  const s0 = ['T14', 'ROT'].includes(c.test) ? c.L : c.test === 'T13' ? (ly.depth + 0.0002) : (ly.depth - 0.001);
  S.place(s0);
  if (c.tilt) { // 칼끝을 축으로 칼을 기울임 (토막 법선에서 tilt 도)
    const tip = S.tipW(); const ra = S.flatL.clone().applyQuaternion(S.sq); const qr = new THREE.Quaternion().setFromAxisAngle(ra, c.tilt * Math.PI / 180);
    const q = qr.clone().multiply(S.sq); const org = v3(sw.translation()).sub(tip).applyQuaternion(qr).add(tip); sw.setTranslation(ob(org), true); sw.setRotation(q, true);
  }
  const m0 = sw.mass(), I0 = sw.effectiveAngularInertia().m11;
  const T = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(S.vb.translation().x, S.vb.translation().y, S.vb.translation().z).setRotation(S.sw.rotation()));
  const M = makeMech(S, T, c.cand, c, ly); const M2 = c.combo ? makeMech(S, T, c.cand, c, { kind: 'flesh', depth: 0 }) : null;
  const pre = () => { M.pre(); if (M2) M2.pre(); };
  const res = { ...c }; delete res.muKnown;
  const bladeAx = () => Y.clone().applyQuaternion(q3(sw.rotation()));
  const hl = S.cfg.hiltLength + S.cfg.bladeLength;
  if (c.test === 'T13' || c.test === 'T14' || c.test === 'ROT') {
    let hand = null, F = 0, d = S.axis.clone(); const V0 = M.values(); const V2 = M2 ? M2.values() : null;
    if (c.test === 'T13') { F = c.mult * (ly.F + (V2 ? V2.push : 0)); d = c.pushdir === 'blade' ? bladeAx() : S.axis.clone(); res.val = r4(ly.F + (V2 ? V2.push : 0)); }
    else if (c.test === 'T14') { const val = c.dir === 'pull' ? V0.pull : c.dir === 'push' ? V0.push : V0.side; F = c.mult * val; d = c.dir === 'push' ? bladeAx() : c.dir === 'pull' ? bladeAx().negate() : (c.dir === 'flat' ? S.flatL : S.edgeL).clone().applyQuaternion(q3(sw.rotation())); res.val = r4(val); }
    const Ms = new THREE.Vector3(0, c.test === 'T13' ? hl : hl - 0.5 * c.L, 0); const Fp = Ms.clone().add(new THREE.Vector3(0, -(c.off || 0), 0));
    const wp = (pl) => pl.clone().applyQuaternion(q3(sw.rotation())).add(v3(sw.translation())); const M0 = wp(Ms), F0 = wp(Fp); const q0 = q3(sw.rotation());
    if (c.mh) { const t = sw.translation(); hand = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(t.x, t.y, t.z).setRotation(sw.rotation())); w.createCollider(R.ColliderDesc.ball(0.04).setMass(c.mh).setCollisionGroups(0), hand); if (!c.handrot) hand.setEnabledRotations(false, false, false, true); w.createImpulseJoint(R.JointData.fixed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), hand, sw, true); }
    const N = Math.round((c.hold || 0.6) / DT); let x = 0, xF = 0, t5 = null; const tq = ob(S.flatL.clone().applyQuaternion(q0).multiplyScalar((c.couple || 0) * DT));
    for (let i = 0; i < N; i++) {
      pre(); const J = ob(d.clone().multiplyScalar(F * DT));
      if (c.test === 'ROT') sw.applyTorqueImpulse(tq, true);
      else if (hand && !c.off && !c.atAnchor) hand.applyImpulse(J, true);
      else sw.applyImpulseAtPoint(J, ob(wp(Fp)), true);
      plainStep(S.G); x = wp(Ms).sub(M0).dot(d); xF = wp(Fp).sub(F0).dot(d); if (t5 == null && Math.abs(x) > 0.005) t5 = (i + 1) * DT;
    }
    const ang = 2 * Math.acos(Math.min(1, Math.abs(q3(sw.rotation()).dot(q0)))) * 180 / Math.PI;
    Object.assign(res, { F: r4(F), dist: r4(x), distF: r4(xF), angDeg: r4(ang), t5: r4(t5), sEnd: r4(M.depthNow()), passed: M.st.passed });
    if (c.test === 'T13') res.ok = c.mult < 1 ? Math.abs(x) < 0.005 : M.depthNow() > ly.th;
    else if (c.test === 'T14') res.ok = c.mult < 1 ? Math.abs(x) < 0.005 : Math.abs(x) > 0.005;
  } else { // T15 (+ 장치 힘 최고 ÷ 값 · 일 양수 스텝)
    const bs = [sw]; let add = null; if (c.madd) { add = addMass(S, c.madd); bs.push(add); }
    const Mtot = bs.reduce((a, b) => a + b.mass(), 0); c.muKnown = Mtot; const E = Elayer(ly) + (M2 ? M2.values().push * ly.th : 0);
    const v0 = c.v0 ?? Math.sqrt(2 * c.k * E / Mtot); const dir = c.tilt ? bladeAx() : S.axis.clone();
    for (const b of bs) b.setLinvel(ob(dir.clone().multiplyScalar(v0)), true);
    const KE0 = KE(bs); const N = Math.round(0.6 / DT); let sMax = -1, Ecross = null, Fmax = 0, pos = 0, Eprev = KE0;
    const pz = () => bs.reduce((a, b) => a.addScaledVector(v3(b.linvel()), b.mass()), new THREE.Vector3());
    for (let i = 0; i < N; i++) { const p0 = pz(); pre(); plainStep(S.G); const dp = pz().sub(p0).length() / DT; const s = M.depthNow(); if (s < ly.th + 0.0005 && s > -0.002) Fmax = Math.max(Fmax, dp); const e = KE(bs); if (e - Eprev > 1e-6) pos++; Eprev = e; sMax = Math.max(sMax, s); if (Ecross == null && s >= ly.th) Ecross = KE(bs); }
    const lost = Ecross != null ? KE0 - Ecross : null; const Fval = ly.F + (M2 ? M2.values().push : 0);
    Object.assign(res, { v0: r4(v0), E: r4(E), kE: r4(KE0 / E), sMax: r4(sMax), passed: Ecross != null, lostRatio: lost != null ? r4(lost / E) : null, FmaxRatio: r4(Fmax / Fval), posE: pos });
    const want = KE0 / E >= 1; res.ok = c.v0 ? (res.passed && Math.abs(lost / E - 1) <= 0.2) : (res.passed === want && (!res.passed || Math.abs(lost / E - 1) <= 0.2));
  }
  res.dMass = r4(sw.mass() - m0); res.dI = r4(sw.effectiveAngularInertia().m11 - I0);
  return res;
}
// LEN: 세기 CMIN(끔) 관절을 세우고 거둔 것만으로 칼 자리가 장치 없는 판과 같은가
function lenCase(c) {
  const run1 = (withJ) => { const S = scene(c.W, 'chest'); S.place(0.05); S.sw.setLinvel(ob(S.axis.clone().multiplyScalar(0.3).add(S.edgeL.clone().applyQuaternion(S.sq).multiplyScalar(0.2))), true); S.sw.setAngvel({ x: 0.5, y: 0.2, z: 0 }, true);
    const T = S.w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(S.vb.translation().x, S.vb.translation().y, S.vb.translation().z).setRotation(S.sw.rotation()));
    let js = []; for (let i = 0; i < 60; i++) { if (withJ && i === 10) { for (const ax of [Y, S.edgeL, S.flatL]) { const a2 = new THREE.Vector3(0, S.cfg.hiltLength + S.cfg.bladeLength, 0); const a1 = a2.clone().applyQuaternion(q3(S.sw.rotation())).add(v3(S.sw.translation())).sub(v3(T.translation())).applyQuaternion(q3(T.rotation()).invert()); const j = S.w.createImpulseJoint(R.JointData.generic(ob(a1), ob(a2), ob(ax), 0), T, S.sw, true); S.w.impulseJoints.raw.jointConfigureMotorModel(j.handle, 0, 1); S.w.impulseJoints.raw.jointConfigureMotorVelocity(j.handle, 0, 0, CMIN); js.push(j); } }
      if (withJ && i === 30) { for (const j of js) S.w.removeImpulseJoint(j, true); js = []; } plainStep(S.G); }
    const t = S.sw.translation(), r = S.sw.rotation(); return [t.x, t.y, t.z, r.x, r.y, r.z, r.w]; };
  const a = run1(false), b = run1(true); return { ...c, maxDiff: Math.max(...a.map((v, i) => Math.abs(v - b[i]))), same: a.every((v, i) => v === b[i]) };
}

if (OUT && !args.append) writeFileSync(OUT, '');
const Ws = list('w', 'rapier,longsword'); const cands = list('cand', 'K5'); const suite = String(args.suite ?? 'break');
const anchor = 'move', y0 = 0.002, kcL = Number(args.kcL ?? 1.0); const vf = Number(args.vf ?? 0.001);
for (const W of Ws) for (const cand of cands) {
  const base = { W, cand, vf, anchor, y0, kcL, mu0: cand === 'K5' ? 'known' : 'sw' };
  const run = (c) => { try { out(c.test === 'LEN' ? lenCase(c) : mechCase3({ ...base, ...c })); } catch (e) { out({ ...base, ...c, err: String(e.message).slice(0, 80) }); } };
  if (suite === 'hand') for (const part of ['chest']) for (const L of [0.08, 0.15]) for (const dir of ['edge', 'flat', 'pull', 'push']) for (const mh of [0.5, 1.5, 5, 8]) for (const mult of [0.8, 1.2]) for (const v of [{}, { handrot: 1 }, { atAnchor: 1 }, { iters: 30 }]) run({ test: 'T14', part, L, dir, mh, mult, ...v });
  if (suite === 'break') {
    for (const layer of ['chest', 'head']) for (const mult of [0.8, 0.95, 1.05]) { run({ test: 'T13', layer, mult, hold: 3 }); run({ test: 'T13', layer, mult, tilt: 30, pushdir: 'blade' }); run({ test: 'T13', layer, mult, combo: 1 }); run({ test: 'T13', layer, mult, mh: 8 }); run({ test: 'T13', layer, mult, mh: 0.5 }); }
    for (const dir of ['edge', 'pull', 'push']) for (const mult of [0.8, 0.95, 1.05]) { run({ test: 'T14', part: 'chest', L: 0.08, dir, mult, hold: 3 }); run({ test: 'T14', part: 'chest', L: 0.08, dir, mult, off: 0.3 }); run({ test: 'T14', part: 'chest', L: 0.08, dir, mult, tilt: 30 }); }
    for (const cp of [0.05, 0.5]) run({ test: 'ROT', part: 'chest', L: 0.08, couple: cp });
    for (const layer of ['chest', 'head', 'skin']) { for (const k of [0.95, 1.05]) { run({ test: 'T15', layer, k }); run({ test: 'T15', layer, k, madd: 2.5 }); run({ test: 'T15', layer, k, tilt: 30 }); } run({ test: 'T15', layer, v0: 4 }); run({ test: 'T15', layer, v0: 4, madd: 2.5 }); }
    for (const k of [0.8, 1.2, 2]) run({ test: 'T15', layer: 'chest', k, combo: 1 });
    run({ test: 'LEN' });
  }
}
for (const W of Ws) for (const cand of cands) {
  const base = { W, cand, vf, anchor, y0, kcL, mu0: cand === 'K5' ? 'known' : 'sw' };
  const run = (c) => { try { out(mechCase3({ ...base, ...c })); } catch (e) { out({ ...base, ...c, err: String(e.message).slice(0, 80) }); } };
  if (suite === 'extra') {
    for (const layer of ['chest', 'head']) for (const mult of [1.05, 1.1, 1.2]) run({ test: 'T13', layer, mult });
    for (const layer of ['chest']) for (const mult of [0.8, 1.2]) for (const v of [{ mh: 0.5 }, { mh: 8 }, { mh: 8, handrot: 1 }, { mh: 8, atAnchor: 1 }, { mh: 8, iters: 30 }, { mh: 8, iters: 60 }]) run({ test: 'T13', layer, mult, ...v });
    for (const cp of [0.05, 0.2]) run({ test: 'ROT', part: 'chest', L: 0.08, couple: cp, hold: 3 });
  }
  if (suite === 'vf') for (const layer of ['chest']) for (const mult of [0.8, 0.95, 1.05, 1.1]) run({ test: 'T13', layer, mult, hold: mult < 1 ? 3 : 0.6 });
}
for (const W of Ws) for (const cand of cands) {
  const base = { W, cand, vf, anchor, y0, kcL, mu0: cand === 'K5' ? 'known' : 'sw' };
  const run = (c) => { try { out(mechCase3({ ...base, ...c })); } catch (e) { out({ ...base, ...c, err: String(e.message).slice(0, 80) }); } };
  if (suite === 'th') for (const layer of ['chest', 'head']) for (const mult of [0.8, 1.2]) for (const mh of [0, 0.5, 1.5, 5, 8]) run({ test: 'T13', layer, mult, mh });
  if (suite === 'long') for (const layer of ['chest', 'head']) run({ test: 'T13', layer, mult: 0.8, hold: 15 });
}
