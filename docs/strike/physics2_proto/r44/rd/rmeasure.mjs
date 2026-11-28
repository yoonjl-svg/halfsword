// r44 읽는 쪽 재기 (반박 검토) — 짓는 쪽 장부의 수를 쓰지 않고, 엔진 질의(containsPoint · projectPoint · intersectsShape · contactPair)와
//  applyImpulseAtPoint 부름 감싸기(앞뒤 그 점 빠르기)로 잰다. 읽기만: 몸에 힘 · 자리 · 빠르기를 걸지 않음.
//  장부는 '있나 없나'(Map 열쇠)와 T12 의 비교 값(p.Lin)만 본다.
//  node rmeasure.mjs --root=<칸> --scene=near|lunge|fight [--w=rapier,longsword] [--seeds=..] [--mode=armwait|armfirst] [--add=0.45] [--secs=30] --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const REPO = '/home/user/halfsword';
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const { Combat } = await imp('src/combat.js');
const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE ?? null;
const { runLunge } = await import(pathToFileURL(join(REPO, 'docs/strike/physics2_proto/r33/lunge_lib.mjs')).href);
const M = makeMeasure(H); const DT = H.DT;
const SCENE = String(args.scene ?? 'near'); const WS = String(args.w ?? 'rapier,longsword').split(',');
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const r5 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(5));
const NS = 100;

let cur = null;
const HAS_P = !!Combat.prototype.pierceStep;
// ── 부름 감싸기: 충격량 ──
let phase = null; // null | 'after' | 'pierce'
let impLog = []; // 이번 pierceStep 부름 안의 충격량 { h, J, P, dE }
let afterLog = []; // afterStep 안 · pierceStep 밖 충격량 { h }
let wrapped = false;
function wrapRB(rb) {
  if (wrapped) return; wrapped = true;
  const proto = Object.getPrototypeOf(rb); const o = proto.applyImpulseAtPoint;
  proto.applyImpulseAtPoint = function (J, P, w) {
    if (!phase) return o.call(this, J, P, w);
    const vb = this.velocityAtPoint(P); const r = o.call(this, J, P, w); const va = this.velocityAtPoint(P);
    const dE = 0.5 * (J.x * (vb.x + va.x) + J.y * (vb.y + va.y) + J.z * (vb.z + va.z)); // 강체 하나에 J 를 점 P 에: ΔKE = J·(v앞 + v뒤)/2 (정확)
    const rec = { h: this.handle, J: { x: J.x, y: J.y, z: J.z }, P: { x: P.x, y: P.y, z: P.z }, dE };
    if (phase === 'pierce') impLog.push(rec); else afterLog.push(rec);
    return r;
  };
  const oi = proto.applyImpulse; proto.applyImpulse = function (J, w) { if (phase) afterLog.push({ h: this.handle, J: { x: J.x, y: J.y, z: J.z }, P: null, dE: null }); return oi.call(this, J, w); };
}
// ── 엔진 질의 ──
function bladeLine(f) { const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); return { ax, b0, L: cfg.bladeLength, tip: b0.clone().addScaledVector(ax, cfg.bladeLength) }; }
function inside(vcol, bl) { // 칼날 중심선 100 점: 안 길이 · 가장 깊은 점 깊이 · 안 구간 가운데 · 칼끝 안 / 깊이
  const c = v3(vcol.translation()); const seg = bl.tip.clone().sub(bl.b0); const t = Math.max(0, Math.min(1, c.clone().sub(bl.b0).dot(seg) / seg.lengthSq())); if (bl.b0.clone().addScaledVector(seg, t).distanceTo(c) > 0.6) return null;
  let n = 0, s0 = null, s1 = null, dmax = 0; const pt = new THREE.Vector3();
  for (let i = 0; i < NS; i++) { const s = (bl.L * (i + 0.5)) / NS; pt.copy(bl.b0).addScaledVector(bl.ax, s); if (vcol.containsPoint(pt)) { n++; if (s0 == null) s0 = s; s1 = s; if ((i & 3) === 0 || i === NS - 1) { const pj = vcol.projectPoint(pt, false); if (pj) dmax = Math.max(dmax, Math.hypot(pj.point.x - pt.x, pj.point.y - pt.y, pj.point.z - pt.z)); } } }
  const tipIn = vcol.containsPoint(bl.tip); let tipD = 0; if (tipIn) { const pj = vcol.projectPoint(bl.tip, false); if (pj) tipD = bl.tip.distanceTo(v3(pj.point)); }
  return { len: (n * bl.L) / NS, dmax, mid: s0 == null ? null : bl.b0.clone().addScaledVector(bl.ax, 0.5 * (s0 + s1)), tipIn, tipD };
}
function overlapShape(f, C, vcol) { for (const bc of f.swordColliders) { if (C.info.get(bc.handle)?.part !== 'blade') continue; if (vcol.shape.intersectsShape(vcol.translation(), vcol.rotation(), bc.shape, bc.translation(), bc.rotation())) return true; } return false; }
function rigid(world, f, C, vcol) { let J = 0, sc = 0; for (const bc of f.swordColliders) { if (C.info.get(bc.handle)?.part !== 'blade') continue; world.contactPair(bc, vcol, (m) => { sc += m.numSolverContacts(); for (let q = 0, n = m.numContacts(); q < n; q++) J += Math.max(0, m.contactImpulse(q)); }); } return { J, sc }; }
function bodyCols(C, world, vic) { const out = []; for (const [h, inf] of C.info) if (inf.fighter === vic && inf.kind !== 'weapon') { const col = world.getCollider(h); if (col) out.push({ h, col, part: inf.part, rb: col.parent() }); } return out; }

const newCur = (meta) => ({ meta, on: false, pairs: [], k: 0, G: null,
  t1: { calls: 0, maxJ: 0, maxT: 0, foreign: 0, odd: 0 },
  led: new Map(), // p 객체 → 기록
  t3: { stepsIn: 0, pierce: 0, pierceZeroJ: 0, rigid: 0, cut: 0, secret: 0, ghost: 0, ghostList: [] },
  t4: { steps: 0, bad: 0 }, t5: { outRuns2: 0, outRuns3: 0, closeOverlap: [], nextOverlap: [] },
  entries: [], gateWhy: {}, stuck: new Map(), stuckEp: [], drops: 0, armed: new Map(), wounds: [], mutual: 0, prevTip: new Map(), deaths: [] });
const watched = (att, vic) => cur && cur.on && cur.pairs.some(([a, v]) => a === att && v === vic);

if (HAS_P) {
  const oPS = Combat.prototype.pierceStep, oPE = Combat.prototype.pierceEnd, oPG = Combat.prototype.pierceGate;
  Combat.prototype.pierceGate = function (pr, S, P) { const r = oPG.call(this, pr, S, P); if (cur?.on && !S && watched(pr.w.fighter, pr.v.fighter)) cur.gateWhy[r.why] = (cur.gateWhy[r.why] ?? 0) + 1; return r; };
  Combat.prototype.pierceStep = function (world, p, dt) {
    const att = p.pr.w.fighter, vic = p.pr.v.fighter;
    if (!watched(att, vic)) return oPS.call(this, world, p, dt);
    const vcol = world.getCollider(p.pr.vc); const sw = p.pr.w.body, vb = p.pr.v.body;
    let R = cur.led.get(p);
    const bl = sw ? bladeLine(att) : null; const g = vcol && bl ? inside(vcol, bl) : null;
    if (!R) { R = { att: att.index, part: p.pr.v.part, W: cur.meta.W, seed: cur.meta.seed, kFirst: cur.k, firstTipD: g?.tipD ?? 0, firstLen: g?.len ?? 0, E: 0, Epos: 0, maxImpE: 0, Jother: 0, myLenMax: 0, ledLenMax: 0, diffs: [], outStreak: 0, outMax: 0, steps: 0, pierced: false, kPierce: null, entered: false, vicDown: 0, vicDead: 0, end: null }; cur.led.set(p, R); }
    // T4 앞: 옆 빠르기 (충격량 전)
    let lat = 0; if (g && g.len >= 0.005 && g.mid) { const va = sw.velocityAtPoint(g.mid), vv = vb.velocityAtPoint(g.mid); const rel = new THREE.Vector3(va.x - vv.x, va.y - vv.y, va.z - vv.z); rel.addScaledVector(bl.ax, -rel.dot(bl.ax)); lat = rel.length(); }
    impLog = []; phase = 'pierce';
    try { oPS.call(this, world, p, dt); } finally { phase = 'after'; }
    R.steps++;
    if (vic.state !== 'stand') R.vicDown++; if (vic.state === 'dead' || !vic.alive) R.vicDead++;
    // T1 · T2
    if (impLog.length) {
      cur.t1.calls++; const sJ = new THREE.Vector3(), sT = new THREE.Vector3();
      for (const a of impLog) { if (a.h !== sw.handle && a.h !== vb.handle) cur.t1.foreign++; sJ.x += a.J.x; sJ.y += a.J.y; sJ.z += a.J.z; sT.add(new THREE.Vector3(a.P.x, a.P.y, a.P.z).cross(new THREE.Vector3(a.J.x, a.J.y, a.J.z))); R.E += a.dE; }
      if (impLog.length % 2) cur.t1.odd++;
      cur.t1.maxJ = Math.max(cur.t1.maxJ, sJ.length()); cur.t1.maxT = Math.max(cur.t1.maxT, sT.length());
      // 짝 하나(칼 · 토막)마다 한 일
      for (let i = 0; i + 1 < impLog.length; i += 2) { const e = impLog[i].dE + impLog[i + 1].dE; R.maxImpE = Math.max(R.maxImpE, e); }
    }
    R.Epos = Math.max(R.Epos, R.E);
    // T4 뒤: 옆 충격량
    if (g && g.len >= 0.005 && lat > 0.05) { cur.t4.steps++; let latJ = 0; for (const a of impLog) { const J = new THREE.Vector3(a.J.x, a.J.y, a.J.z); latJ = Math.max(latJ, J.addScaledVector(bl.ax, -J.dot(bl.ax)).length()); } if (latJ < 1e-12) { cur.t4.bad++; } }
    if (p.entered) R.entered = true;
    if (p.pierced && !R.pierced) { R.pierced = true; R.kPierce = cur.k; }
    const open = this.pierce.has(p.pk);
    if (g) { R.myLenMax = Math.max(R.myLenMax, g.len); }
    if (p.entered && open && p.Lin != null && g) { R.ledLenMax = Math.max(R.ledLenMax, p.Lin); R.diffs.push(Math.abs(p.Lin - g.len)); }
    // T5: 열린 채 겹침 없음
    if (open && vcol) { const ov = overlapShape(att, this, vcol); if (!ov) { R.outStreak++; R.outMax = Math.max(R.outMax, R.outStreak); } else R.outStreak = 0; }
    // 꿰뚫은 칼 ↔ 상대의 다른 토막 엔진 닿음 (앞 흠 3)
    if (p.pierced) for (const b of bodyCols(this, world, vic)) { if (b.h === p.pr.vc) continue; R.Jother += rigid(world, att, this, b.col).J; }
  };
  Combat.prototype.pierceEnd = function (p, why) {
    oPE.call(this, p, why);
    const R = cur?.led.get(p); if (!R) return;
    R.end = why; R.kEnd = cur.k;
    const world = cur.G.world; const vcol = world.getCollider(p.pr.vc); const att = p.pr.w.fighter;
    if (vcol && att.sword) { const ov = overlapShape(att, this, vcol); const g = inside(vcol, bladeLine(att)); R.closeOv = ov; R.closeLen = g?.len ?? 0; R.closeD = g?.dmax ?? 0; cur.pend = cur.pend || []; cur.pend.push({ R, p, vcol, att, k: cur.k }); }
  };
}
// strike 감싸기 (상처 줄)
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre = null) {
  const r = oS.call(this, pr, point, passing, pre);
  if (r && watched(pr.w.fighter, pr.v.fighter)) cur.wounds.push({ k: cur.k, att: pr.w.fighter.index, part: pr.v.part, pre: !!pre, type: r?.type ?? null, sev: r?.severity ?? 0, wound: !!r && (r.type === 'stab' || r.type === 'cut') && r.severity > 0, inPierce: phase === 'pierce' });
  return r;
};

function attach(G) {
  cur.G = G; const C = G.combat; wrapRB(G.player.sword);
  const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) {
    afterLog = []; phase = 'after';
    try { oAS(world, eq); } finally { phase = null; }
    if (cur?.on) perStep(world, C);
    if (cur) cur.k++;
  };
}
function perStep(world, C) {
  const k = cur.k;
  // 닫힌 장부의 다음 스텝 겹침
  if (cur.pend?.length) { const keep = []; for (const x of cur.pend) { if (x.k >= k) { keep.push(x); continue; } if (x.att.sword) { const ov = overlapShape(x.att, C, x.vcol); const g = inside(x.vcol, bladeLine(x.att)); x.R.nextOv = ov; x.R.nextLen = g?.len ?? 0; x.R.nextD = g?.dmax ?? 0; x.R.reopen = !!C.pierce?.has(x.p.pk); x.R.nextRigid = +rigid(world, x.att, C, x.vcol).J.toFixed(3); } } cur.pend = keep; }
  let entN = 0;
  for (const [att, vic] of cur.pairs) {
    // 떨굼
    const was = cur.armed.get(att) ?? att.armed; if (was && !att.armed) cur.drops++; cur.armed.set(att, att.armed);
    if (!att.sword || !att.armed) { cur.stuck.set(att, 0); continue; }
    const bl = bladeLine(att); let anyIn = false; let entered = false;
    const secret = att.instantGhost > 0 || att.holdGhost > 0;
    for (const b of bodyCols(C, world, vic)) {
      const g = inside(b.col, bl); if (!g) { cur.prevTip.set(`${att.index}:${b.h}`, false); continue; }
      if (g.len > 0.01) anyIn = true;
      const pk = `${att.index}:${b.h}`; const led = C.pierce?.has(pk);
      if (led) entered = true;
      // T3: 칼날 중심선이 그 토막 안 5 mm 넘음
      if (g.dmax > 0.005) {
        cur.t3.stepsIn++;
        const rg = rigid(world, att, C, b.col);
        let cut = false; for (const [ck, c] of C.cutting) if (c.vc === b.h && c.pr?.w?.fighter === att) cut = true;
        const swH = att.sword.handle; const cutImp = afterLog.some((a) => a.h === swH) && afterLog.some((a) => a.h === b.rb.handle);
        if (led) cur.t3.pierce++;
        else if (rg.J > 1e-9) cur.t3.rigid++;
        else if (cut || cutImp) cur.t3.cut++;
        else if (secret) cur.t3.secret++;
        else { cur.t3.ghost++; if (cur.t3.ghostList.length < 30) cur.t3.ghostList.push({ seed: cur.meta.seed, W: cur.meta.W, k, part: b.part, d: r5(g.dmax), len: r5(g.len), state: vic.state, sc: rg.sc, thr: att.skill?.thrustPush ? 1 : 0 }); }
      }
      // 칼끝 새로 듦 (앞 스텝 밖 → 지금 안 5 mm 넘게)
      const prev = cur.prevTip.get(pk) ?? false; const now = g.tipIn && g.tipD > 0.005;
      if (now && !prev) {
        const va = att.sword.velocityAtPoint(bl.tip), vv = b.rb.velocityAtPoint(bl.tip); const sAx = (va.x - vv.x) * bl.ax.x + (va.y - vv.y) * bl.ax.y + (va.z - vv.z) * bl.ax.z;
        const rg = rigid(world, att, C, b.col);
        cur.entries.push({ seed: cur.meta.seed, W: cur.meta.W, k, part: b.part, tipD: r5(g.tipD), sAx: r5(sAx), led: !!led, rigid: rg.J > 1e-9, rigidJ: r5(rg.J), cut: [...C.cutting.values()].some((c) => c.vc === b.h && c.pr?.w?.fighter === att) });
      }
      cur.prevTip.set(pk, g.tipIn && g.tipD > 0.005);
    }
    if (entered) entN++;
    // T6: 1 cm 넘게 든 채 이어진 시간
    const run = anyIn ? (cur.stuck.get(att) ?? 0) + 1 : 0;
    if (!anyIn && (cur.stuck.get(att) ?? 0) > 0) cur.stuckEp.push({ att: att.index, steps: cur.stuck.get(att) });
    cur.stuck.set(att, run);
  }
  if (entN >= 2) cur.mutual++;
  if (cur.meta.fight) for (const f of [cur.G.player, cur.G.enemy]) if (!f.alive && !cur.deaths.some((d) => d.f === f.index)) cur.deaths.push({ f: f.index, t: r5(k * DT) });
}
function finish(o) {
  for (const [att, n] of cur.stuck) if (n > 0) cur.stuckEp.push({ att: att.index, steps: n });
  const leds = [...cur.led.values()].map((R) => ({ ...R, diffs: undefined, dMed: R.diffs.length ? R.diffs.sort((a, b) => a - b)[R.diffs.length >> 1] : null, dMaxDiff: Math.abs(R.ledLenMax - R.myLenMax) }));
  return { ...o, t1: cur.t1, t3: cur.t3, t4: cur.t4, leds, entries: cur.entries, gateWhy: cur.gateWhy, stuck06: cur.stuckEp.filter((e) => e.steps * DT > 0.6).length, stuckMax: Math.max(0, ...cur.stuckEp.map((e) => e.steps)) * DT, drops: cur.drops, wounds: cur.wounds, mutual: cur.mutual, deaths: cur.deaths };
}
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const out = { scene: SCENE, root: ROOT.replace(/.*\/r4\d\//, 'S/'), hasPierce: HAS_P, runs: [] };
if (SCENE === 'near' || SCENE === 'lunge') {
  const seeds = seedList(args.seeds ?? (SCENE === 'near' ? '4001-4040' : '7001-7010')); const mode = String(args.mode ?? 'armwait'); const add = +(args.add ?? 0.45);
  for (const W of WS) for (const s of seeds) {
    cur = newCur({ W, seed: s });
    const onTap = (G, P, E) => { cur.pairs = [[P, E]]; attach(G); cur.on = true; cur.k = 0; };
    if (SCENE === 'lunge') runLunge(M, H, s, W, { gap: BODY.reach[W] + BODY.front + add, walk: 0.6, post: 2.0, wb: true, onTap, tap: (P) => { const ok = P.skill.thrust(); if (ok && mode === 'armfirst' && P.skill.tap) P.skill.tap.lungeOff = true; return ok; } });
    else { const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; } M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap }); }
    if (cur.on) out.runs.push(finish({ W, seed: s }));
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
const nl = out.runs.reduce((a, r) => a + r.leds.filter((x) => x.entered).length, 0);
console.log(`${SCENE} ${args.mode ?? ''} ${args.add ?? ''} 판 ${out.runs.length} · 든 장부 ${nl} · 상처 ${out.runs.reduce((a, r) => a + r.wounds.filter((w) => w.wound).length, 0)} · 유령 ${out.runs.reduce((a, r) => a + r.t3.ghost, 0)}`);
