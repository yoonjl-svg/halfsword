// r46 읽는 쪽 재기 (반박 검토) — r44 rd/rmeasure 를 본뜸. 장부의 수(힘 · 일 · 깊이)를 쓰지 않고 엔진 질의(containsPoint · projectPoint · intersectsShape · contactPair)와
//  applyImpulseAtPoint 부름 감싸기로 잰다. 읽기만: 몸에 힘 · 자리 · 빠르기를 걸지 않음. 장부는 '열렸나'(Map) · 뼈 콜라이더가 어느 것인가(pierceEng 열쇠) · 깨졌다고 했나(kBreak) · T12 비교 값(p.Lin)만 본다.
//  T13 ②: 뼈 콜라이더 ↔ 칼날 엔진 닿음 힘 = contactImpulse 합 / dt (날) 와 × n/(n+1) (고친 값 — 이 엔진은 닿음 충격량을 (n+1)/n 배로 내준다: tools/sim/honesty.mjs 의 KC · t13a 로 다시 잼)
//  node rmeasure.mjs --root=<칸> --scene=near|lunge|fight [--w=rapier,longsword] [--seeds=..] [--mode=armwait|armfirst] [--add=0.45] [--secs=30] --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const REPO = '/home/user/halfsword';
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const { Combat } = await imp('src/combat.js');
const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE ?? null;
const { runLunge } = await import(pathToFileURL(join(REPO, 'docs/strike/physics2_proto/r33/lunge_lib.mjs')).href);
const M = makeMeasure(H); const DT = H.DT;
const SCENE = String(args.scene ?? 'near'); const WS = String(args.w ?? 'rapier,longsword').split(',');
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const r5 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(5));
const NS = 100; const HAS_P = !!Combat.prototype.pierceStep; const HAS_E = !!Combat.prototype.pierceEngSet;
let cur = null, phase = null, impLog = [], afterLog = [], wrapped = false;
function wrapRB(rb) {
  if (wrapped) return; wrapped = true; const proto = Object.getPrototypeOf(rb);
  const o = proto.applyImpulseAtPoint; proto.applyImpulseAtPoint = function (J, P, w) { if (!phase) return o.call(this, J, P, w); const rec = { h: this.handle, J: { x: J.x, y: J.y, z: J.z } }; (phase === 'pierce' ? impLog : afterLog).push(rec); return o.call(this, J, P, w); };
  const oi = proto.applyImpulse; proto.applyImpulse = function (J, w) { if (phase) afterLog.push({ h: this.handle, J }); return oi.call(this, J, w); };
  for (const nm of ['setLinvel', 'setAngvel', 'setTranslation', 'setRotation', 'addForce', 'addTorque', 'addForceAtPoint']) { const f = proto[nm]; proto[nm] = function (...a) { if (phase && cur?.on) cur.writes[nm] = (cur.writes[nm] ?? 0) + 1; return f.apply(this, a); }; } // 숨은 도움 찾기: 판정 코드(afterStep) 안에서 몸에 직접 쓰는 부름
}
function bladeLine(f) { const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); return { ax, b0, L: cfg.bladeLength, tip: b0.clone().addScaledVector(ax, cfg.bladeLength) }; }
const sdep = (col, pt) => { const pj = col.projectPoint(pt, false); if (!pj) return null; const d = Math.hypot(pj.point.x - pt.x, pj.point.y - pt.y, pj.point.z - pt.z); return pj.isInside ? d : -d; };
function inside(vcol, bl) {
  const c = v3(vcol.translation()); const seg = bl.tip.clone().sub(bl.b0); const t = Math.max(0, Math.min(1, c.clone().sub(bl.b0).dot(seg) / seg.lengthSq())); if (bl.b0.clone().addScaledVector(seg, t).distanceTo(c) > 0.6) return null;
  let n = 0, s0 = null, s1 = null, dmax = 0; const pt = new THREE.Vector3();
  for (let i = 0; i < NS; i++) { const s = (bl.L * (i + 0.5)) / NS; pt.copy(bl.b0).addScaledVector(bl.ax, s); if (vcol.containsPoint(pt)) { n++; if (s0 == null) s0 = s; s1 = s; if ((i & 3) === 0 || i === NS - 1) dmax = Math.max(dmax, sdep(vcol, pt) ?? 0); } }
  const tipIn = vcol.containsPoint(bl.tip); return { len: (n * bl.L) / NS, dmax, mid: s0 == null ? null : bl.b0.clone().addScaledVector(bl.ax, 0.5 * (s0 + s1)), tipIn, tipD: tipIn ? sdep(vcol, bl.tip) : 0 };
}
const blades = (C, f) => f.swordColliders.filter((c) => C.info.get(c.handle)?.part === 'blade');
function overlap(f, C, vcol) { for (const bc of blades(C, f)) if (vcol.shape.intersectsShape(vcol.translation(), vcol.rotation(), bc.shape, bc.translation(), bc.rotation())) return true; return false; }
function pairJ(world, a, b) { let J = 0, n = 0; world.contactPair(a, b, (m) => { for (let q = 0, k = m.numContacts(); q < k; q++) { J += Math.max(0, m.contactImpulse(q)); n++; } }); return { J, n }; }
function rigidJ(world, f, C, col) { let J = 0; for (const bc of f.swordColliders) J += pairJ(world, bc, col).J; return J; }
function bodyCols(C, world, vic) { const out = []; for (const [h, inf] of C.info) if (inf.fighter === vic && inf.kind !== 'weapon') { const col = world.getCollider(h); if (col) out.push({ h, col, part: inf.part, rb: col.parent() }); } return out; }
const mot = (rb) => ({ lv: v3(rb.linvel()), av: v3(rb.angvel()), com: v3(rb.worldCom()) });
const pvel = (m, P) => m.lv.clone().add(m.av.clone().cross(P.clone().sub(m.com)));
function contactWork(world, bc, bone, swB, vB, pre) { // 엔진 닿음이 한 일: Σ Jn · (갈라지는 빠르기 앞 + 뒤)/2 (닿음 점마다) — 양수면 닿음이 에너지를 넣음
  let W = 0, vsepMax = -Infinity; const nowS = mot(swB), nowV = mot(vB);
  world.contactPair(bc, bone, (m, flipped) => { const c1 = flipped ? bone : bc; const n = v3(m.normal()); const t = v3(c1.translation()), q = q3(c1.rotation());
    for (let i = 0, k = m.numContacts(); i < k; i++) { const J = m.contactImpulse(i); if (!(J > 0)) continue; const P = v3(m.localContactPoint1(i)).applyQuaternion(q).add(t);
      const sep = (mS, mV) => { const v1 = flipped ? pvel(mV, P) : pvel(mS, P), v2 = flipped ? pvel(mS, P) : pvel(mV, P); return v2.sub(v1).dot(n); };
      const sb = sep(pre.s, pre.v), sa = sep(nowS, nowV); W += J * 0.5 * (sb + sa); vsepMax = Math.max(vsepMax, sa); } });
  return { W, vsepMax };
}
const newCur = (meta) => ({ meta, on: false, pairs: [], k: 0, G: null, writes: {}, mass0: new Map(),
  t1: { calls: 0, foreign: 0, maxJ: 0 }, led: new Map(), t3: { stepsIn: 0, pierce: 0, rigid: 0, cut: 0, secret: 0, ghost: 0, runs: { one: 0, two: 0, long: 0 }, list: [] }, ghostRun: new Map(),
  t4: { steps: 0, bad: 0 }, t5: { open3: 0, closedIn: 0, closedInList: [], nextOv: 0, nextOvPushed: 0, nextOvJmax: 0, nextList: [] }, pend: [],
  b: { ev: [], mis: 0, misCorr: 0, misList: [], passNoBreak: 0, passList: [], skip: 0, foreign: 0, foreignJ: 0, staleOpen: 0, trashLive: 0, trashMax: 0, massBad: 0, massChgAll: 0, abSeg: 0, abOther: 0, abTrash: 0, Wpos: 0, Wmax: -Infinity, Wlist: [], afterBreakJ: 0, afterBreakList: [], toggles: 0, bounce: 0, downSteps: 0, twoSeg: 0, mutual: 0, pre: new Map(), trashAge: new Map() },
  stuck: new Map(), stuckEp: [], drops: 0, armed: new Map(), wounds: [], start: null, tipTrack: new Map() });
const watched = (att, vic) => cur && cur.on && cur.pairs.some(([a, v]) => a === att && v === vic);
if (HAS_P) {
  const oPS = Combat.prototype.pierceStep, oPE = Combat.prototype.pierceEnd;
  Combat.prototype.pierceStep = function (world, p, dt) {
    const att = p.pr.w.fighter, vic = p.pr.v.fighter; if (!watched(att, vic)) return oPS.call(this, world, p, dt);
    const vcol = world.getCollider(p.pr.vc); const sw = p.pr.w.body, vb = p.pr.v.body; const bl = sw ? bladeLine(att) : null; const g = vcol && bl ? inside(vcol, bl) : null;
    let R = cur.led.get(p); if (!R) { const bt = bl && vcol ? sdep(vcol, bl.tip) : null; const sv = bl ? (() => { const a = sw.velocityAtPoint(bl.tip), b2 = vb.velocityAtPoint(bl.tip); return (a.x - b2.x) * bl.ax.x + (a.y - b2.y) * bl.ax.y + (a.z - b2.z) * bl.ax.z; })() : null;
      R = { att: att.index, part: p.pr.v.part, zone0: p.zone0 ?? null, tip0: bt, sAx0: sv, diffs: [], outStreak: 0, entered: false, end: null, boneMet: 0, broke: 0, passMax: 0, Fmax: 0 }; cur.led.set(p, R); } // tip0: 장부의 첫 스텝(문이 열린 스텝 뒤) 칼끝의 겉 깊이 (엔진 projectPoint · 안이면 +)
    let lat = 0; if (g && g.len >= 0.005 && g.mid) { const va = sw.velocityAtPoint(g.mid), vv = vb.velocityAtPoint(g.mid); const rel = new THREE.Vector3(va.x - vv.x, va.y - vv.y, va.z - vv.z); rel.addScaledVector(bl.ax, -rel.dot(bl.ax)); lat = rel.length(); }
    impLog = []; phase = 'pierce'; try { oPS.call(this, world, p, dt); } finally { phase = 'after'; }
    if (impLog.length) { cur.t1.calls++; const sJ = new THREE.Vector3(); for (const a of impLog) { if (a.h !== sw.handle && a.h !== vb.handle) cur.t1.foreign++; sJ.add(v3(a.J)); } cur.t1.maxJ = Math.max(cur.t1.maxJ, sJ.length()); }
    if (g && g.len >= 0.005 && lat > 0.05) { cur.t4.steps++; let latJ = 0; for (const a of impLog) { const J = v3(a.J); latJ = Math.max(latJ, J.addScaledVector(bl.ax, -J.dot(bl.ax)).length()); } if (latJ < 1e-12) cur.t4.bad++; }
    if (p.entered) R.entered = true; R.skipG = p.boneSkip ?? 0;
    const open = this.pierce.has(p.pk);
    if (p.entered && open && p.Lin != null && g) R.diffs.push(Math.abs(p.Lin - g.len));
    if (open && vcol) { if (!overlap(att, this, vcol)) { R.outStreak++; if (R.outStreak === 3) cur.t5.open3++; } else R.outStreak = 0; }
  };
  Combat.prototype.pierceEnd = function (p, why) {
    oPE.call(this, p, why); const R = cur?.led.get(p); if (!R) return; R.end = why;
    const world = cur.G.world; const vcol = world.getCollider(p.pr.vc); if (vcol && p.pr.w.fighter.sword) cur.pend.push({ R, p, vcol, att: p.pr.w.fighter, k: cur.k, why });
  };
}
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre = null) { const r = oS.call(this, pr, point, passing, pre); if (r && watched(pr.w.fighter, pr.v.fighter)) cur.wounds.push({ k: cur.k, att: pr.w.fighter.index, part: pr.v.part, type: r?.type ?? null, sev: r?.severity ?? 0 }); return r; };
function allBodies(G) { const out = []; for (const f of [G.player, G.enemy]) { for (const n in f.bodies) out.push(f.bodies[n]); if (f.sword) out.push(f.sword); } return out; }
const massSig = (rb) => { const I = rb.principalInertia(); return [rb.mass(), I.x, I.y, I.z]; };
function attach(G) {
  cur.G = G; const C = G.combat; wrapRB(G.player.sword);
  for (const rb of allBodies(G)) cur.mass0.set(rb.handle, massSig(rb));
  cur.start = { P: v3(G.player.bodies.pelvis.translation()), E: v3((G.enemy.bodies.chest ?? G.enemy.bodies.pelvis).translation()) };
  const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) {
    if (cur?.on && HAS_E) preAfter(world, C);
    afterLog = []; phase = 'after'; try { oAS(world, eq); } finally { phase = null; }
    if (cur?.on) perStep(world, C);
    if (cur) cur.k++;
  };
}
let bonePre = []; // 이번 엔진 스텝에 서 있던 뼈 · 받침 콜라이더의 읽은 값 (afterStep 앞)
function preAfter(world, C) {
  const b = cur.b; bonePre = []; const KC = world.integrationParameters.numSolverIterations / (world.integrationParameters.numSolverIterations + 1);
  for (const [h, p] of C.pierceEng) {
    const col = world.getCollider(h); if (!col) continue; const att = p.pr.w.fighter; if (!att.sword) continue;
    let raw = 0, W = 0, vsep = -Infinity; const pre = b.pre.get(h);
    for (const bc of blades(C, att)) { raw += pairJ(world, bc, col).J / DT; if (pre) { const cw = contactWork(world, bc, col, att.sword, p.pr.v.body, pre); W += cw.W; vsep = Math.max(vsep, cw.vsepMax); } }
    // 다른 것과 닿음 (칼날 밖)
    world.contactPairsWith(col, (o) => { const inf = C.info.get(o.handle); if (inf && inf.part === 'blade' && inf.fighter === att) return; const r = pairJ(world, col, o); if (r.n > 0) { b.foreign++; b.foreignJ += r.J; } });
    const bl = bladeLine(att); const tipD = col.containsPoint(bl.tip) ? sdep(col, bl.tip) : 0;
    const kind = p.eng?.kind ?? '?'; const B = PIERCE.bone[p.zone ?? p.zone0];
    bonePre.push({ h, p, kind, raw, corr: raw * KC, F: B?.F ?? null, kB: p.kBreak, W, vsep, tipD, down: p.pr.v.fighter.state !== 'stand' });
  }
}
function perStep(world, C) {
  const k = cur.k, b = cur.b;
  if (!cur.meta.fight) { cur.lastP = v3(cur.G.player.bodies.pelvis.translation()); cur.lastE = v3((cur.G.enemy.bodies.chest ?? cur.G.enemy.bodies.pelvis).translation()); }
  // ── 뼈 (T13 ② · 숨은 도움) ──
  if (HAS_E) {
    const segs = new Map();
    for (const e of bonePre) {
      if (e.kind !== 'bone') continue; const R = cur.led.get(e.p);
      const broke = e.p.kBreak != null && e.p.kBreak !== e.kB;
      if (e.raw > 0 || broke) { b.ev.push(1); const over = e.raw > e.F, overC = e.corr > e.F; if (broke !== over) { b.mis++; if (b.misList.length < 12) b.misList.push({ s: cur.meta.seed, W: cur.meta.W, k, raw: r5(e.raw), F: e.F, broke }); } if (broke !== overC) { b.misCorr++; if ((b.misCList ||= []).length < 12) b.misCList.push({ s: cur.meta.seed, W: cur.meta.W, k, raw: r5(e.raw), corr: r5(e.corr), F: e.F, broke }); }
        if (R) { R.boneMet = 1; R.Fmax = Math.max(R.Fmax, e.raw); if (broke) R.broke = 1; } }
      if (!broke && e.tipD > 0.005) { b.passNoBreak++; if (b.passList.length < 12) b.passList.push({ s: cur.meta.seed, W: cur.meta.W, k, d: r5(e.tipD), raw: r5(e.raw) }); }
      if (R && !broke) R.passMax = Math.max(R.passMax, e.tipD);
      if (Number.isFinite(e.W) && e.raw > 0) { b.Wmax = Math.max(b.Wmax, e.W); if (e.W > 0.05) { b.Wpos++; if (b.Wlist.length < 12) b.Wlist.push({ s: cur.meta.seed, W: cur.meta.W, k, w: r5(e.W), raw: r5(e.raw), vsep: r5(e.vsep) }); } }
      if (e.vsep > 0.05 && e.raw > 0) { b.bounce++; if ((b.bList ||= []).length < 10) b.bList.push({ s: cur.meta.seed, W: cur.meta.W, k, vsep: r5(e.vsep), raw: r5(e.raw), broke, W: r5(e.W) }); }
      const pr = b.togg?.get(e.h) ?? []; pr.push(e.raw > 0 ? 1 : 0); (b.togg ||= new Map()).set(e.h, pr);
      if (e.down && e.raw > 0) b.downSteps++;
      if (broke) cur.brokeAt = cur.brokeAt ?? k, b.after = (b.after || []).concat([{ p: e.p, k }]);
      const vk = e.p.pr.v.fighter.index; segs.set(`${e.p.pr.w.fighter.index}`, (segs.get(`${e.p.pr.w.fighter.index}`) ?? 0) + 1); segs.set(`v${vk}`, 1);
    }
    for (const [key, n] of segs) if (!key.startsWith('v') && n >= 2) b.twoSeg++;
    if (segs.has('v0') && segs.has('v1')) b.mutual++;
    // 깨진 다음 스텝: 그 칼 ↔ 과녁 몸 모든 콜라이더 엔진 충격량 (침투 보정이 밀어내나)
    if (b.after?.length) { const keep = []; for (const x of b.after) { if (x.k === k) { keep.push(x); continue; } if (x.k === k - 1) { let J = 0, js = 0, jo = 0, jt = 0; const att = x.p.pr.w.fighter; if (att.sword) for (const bc of bodyCols(C, world, x.p.pr.v.fighter)) { const j = rigidJ(world, att, C, bc.col); if (bc.h === x.p.pr.vc) { js += j; if (j > 0.05 && (b.abList ||= []).length < 8) { const parts = {}; for (const sc of att.swordColliders) { const jj = pairJ(world, sc, bc.col).J; if (jj > 0) parts[C.info.get(sc.handle)?.part ?? '?'] = r5(jj); } b.abList.push({ s: cur.meta.seed, W: cur.meta.W, k, open: C.pierce.get(x.p.pk) === x.p, end: x.p.end ?? null, parts }); } } else jo += j; } for (const h of C.pierceEngTrash ?? []) { const c = world.getCollider(h); if (c && att.sword) jt += rigidJ(world, att, C, c); } J = js + jo + jt; b.abSeg = Math.max(b.abSeg, js); b.abOther = Math.max(b.abOther, jo); b.abTrash = Math.max(b.abTrash, jt); b.afterBreakJ = Math.max(b.afterBreakJ, J); if (J > 0.05 && b.afterBreakList.length < 8) b.afterBreakList.push({ s: cur.meta.seed, W: cur.meta.W, k, J: r5(J) }); } } b.after = keep; }
    // 장부가 닫혔는데 남은 모양 · 끈 모양의 수명
    for (const [h, p] of C.pierceEng) if (C.pierce.get(p.pk) !== p) b.staleOpen++;
    for (const h of C.pierceEngTrash ?? []) { const c = world.getCollider(h); if (!c) continue; if (c.collisionGroups() !== 0) b.trashLive++; const a = (b.trashAge.get(h) ?? 0) + 1; b.trashAge.set(h, a); b.trashMax = Math.max(b.trashMax, a); }
    // 질량 · 관성
    // 질량 · 관성: 뼈 · 받침 · 끈 모양을 단 몸(이번 스텝이나 앞 스텝)이 앞 스텝과 달라졌나 (다른 까닭의 바뀜은 massChgAll 로 따로)
    const host = new Set(); for (const [h] of C.pierceEng) { const c = world.getCollider(h); if (c?.parent()) host.add(c.parent().handle); } for (const h of C.pierceEngTrash ?? []) { const c = world.getCollider(h); if (c?.parent()) host.add(c.parent().handle); }
    for (const h of cur.hostPrev ?? []) host.add(h); cur.hostPrev = host;
    for (const rb of allBodies(cur.G)) { const m0 = cur.mass0.get(rb.handle); if (!m0) continue; const m1 = massSig(rb); const chg = m1.some((x, i) => Math.abs(x - m0[i]) > 1e-6 * Math.max(1, Math.abs(m0[i]))); if (chg) { b.massChgAll++; if (host.has(rb.handle)) b.massBad++; } cur.mass0.set(rb.handle, m1); }
    // 다음 엔진 스텝의 일 셈을 위한 앞 빠르기
    b.pre.clear(); for (const [h, p] of C.pierceEng) { const att = p.pr.w.fighter; if (att.sword) b.pre.set(h, { s: mot(att.sword), v: mot(p.pr.v.body) }); }
  }
  // ── T5 ②③: 닫힌 다음 스텝 ──
  if (cur.pend.length) { const keep = []; for (const x of cur.pend) { if (x.k >= k) { keep.push(x); continue; } if (!x.att.sword) continue; const g = inside(x.vcol, bladeLine(x.att)); const reopen = !!C.pierce?.has(x.p.pk); const ov = overlap(x.att, C, x.vcol); const J = rigidJ(world, x.att, C, x.vcol);
    if (!reopen && g && g.dmax > 0.005) { cur.t5.closedIn++; if (cur.t5.closedInList.length < 8) cur.t5.closedInList.push({ s: cur.meta.seed, W: cur.meta.W, k, why: x.why, d: r5(g.dmax) }); }
    if (!reopen && ov) { cur.t5.nextOv++; if (J > 1e-9) cur.t5.nextOvPushed++; cur.t5.nextOvJmax = Math.max(cur.t5.nextOvJmax, J); if (cur.t5.nextList.length < 8) cur.t5.nextList.push({ s: cur.meta.seed, W: cur.meta.W, k, why: x.why, J: r5(J), d: r5(g?.dmax ?? 0) }); } } cur.pend = keep; }
  // ── T3 · T6 · 떨굼 ──
  for (const [att, vic] of cur.pairs) {
    const was = cur.armed.get(att) ?? att.armed; if (was && !att.armed) cur.drops++; cur.armed.set(att, att.armed);
    if (!att.sword || !att.armed) { cur.stuck.set(att, 0); continue; }
    const bl = bladeLine(att); let anyIn = false; const secret = att.instantGhost > 0 || att.holdGhost > 0;
    for (const bb of bodyCols(C, world, vic)) {
      const g = inside(bb.col, bl); const key = `${att.index}:${bb.h}`;
      if (g && g.len > 0.01) anyIn = true;
      let ghost = false;
      if (g && g.dmax > 0.005) {
        cur.t3.stepsIn++; const led = C.pierce?.has(key);
        let rg = rigidJ(world, att, C, bb.col); if (HAS_E) for (const [h, p] of C.pierceEng) if (p.pr.vc === bb.h && p.pr.w.fighter === att) rg += rigidJ(world, att, C, world.getCollider(h));
        let cut = false; for (const [, c] of C.cutting) if (c.vc === bb.h && c.pr?.w?.fighter === att) cut = true;
        const swH = att.sword.handle; const cutImp = afterLog.some((a) => a.h === swH) && afterLog.some((a) => a.h === bb.rb.handle);
        if (led) cur.t3.pierce++; else if (rg > 1e-9) cur.t3.rigid++; else if (cut || cutImp) cur.t3.cut++; else if (secret) cur.t3.secret++; else { cur.t3.ghost++; ghost = true; if (cur.t3.list.length < 10) cur.t3.list.push({ s: cur.meta.seed, W: cur.meta.W, k, part: bb.part, d: r5(g.dmax) }); }
      }
      const run = cur.ghostRun.get(key) ?? 0;
      if (ghost) cur.ghostRun.set(key, run + 1); else if (run) { cur.t3.runs[run === 1 ? 'one' : run === 2 ? 'two' : 'long']++; cur.ghostRun.set(key, 0); }
    }
    const run = anyIn ? (cur.stuck.get(att) ?? 0) + 1 : 0;
    if (!anyIn && (cur.stuck.get(att) ?? 0) > 0) closeEp(att, vic, cur.stuck.get(att));
    cur.stuck.set(att, run);
  }
}
function closeEp(att, vic, steps) {
  const e = { att: att.index, steps, broke: cur.brokeAt != null };
  if (steps * DT > 0.6 && cur.start && !cur.meta.fight) { // 친 쪽 골반이 과녁 쪽으로 간 거리 dA · 과녁 가슴이 친 쪽으로 온 거리 dT (시작 줄 위)
    const dir = cur.start.E.clone().sub(cur.start.P).setY(0).normalize(); const P = cur.lastP.clone(), E = cur.lastE.clone();
    e.dA = r5(P.sub(cur.start.P).dot(dir)); e.dT = r5(-E.sub(cur.start.E).dot(dir)); }
  cur.stuckEp.push(e);
}
function finish(o) {
  for (const [att, n] of cur.stuck) if (n > 0) closeEp(att, att === cur.G.player ? cur.G.enemy : cur.G.player, n);
  for (const [key, run] of cur.ghostRun) if (run) cur.t3.runs[run === 1 ? 'one' : run === 2 ? 'two' : 'long']++;
  let tog = 0; for (const [, a] of cur.b.togg ?? []) for (let i = 2; i < a.length; i++) if (a[i] && !a[i - 1] && a.slice(0, i - 1).includes(1)) tog++; cur.b.toggles = tog;
  const leds = [...cur.led.values()].map((R) => { const d = R.diffs.sort((a, b) => a - b); return { att: R.att, part: R.part, zone0: R.zone0, entered: R.entered, end: R.end, boneMet: R.boneMet, broke: R.broke, passMax: r5(R.passMax), Fmax: r5(R.Fmax), tip0: r5(R.tip0), sAx0: r5(R.sAx0), skipG: R.skipG ?? 0, dMed: d.length ? d[d.length >> 1] : null, d2: d.filter((x) => x > 0.02).length }; });
  const b = { ...cur.b, ev: cur.b.ev.length, pre: undefined, togg: undefined, trashAge: undefined, after: undefined, Wmax: Number.isFinite(cur.b.Wmax) ? r5(cur.b.Wmax) : null };
  return { ...o, t1: cur.t1, t3: cur.t3, t4: cur.t4, t5: cur.t5, b, writes: cur.writes, leds, stuck06: cur.stuckEp.filter((e) => e.steps * DT > 0.6), stuckMax: Math.max(0, ...cur.stuckEp.map((e) => e.steps)) * DT, drops: cur.drops, wounds: cur.wounds.length, brokeAt: cur.brokeAt ?? null };
}
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } }; const GAP_MIN = 0.05;
function tapDist(G, P, E) { const { tip } = bladeLine(P); let best = Infinity; for (const name in E.bodies) { const col = E.bodies[name].collider(0); if (!col || !G.combat.info.get(col.handle)) continue; const sd = sdep(col, tip); if (sd != null) best = Math.min(best, -sd); } return best; }
const out = { scene: SCENE, hasPierce: HAS_P, hasEng: HAS_E, runs: [] };
if (SCENE === 'near' || SCENE === 'lunge') {
  const seeds = seedList(args.seeds ?? (SCENE === 'near' ? '4001-4040' : '7001-7010')); const mode = String(args.mode ?? 'armwait'); const add = +(args.add ?? 0.45);
  for (const W of WS) for (const s of seeds) {
    cur = newCur({ W, seed: s });
    const onTap = (G, P, E) => { cur.pairs = [[P, E]]; attach(G); cur.on = true; cur.k = 0; };
    if (SCENE === 'lunge') runLunge(M, H, s, W, { gap: BODY.reach[W] + BODY.front + add, walk: 0.6, post: 2.0, wb: true, onTap, tap: (P) => { const ok = P.skill.thrust(); if (ok && mode === 'armfirst' && P.skill.tap) P.skill.tap.lungeOff = true; return ok; } });
    else { const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
      // 고친 시작 거리 (r38 §10-4 · 짓는 쪽 pmeasure 와 같은 정의를 따로 짬): 탭 때 겨눈 칼끝 ↔ 과녁 겉이 5 cm 넘게 — 모자라면 골반 간격을 모자란 만큼 + 1 cm (적어도 2 cm) 늘려 다시 (열 번까지)
      const STOP = {}; let tries = 0, best = null;
      for (;;) { let d = null; try { M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 0, wb: true, onTap: (G, P, E) => { d = tapDist(G, P, E); M.freeWorld(G); throw STOP; } }); } catch (e) { if (e !== STOP) throw e; }
        if (best == null || d > best.d) best = { d, gn }; if (d > GAP_MIN || ++tries > 9) break; gn += Math.max(0.02, GAP_MIN + 0.01 - d); }
      cur.meta.dTap = r5(best.d); M.runThrust(s, W, { gap: best.gn, pelvisGap: best.gn, post: 3.2, wb: true, onTap }); }
    if (cur.on) out.runs.push(finish({ W, seed: s, dTap: cur.meta.dTap ?? null }));
    cur = null;
  }
} else {
  const seeds = seedList(args.seeds ?? '1-3'); const secs = +(args.secs ?? 30);
  for (const W of WS) for (const s of seeds) {
    const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI }); cur = newCur({ W, seed: s, fight: true }); cur.pairs = [[G.player, G.enemy], [G.enemy, G.player]]; attach(G); cur.on = true;
    for (let i = 0; i < Math.round(secs / DT); i++) G.step();
    out.runs.push(finish({ W, seed: s })); M.freeWorld(G); cur = null;
  }
}
if (args.json) writeFileSync(String(args.json), JSON.stringify(out));
console.log(`${SCENE} ${args.mode ?? ''} 판 ${out.runs.length} · 든 장부 ${out.runs.reduce((a, r) => a + r.leds.filter((x) => x.entered).length, 0)} · 뼈 사건 ${out.runs.reduce((a, r) => a + r.b.ev, 0)} · 유령 ${out.runs.reduce((a, r) => a + r.t3.ghost, 0)}`);
