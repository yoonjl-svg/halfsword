// 다른 길로 재는 관절 전달 토크 (엔진 몫): 먼 쪽 묶음의 Δ(선·각)운동량 − 중력 − 몸에 쌓인 사용자 힘(userForce/userTorque) − 엔진 감쇠.
//  각 몸 τ = I_w(q0)(ω1−ω0)/dt (엔진 풀이와 같은 꼴) · 닿은 스텝은 뺌 · 심판 코드는 안 씀.
//  node probe.mjs <칸> <seed> <secs> [w1] [w2]
import url from 'node:url'; import path from 'node:path';
const [C, seedS, secsS, w1 = 'longsword', w2 = 'rapier'] = process.argv.slice(2);
const H = await import(url.pathToFileURL(path.join(C, 'tools/sim/harness_m.mjs')).href);
const G = H.newRound({ walls: true, seed: +seedS, weapon: w1, weapon2: w2, AI2Class: H.AI });
const W = G.world, DT = W.timestep, g = W.gravity;
const v3 = (a) => ({ x: a.x, y: a.y, z: a.z }), add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), sc = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const cr = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = (a) => Math.hypot(a.x, a.y, a.z);
const rot = (q, v) => { const t = sc(cr(q, v), 2); return add(add(v, sc(t, q.w)), cr(q, t)); }, conj = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const Iw = (b, q, w) => { const I = b.principalInertia(), f = b.principalInertiaLocalFrame(), qq = { x: 0, y: 0, z: 0, w: 1 }; const qf = mulq(q, f); const l = rot(conj(qf), w); return rot(qf, { x: I.x * l.x, y: I.y * l.y, z: I.z * l.z }); };
function mulq(a, b) { return { x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z }; }
const LIM = { uarmO: 100, farmO: 80, farmS: 80, uarmS: 100, sword: 25 };
const jobs = [];
for (const f of [G.player, G.enemy]) for (const n of ['uarmO', 'farmO', 'farmS', 'uarmS', 'sword']) {
  const J = n === 'sword' ? (f.gripJoint && { joint: f.gripJoint, parent: f.bodies.farmS, type: 'ball' }) : f.jointByName[n]; if (!J?.joint) continue;
  const set = n === 'uarmO' ? [f.bodies.uarmO, f.bodies.farmO] : n === 'farmO' ? [f.bodies.farmO] : n === 'uarmS' ? [f.bodies.uarmS, f.bodies.farmS, f.sword].filter(Boolean) : n === 'sword' ? [f.sword] : [f.bodies.farmS, f.sword].filter(Boolean);
  jobs.push({ who: f.name ?? f.index, n, J, set, hinge: J.type === 'hinge', L: LIM[n], st: { n: 0, over: 0, peak: 0, sum: 0, skip: 0, hist: [0, 0, 0, 0, 0] } });
}
const touched = (b) => { for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); let t = false; W.contactPairsWith(c, (o) => { W.contactPair(c, o, (m) => { if (m.numContacts() > 0) t = true; }); }); if (t) return true; } return false; };
const ws = W.step;
W.step = function (...a) {
  const pre = jobs.map((j) => j.J.joint ? { pa: add(v3(j.J.parent.translation()), rot(j.J.parent.rotation(), j.J.joint.anchor1())), qp: j.J.parent.rotation(), b: j.set.map((b) => ({ m: b.mass(), c: v3(b.translation()), q: b.rotation(), v: v3(b.linvel()), w: v3(b.angvel()), F: v3(b.userForce()), T: v3(b.userTorque()) })) } : null);
  const r = ws.apply(this, a);
  jobs.forEach((j, k) => {
    const p = pre[k]; if (!p || !j.J.joint) return;
    if (j.set.some(touched)) { j.st.skip++; return; }
    let tau = { x: 0, y: 0, z: 0 }, D = { x: 0, y: 0, z: 0 };
    j.set.forEach((b, i) => {
      const s = p.b[i], ld = b.linearDamping(), ad = b.angularDamping();
      const v1 = sc(v3(b.linvel()), 1 + ld * DT), w1 = sc(v3(b.angvel()), 1 + ad * DT); // 감쇠 앞 속도로 되돌림
      const acc = sc(sub(v1, s.v), 1 / DT);
      const r0 = sub(s.c, p.pa);
      // 관절이 이 몸에 준 몫 = 전체 − 중력 − 사용자 힘 (점 pa 둘레)
      const Fj = sub(sub(sc(acc, s.m), sc(g, s.m)), s.F);
      const Tc = sub(sc(Iw(b, s.q, sub(w1, s.w)), 1 / DT), s.T);
      tau = add(tau, add(Tc, cr(r0, Fj))); D = add(D, add(s.T, cr(r0, s.F)));
    });
    if (j.hinge) { const ax = rot(p.qp, { x: 0, y: 0, z: 1 }); tau = sc(ax, dot(tau, ax)); D = sc(ax, dot(D, ax)); }
    const m = len(tau); const st = j.st; st.n++; st.sum += m; st.peak = Math.max(st.peak, m); if (m > 1.05 * j.L) st.over++; const t2 = len(add(tau, D)), dm = len(D); if (t2 > 1.05 * j.L) st.overED = (st.overED || 0) + 1; if (dm > 1.05 * j.L) st.overD = (st.overD || 0) + 1; st.peakED = Math.max(st.peakED || 0, t2); st.peakD = Math.max(st.peakD || 0, dm);
    st.hist[Math.min(4, Math.floor(m / j.L * 2))]++; // 0-0.5L · 0.5-1L · 1-1.5L · 1.5-2L · 2L+
  });
  return r;
};
const n = Math.round(+secsS / DT);
for (let i = 0; i < n; i++) G.step();
for (const j of jobs) console.log(JSON.stringify({ who: j.who, joint: j.n, L: j.L, measured: j.st.n, skipped: j.st.skip, over105: j.st.over, peak: +j.st.peak.toFixed(1), mean: +(j.st.sum / j.st.n).toFixed(1), hist: j.st.hist, overEplusDecl: j.st.overED || 0, overDeclOnly: j.st.overD || 0, peakEplusDecl: +(j.st.peakED || 0).toFixed(1), peakDecl: +(j.st.peakD || 0).toFixed(1) }));
