// r48 시험 장면 — 꿴 칼에 아는 힘을 걸어 살 속 버팀(칼끝 장부 · combat.js pierceStep)이 값만큼 버티는지 잰다.
//  게임 코드는 그대로. 재는 도구 안에서만: 무중력 · 과녁 토막 붙박음(다른 토막은 고정 몸 · 충돌 끔 · 그 토막은 고정 관절로 땅에) · 친 쪽 몸은 멀리 고정 ·
//  손 – 칼 관절을 떼고 칼을 꿰는 동안 칼 빠르기를 도구가 정함(실제로 찔러 넣어 장부를 엶 — 장부를 손으로 열지 않음) · 아는 힘 · 대리 손.
//  node rig.mjs --root=<칸> [--w=rapier,longsword] [--part=chest,abdomen] [--L=0.08,0.15] [--dir=flat,edge,pull,push] [--mult=0.5,0.8,1.2,2]
//               [--mode=free,hand] [--mh=1.5,5] [--joint=sph,fix] [--side=300] [--bone] [--T=0.6] [--json=<파일>]
//   mode free = 팔 없는 칼(힘을 칼에 — 옆은 꿴 칼날 가운데 점 · 축은 무게중심) · hand = 대리 손(힘을 손에)
//   joint sph = 게임의 손목과 같은 공 관절(칼 원점) · fix = 고정 관절 + 손 회전 잠금(칼 각도를 쥐는 팔)
//   --bone = 맞대 보는 줄: 가슴 뼈 띠(깊이 2.5 cm) 안에 칼끝을 세우고 미는 쪽 (L 무시 · 2.7 cm 까지 꿰어 멈춤)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const THREE = H.THREE; const R = H.RAPIER;
const { Combat } = await imp('src/combat.js'); const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE;
if (!PIERCE) { console.error('PIERCE 없음 — 새 셈 칸이 아님'); process.exit(1); }
const DT = H.DT;
const list = (k, d) => String(args[k] ?? d).split(',');
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(4));
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const Y = new THREE.Vector3(0, 1, 0);
const SIDE0 = PIERCE.post.side;

// ── 판정 코드가 건 충격량을 갈래마다 (piercePush 감쌈 · 읽기만) ──
let REC = null;
const oPP = Combat.prototype.piercePush;
Combat.prototype.piercePush = function (p, sw, vb, X, n, J, s) {
  if (REC && REC.p === p) {
    const mu = this.pierceMu(sw, vb, X, n); const cap = mu * s;
    const ax = Y.clone().applyQuaternion(q3(sw.rotation())); const cfg = p.pr.w.fighter.weaponCfg;
    const tip = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength + cfg.bladeLength);
    const na = n.x * ax.x + n.y * ax.y + n.z * ax.z; const Q = PIERCE.post;
    let br, F;
    if (Math.abs(na) < 0.5) { br = 'side'; F = Q.side * (p.Lin > 0 ? p.Lin : PIERCE.sideMin); }
    else if (Math.hypot(X.x - tip.x, X.y - tip.y, X.z - tip.z) < 1e-5) {
      if (!p.pierced) { br = 'skin'; F = null; }
      else { const bone = (p.boneSteps || 0) > (p.__bs || 0); p.__bs = p.boneSteps || 0; br = bone ? 'bone' : 'cut'; F = Q.cut + (bone ? PIERCE.bone[p.zone].F : 0); }
    } else { br = na > 0 ? 'fric' : 'out'; F = (na > 0 ? Q.fric : Q.out) * p.Lin; }
    const b = (REC.br[br] ||= { steps: 0, capped: 0, J: 0, ratio: [] });
    b.steps++; b.J += J; if (F && J < F * DT * (1 - 1e-6)) b.capped++; if (F) b.ratio.push(J / (F * DT));
    if (F) { b.capMin = Math.min(b.capMin ?? 1e9, cap); }
    // 칼 몸에 건 충격량을 시험 방향으로 (+ = 힘과 같은 쪽)
    REC.Jdir += -J * (n.x * REC.d.x + n.y * REC.d.y + n.z * REC.d.z);
  }
  return oPP.call(this, p, sw, vb, X, n, J, s);
};

function setupRound(W) {
  const G = H.newRound({ seed: 4001, weapon: W, weapon2: W, walls: false });
  G.world.gravity = { x: 0, y: 0, z: 0 };
  const A = G.player, V = G.enemy, w = G.world;
  w.removeImpulseJoint(A.gripJoint, true); A.gripJoint = null;
  if (A.gripCone) { for (const j of A.gripCone) w.removeImpulseJoint(j, true); A.gripCone = null; }
  for (const name in A.bodies) { const rb = A.bodies[name]; const t = rb.translation(); rb.setTranslation({ x: t.x - 40, y: t.y, z: t.z + 40 }, true); rb.setBodyType(R.RigidBodyType.Fixed, true); }
  return { G, A, V, w };
}

function pinPart(w, V, part) {
  for (const name in V.bodies) if (name !== part) { const b = V.bodies[name]; b.setBodyType(R.RigidBodyType.Fixed, true); for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(0); } // 다른 토막과 칼의 굳은 닿음 끔 (도구 안에서만 — 옆으로 간 칼이 이웃 토막에 걸려 서는 것을 뺌)
  const rb = V.bodies[part]; const t = rb.translation(), q = rb.rotation();
  const anchor = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(t.x, t.y, t.z).setRotation(q));
  w.createImpulseJoint(R.JointData.fixed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), anchor, rb, true);
  return rb;
}

function step(G) { G.player.cacheState(); G.enemy.cacheState(); G.world.step(G.eventQueue, G.combat.physicsHooks); G.combat.afterStep(G.world, G.eventQueue); G.t += DT; }

function runCase(o) {
  const { G, A, V, w } = setupRound(o.W); const C = G.combat;
  PIERCE.post.side = o.side ?? SIDE0;
  const vb = pinPart(w, V, o.part); const vcol = vb.collider(0);
  const cfg = A.weaponCfg; const sw = A.sword; const Lb = cfg.bladeLength, hilt = cfg.hiltLength;
  // 들어갈 겉: 과녁 콜라이더의 축 가운데 친 쪽(세계 −x)을 가장 많이 보는 축의 겉 가운데
  const cq = q3(vcol.rotation()), cp = v3(vcol.translation()); const he = vcol.halfExtents();
  const toward = new THREE.Vector3(-1, 0, 0).applyQuaternion(cq.clone().invert());
  const ks = ['x', 'y', 'z']; let kb = 'x'; for (const k of ks) if (Math.abs(toward[k]) > Math.abs(toward[kb])) kb = k;
  const nl = new THREE.Vector3(); nl[kb] = Math.sign(toward[kb]);
  const nOut = nl.clone().applyQuaternion(cq);
  const Ew = cp.clone().addScaledVector(nOut, he[kb]);
  const axis = nOut.clone().negate();
  const tip0 = Ew.clone().addScaledVector(nOut, 0.004);
  const org = tip0.clone().addScaledVector(axis, -(hilt + Lb));
  const sq = new THREE.Quaternion().setFromUnitVectors(Y, axis);
  sw.setTranslation({ x: org.x, y: org.y, z: org.z }, true); sw.setRotation(sq, true);
  const target = o.bone ? 0.027 : o.L; const vin = 1.0;
  const pk = `${A.index}:${vcol.handle}`;
  const inLenNow = () => { const ax = Y.clone().applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, hilt); return C.pierceInside(vcol, b0, ax, Lb, R).inLen; };
  const setV = (v) => { sw.setLinvel({ x: axis.x * v, y: axis.y * v, z: axis.z * v }, true); sw.setAngvel({ x: 0, y: 0, z: 0 }, true); };
  let k = 0, done = false, gateWhy = null;
  const oG = C.pierceGate.bind(C); C.pierceGate = (pr, S, P) => { const g = oG(pr, S, P); if (pr.v.part === o.part) gateWhy = gateWhy === 'in' ? 'in' : g.why; return g; };
  for (; k < 400; k++) {
    const L = inLenNow(); const rem = target - L;
    if (C.pierce.has(pk) && C.pierce.get(pk).pierced && Math.abs(rem) < 0.0005) { done = true; break; }
    setV(L <= 0 ? vin : Math.max(-vin, Math.min(vin, rem / DT)));
    step(G);
  }
  const res = { ...o, gate: gateWhy, inserted: done };
  const p = C.pierce.get(pk);
  if (!done || !p) { res.fail = !p ? 'no ledger' : 'not reached'; res.ledger = p ? { pierced: p.pierced, Lin: r4(p.Lin) } : null; return fin(G, res); }
  for (let i = 0; i < 12; i++) { setV(0); step(G); }
  const p2 = C.pierce.get(pk); if (!p2) { res.fail = 'closed in settle'; return fin(G, res); }
  // 그 순간의 값 (코드의 식 그대로)
  const Q = PIERCE.post; const L0 = p2.Lin;
  const bandOn = !!p2.band; const Bf = bandOn ? PIERCE.bone[p2.zone].F : 0;
  const val = o.dir === 'pull' ? Q.out * L0 : o.dir === 'push' ? Q.cut + Bf + Q.fric * L0 : Q.side * L0;
  const F = o.mult * val;
  // 방향 (세계 · 처음 값으로 고정)
  const ax0 = Y.clone().applyQuaternion(q3(sw.rotation())); const sq0 = q3(sw.rotation());
  let edgeL = new THREE.Vector3(1, 0, 0), flatL = new THREE.Vector3(0, 0, 1);
  for (const bc of A.swordColliders) if (C.info.get(bc.handle)?.part === 'blade' && bc.shapeType() === 1) { const h = bc.halfExtents(); if (h.z > h.x) { edgeL = new THREE.Vector3(0, 0, 1); flatL = new THREE.Vector3(1, 0, 0); } break; }
  const d = o.dir === 'push' ? ax0.clone() : o.dir === 'pull' ? ax0.clone().negate() : (o.dir === 'flat' ? flatL : edgeL).clone().applyQuaternion(sq0);
  // 꿴 칼날 가운데 (칼 몸 좌표로 적어 둠 — 칼의 그 점을 따라감)
  const g0 = (() => { const b0 = v3(sw.translation()).addScaledVector(ax0, hilt); return C.pierceInside(vcol, b0, ax0, Lb, R); })();
  const M0w = v3(sw.translation()).addScaledVector(ax0, hilt + 0.5 * (g0.a + g0.b));
  const M0s = M0w.clone().sub(v3(sw.translation())).applyQuaternion(sq0.clone().invert());
  const Ew0 = p2.Eb.clone().applyQuaternion(q3(vb.rotation())).add(v3(vb.translation()));
  const vb0 = v3(vb.translation());
  const matPt = () => M0s.clone().applyQuaternion(q3(sw.rotation())).add(v3(sw.translation()));
  // 대리 손
  let hand = null;
  if (o.mode === 'hand') {
    const t = sw.translation();
    const hd = R.RigidBodyDesc.dynamic().setTranslation(t.x, t.y, t.z).setRotation(sw.rotation());
    hand = w.createRigidBody(hd);
    w.createCollider(R.ColliderDesc.ball(0.04).setMass(o.mh).setCollisionGroups(0), hand);
    if (o.joint === 'fix') { hand.setEnabledRotations(false, false, false, true); w.createImpulseJoint(R.JointData.fixed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), hand, sw, true); }
    else w.createImpulseJoint(R.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), hand, sw, true);
  }
  const mu0 = C.pierceMu(sw, vb, M0w, d);
  // 맞대 보는 줄(되는 쪽): --lock = 칼과 과녁 토막을 고정 관절로 이음(움직일 수 없는 칼 — 재는 사슬이 0 을 읽는지)
  if (args.lock) w.createImpulseJoint(R.JointData.fixed(v3(vb.translation()).sub(v3(sw.translation())).applyQuaternion(q3(sw.rotation()).invert()), q3(sw.rotation()).invert().multiply(q3(vb.rotation())), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), sw, vb, true);
  // --pre = 같은 상한(min(값·dt, mu·s))을 스텝 '앞'에 건 꼴(밖 힘을 건 뒤의 빠르기로) — 차례만 바꾸면 버티는지
  const preHold = () => { const P = matPt(); const va = sw.velocityAtPoint(P), vv = vb.velocityAtPoint(P); const s = (va.x - vv.x) * d.x + (va.y - vv.y) * d.y + (va.z - vv.z) * d.z; if (s <= 0) return; const m = C.pierceMu(sw, vb, P, d); const J = Math.min(val * DT, m * s); sw.applyImpulseAtPoint({ x: -d.x * J, y: -d.y * J, z: -d.z * J }, P, true); };
  REC = { p: p2, br: {}, Jdir: 0, d };
  const N = Math.round((o.T ?? 0.6) / DT); const trace = []; let maxPart = 0, maxDev = 0; let endWhy = null;
  for (let i = 0; i < N; i++) {
    const J = { x: d.x * F * DT, y: d.y * F * DT, z: d.z * F * DT };
    if (hand) hand.applyImpulse(J, true);
    else if (o.dir === 'flat' || o.dir === 'edge') sw.applyImpulseAtPoint(J, matPt(), true);
    else sw.applyImpulse(J, true);
    if (args.pre) preHold();
    step(G);
    const x = matPt().sub(M0w).dot(d); trace.push(x);
    maxPart = Math.max(maxPart, v3(vb.translation()).distanceTo(vb0));
    const ax = Y.clone().applyQuaternion(q3(sw.rotation())); const Ew = p2.Eb.clone().applyQuaternion(q3(vb.rotation())).add(v3(vb.translation()));
    const rel = Ew.clone().sub(v3(sw.translation())); rel.addScaledVector(ax, -rel.dot(ax)); maxDev = Math.max(maxDev, rel.length());
    if (!C.pierce.has(pk) && !endWhy) { endWhy = `${p2.end}@${i}`; res.xClose = r4(x); }
    if (res.t5 == null && Math.abs(x) > 0.005) res.t5 = r4((i + 1) * DT);
  }
  REC = null;
  const nOpen = endWhy ? +endWhy.split('@')[1] : N; const a1 = Math.max(0, nOpen - 1), a0 = Math.max(0, a1 - 12); res.vOpen = a1 > a0 ? r4((trace[a1] - trace[a0]) / ((a1 - a0) * DT)) : null;
  const n24 = Math.min(24, N - 1); const vEnd = (trace[N - 1] - trace[N - 1 - n24]) / (n24 * DT);
  const va = sw.velocityAtPoint(matPt()), vv = vb.velocityAtPoint(matPt());
  Object.assign(res, { L0: r4(L0), val: r4(val), F: r4(F), bandOn, dist: r4(trace[N - 1]), vEnd: r4(vEnd), vInst: r4((va.x - vv.x) * d.x + (va.y - vv.y) * d.y + (va.z - vv.z) * d.z),
    partMove: r4(maxPart), devE: r4(maxDev), end: endWhy, LinEnd: r4(p2.Lin), boneBroke: p2.boneBroke, swordMass: r4(sw.mass()), mu0: r4(mu0), dx: trace.slice(0, 6).map((x, i) => r4((x - (i ? trace[i - 1] : 0)) * 1000)) });
  return { res, rec: null };
}
function fin(G, res) { return { res, rec: null }; }
const cases = [];
const Ws = list('w', 'rapier,longsword'), parts = list('part', 'chest,abdomen'), Ls = list('L', '0.08,0.15').map(Number), dirs = list('dir', 'flat,edge,pull,push');
const mults = list('mult', '0.5,0.8,1.2,2').map(Number), modes = list('mode', 'free,hand'), mhs = list('mh', '1.5,5').map(Number), joints = list('joint', 'sph,fix');
const sides = args.side ? list('side', '300').map(Number) : [SIDE0];
for (const W of Ws) for (const side of sides) {
  if (args.bone) { for (const mode of modes) for (const mult of mults) for (const mh of mode === 'hand' ? mhs : [0]) for (const joint of mode === 'hand' ? joints : ['-']) cases.push({ W, part: 'chest', L: 0.027, dir: 'push', mult, mode, mh, joint, side, bone: true }); continue; }
  for (const part of parts) for (const L of Ls) for (const dir of dirs) for (const mode of modes) for (const mh of mode === 'hand' ? mhs : [0]) for (const joint of mode === 'hand' ? joints : ['-']) for (const mult of mults) cases.push({ W, part, L, dir, mult, mode, mh, joint, side });
}
const results = [];
for (const c of cases) {
  // 갈래 장부: runCase 안의 REC 를 바깥에서 보려 전역 훅
  let last = null; const keep = Combat.prototype.piercePush;
  Combat.prototype.piercePush = function (...a) { if (REC) last = REC; return keep.apply(this, a); };
  const r = runCase(c).res; Combat.prototype.piercePush = keep;
  if (last) { r.br = {}; for (const [k, b] of Object.entries(last.br)) { const rs = b.ratio.slice().sort((x, y) => x - y); r.br[k] = { steps: b.steps, cappedFrac: r4(b.capped / b.steps), J: r4(b.J), ratioMed: r4(rs.length ? rs[rs.length >> 1] : null) }; } r.Jdir = r4(last.Jdir); }
  results.push(r);
  console.log(JSON.stringify({ W: r.W, part: r.part, L: r.L, dir: r.dir, mode: r.mode, mh: r.mh, joint: r.joint, side: r.side, mult: r.mult, val: r.val, dist: r.dist, vEnd: r.vEnd, vOpen: r.vOpen, end: r.end, t5: r.t5, xClose: r.xClose, mu0: r.mu0, dx: r.dx, fail: r.fail, gate: r.gate, br: r.br, partMove: r.partMove }));
}
if (args.json) writeFileSync(String(args.json), JSON.stringify({ pierce: PIERCE, results }));
