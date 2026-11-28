// r46 칼끝이 살갗을 뚫는 셈 · 뼈를 엔진이 품 (확인표 26 · 둘째 묶음 앞 · r44 pmeasure 를 본뜸) — 재는 대본. 읽기만: 게임 함수를 감싸 값을 적을 뿐 · 몸에 힘 · 자리 · 빠르기를 걸지 않음.
//  node pmeasure.mjs --root=<칸> --scene=near|lunge|fight [--w=rapier,longsword] [--seeds=…] [--mode=armwait|armfirst] [--add=0.45] [--walk=0.6] [--secs=30] [--lvl=low|mid|high] --json=<파일>
//   장면: near = wb_gate 가까운 사람 길 탭 (rng(s*7+1) 차례 그대로 · r41 과 같음) · lunge = docs/strike/physics2_proto/r33/lunge_lib.mjs runLunge (간격 = 팔 닿음 + 몸 앞 + add · 걸음 walk) ·
//         fight = AI 대 AI (walls · secs 초 · 두 몸 모두 공격자)
//   lunge 의 mode: armwait = 오늘 코드 그대로(겨눈 채 런지 발을 기다림) · armfirst = 탭 바로 뒤 tap.lungeOff = true (재는 쪽만 — r33 build1 의 '팔 먼저'와 같은 뜻 · 바탕과 새 칸에 똑같이)
//   --bone=low|mid|high: 칸의 PIERCE.bone 가슴 · 머리 F 를 재는 수준으로 (69 · 137 · 261 / 435 · 550 · 1368 N — 재는 쪽만)
//   near 의 시작 거리 (r46 고침 · 도구 값 [확인 전]): 겨눈 칼끝이 탭 때 과녁 겉에서 0.05 m 넘게 떨어지도록 — 같은 씨앗을 탭 앞까지 미리 돌려 거리를 재고 모자란 만큼(+1 cm) 골반 간격을 늘림 (바탕 · 새 같은 도구)
//   --lvl: 칸의 PIERCE.post(뚫린 뒤 살 · 빼기 · 옆 버팀)를 재는 수준으로 바꿔 돌림 (게임 코드의 값은 하나 — 재는 쪽만 바꿈). PIERCE 가 없는 칸(바탕)은 상처 · 박힘 줄만.
//  적는 것 (판마다):
//   rows    = combat.strike 한 번 (지켜보는 공격자 → 상대) · cat · type · sev · pierce(장부가 넘긴 결과인가)
//   ledgers = 칼끝 장부 하나 (열림 · 들어옴 · 뚫림 · 부위 · zone · 들어올 때 축 빠르기 · 몸 안 길이 최고(장부) · 같은 때 도구가 따로 잰 길이 · 등으로 나감 · 뼈 · 깊어짐 · 끝 · 머문 시간 · 장부가 센 일 · 도구가 잰 일)
//   chk     = T1 (부름마다 충격량 합 · 원점 둘레 토크 합 · 엉뚱한 몸) · T3 (칼날 중심선이 토막 안 5 mm 넘는데 장부 · 굳은 닿음 · 옛 가르는 장부 · 비기 유령 어느 것도 없는 스텝) ·
//             T4 (몸 안 칼날 옆 빠르기 > 0.05 m/s 인데 옆 충격량 0 인 스텝) · T5 (열린 장부인데 칼날이 그 토막과 안 겹친 채 2 스텝 넘음 · 닫힌 다음 스텝에 겹침)
//   stuck   = T6: 공격자 칼날 중심선이 상대 몸(토막 하나라도) 안에 1 cm 넘게 든 채 이어진 가장 긴 시간 (획마다 · 싸움은 0.6 s 넘은 묶음 수) · 칼 떨굼(armed 참 → 거짓)
//   deaths  = 싸움: 죽은 때
import { pathToFileURL, fileURLToPath } from 'node:url'; import { join, resolve, dirname } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const REPO = resolve(String(args.repo ?? '/home/user/halfsword'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const CM = await imp('src/combat.js'); const { Combat } = CM;
const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE ?? null;
const { runLunge } = await import(pathToFileURL(join(REPO, 'docs/strike/physics2_proto/r33/lunge_lib.mjs')).href);
const M = makeMeasure(H); const DT = H.DT;
const SCENE = String(args.scene ?? 'near'); const WS = String(args.w ?? 'rapier,longsword').split(',');
const LV = { low: { cut: 5, fric: 25, out: 25, side: 100 }, mid: { cut: 10, fric: 50, out: 50, side: 300 }, high: { cut: 20, fric: 100, out: 100, side: 1000 } };
if (PIERCE && args.lvl) Object.assign(PIERCE.post, LV[String(args.lvl)]);
const BL = { low: { chest: 69, head: 435 }, mid: { chest: 137, head: 550 }, high: { chest: 261, head: 1368 } };
if (PIERCE && args.bone) for (const z of ['chest', 'head']) PIERCE.bone[z].F = BL[String(args.bone)][z];
if (PIERCE && args.boneF) for (const z of ['chest', 'head']) PIERCE.bone[z].F = +args.boneF; // 진단만: 뼈 값을 한 수로 (깨지지 않는 뼈로 팔이 미는 힘을 보려고)
const HAS_ENG = !!Combat.prototype.pierceEngSet;
const KE = (rb) => { const v = rb.linvel(), w = rb.angvel(), m = rb.mass(); const I = rb.principalInertia(), f = rb.principalInertiaLocalFrame(); const q = q3(rb.rotation()).multiply(q3(f)); const wl = v3(w).applyQuaternion(q.clone().invert()); return 0.5 * m * (v.x * v.x + v.y * v.y + v.z * v.z) + 0.5 * (I.x * wl.x * wl.x + I.y * wl.y * wl.y + I.z * wl.z * wl.z); };
const mot = (rb) => ({ lv: v3(rb.linvel()), av: v3(rb.angvel()), com: v3(rb.worldCom()) });
const pv = (m, P) => m.lv.clone().add(m.av.clone().cross(P.clone().sub(m.com)));
const tipOf = (f) => { const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); return { ax, tip: v3(sw.translation()).addScaledVector(ax, cfg.hiltLength + cfg.bladeLength) }; };
const sdepth = (vcol, pt) => { const pj = vcol.projectPoint(pt, false); if (!pj) return null; const d = Math.hypot(pj.point.x - pt.x, pj.point.y - pt.y, pj.point.z - pt.z); return pj.isInside ? d : -d; };
const r6 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(6));
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);

let cur = null;
const newCur = (meta) => ({ meta, on: false, pairs: [], rows: [], ledgers: [], k: 0, G: null,
  chk: { t1MaxJ: 0, t1MaxT: 0, t1Calls: 0, t1Foreign: 0, t3: { pierce: 0, rigid: 0, cut: 0, secret: 0, ghost: 0 }, t3List: [], t3Run: { one: 0, two: 0, long: 0 }, t3LongList: [], t4Bad: 0, t4Steps: 0, t5Out: 0, t5Closed: 0, t5Line: 0, t5Close: {}, t5ClosedJmax: 0, t5ClosedList: [],
    b: { mis: 0, misList: [], steps: 0, engSet: 0, engDrop: 0, keJump: 0, Wbone: [], WbonePos: 0, dKEbreak: [], dKEset: [], dKEdrop: [], dKEall: [] } },
  ghostRun: new Map(),
  rigid: new Map(), stuck: new Map(), drops: 0, deaths: [], gate: {}, gateSeen: null });
const watched = (att, vic) => cur && cur.on && cur.pairs.some(([a, v]) => a === att && v === vic);
const blades = (C, f) => f.swordColliders.filter((c) => C.info.get(c.handle)?.part === 'blade');
// 칼날 중심선이 토막 콜라이더 안에 든 길이 (엔진 containsPoint · 100 점) — 장부의 광선 셈과 다른 길로 잼
function inLenSample(vcol, f) {
  const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); const L = cfg.bladeLength;
  const N = 100; let n = 0, s0 = null, s1 = null; for (let i = 0; i < N; i++) { const t = (L * (i + 0.5)) / N; const pt = b0.clone().addScaledVector(ax, t); if (vcol.containsPoint(pt)) { n++; if (s0 == null) s0 = t; s1 = t; } }
  return { len: (n * L) / N, mid: s0 == null ? null : b0.clone().addScaledVector(ax, 0.5 * (s0 + s1)), ax };
}
function overlapAny(C, f, vcol) { for (const bc of blades(C, f)) { if (vcol.intersectsShape(bc.shape, bc.translation(), bc.rotation())) return true; } return false; }

// ── 상처 줄 ──
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre) {
  if (!watched(pr.w.fighter, pr.v.fighter)) return oS.call(this, pr, point, passing, pre);
  const cool = pr.v.fighter.hitCooldowns.has(`${pr.w.fighter.index}:${pr.v.part}`);
  const r = oS.call(this, pr, point, passing, pre);
  cur.rows.push({ k: cur.k, att: pr.w.fighter.index, part: pr.v.part, cool, pierce: !!pre, type: r?.type ?? null, zone: r?.zone ?? null, sev: r6(r?.severity ?? 0), E: r6(r?.energy ?? null), cat: cool || !r ? 'none' : (r.type === 'stab' || r.type === 'cut') && r.severity > 0 ? 'wound' : 'bruise' });
  return r;
};
// ── 굳은 닿음 (걸이가 1 을 돌려준 칼날 쌍) ──
const oF = Combat.prototype.filterContactPair;
Combat.prototype.filterContactPair = function (c1, c2) {
  const ret = oF.call(this, c1, c2);
  if (cur?.on && ret === 1) { const pr = this.pairOf(c1, c2); if (pr && pr.w.part === 'blade') cur.rigid.set(`${pr.w.fighter.index}:${pr.vc}`, cur.k); }
  return ret;
};
// ── 칼끝 문의 답 (지켜보는 공격자의 칼날 쌍 · 'far' 밖 갈래만 셈 — 칼끝이 겉 가까이 와서 왜 문 밖이었나) ──
if (Combat.prototype.pierceGate) {
  const oG = Combat.prototype.pierceGate;
  Combat.prototype.pierceGate = function (pr, S, P) {
    const g = oG.call(this, pr, S, P);
    if (cur?.on && watched(pr.w.fighter, pr.v.fighter) && g.why !== 'far' && g.why !== 'nostate') {
      const key = `${cur.k}:${pr.vc}`; if (cur.gateSeen !== key) { cur.gateSeen = key; const w = g.why === 'dir' ? (!(g.s > 0.5) ? 'dir_slow' : 'dir_angle') : g.why; if (g.s != null) (cur.gateS ||= []).push(+g.s.toFixed(3)); cur.gate[w] = (cur.gate[w] || 0) + 1; }
    }
    return g;
  };
}
// ── 칼끝 장부 ──
const HAS = !!Combat.prototype.pierceStep;
if (HAS) {
  const oPS = Combat.prototype.pierceStep; const oPE = Combat.prototype.pierceEnd;
  Combat.prototype.pierceStep = function (world, p, dt) {
    const att = p.pr.w.fighter, vic = p.pr.v.fighter;
    if (!watched(att, vic)) return oPS.call(this, world, p, dt);
    if (!p.__r) { p.__r = { att: att.index, part: p.pr.v.part, kOpen: cur.k, entered: false, pierced: false, vIn: null, LinMax: 0, toolMax: 0, dLinMaxStep: 0, through: false, deep: false, boneHit: 0, boneBroke: 0, end: null, Wtool: 0, W: 0, out: 0, outRun: 0, steps: 0 }; cur.ledgers.push(p.__r); }
    const R = p.__r; const sw = p.pr.w.body, vb = p.pr.v.body; const vcol = world.getCollider(p.pr.vc);
    // 도구가 따로: 몸 안 칼날 길이 · 가운데 · 옆 빠르기 (힘 걸기 전)
    const smp = vcol ? inLenSample(vcol, att) : { len: 0, mid: null };
    let vlat = 0; if (smp.mid) { const va = sw.velocityAtPoint(smp.mid), vv = vb.velocityAtPoint(smp.mid); const rel = new THREE.Vector3(va.x - vv.x, va.y - vv.y, va.z - vv.z); rel.addScaledVector(smp.ax, -rel.dot(smp.ax)); vlat = rel.length(); }
    const ov = vcol ? overlapAny(this, att, vcol) : false;
    let sTip = null; if (!p.entered) { const cfg = att.weaponCfg; const tip = v3(sw.translation()).addScaledVector(smp.ax ?? new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())), cfg.hiltLength + cfg.bladeLength); const ax = smp.ax ?? new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const va = sw.velocityAtPoint(tip), vv = vb.velocityAtPoint(tip); sTip = (va.x - vv.x) * ax.x + (va.y - vv.y) * ax.y + (va.z - vv.z) * ax.z; }
    const applied = []; const bodiesOK = new Set([sw.handle, vb.handle]);
    const wrap = (rb) => { const o = rb.applyImpulseAtPoint; rb.applyImpulseAtPoint = function (J, P, w) { const b = this.velocityAtPoint(P); const res = o.call(this, J, P, w); const a = this.velocityAtPoint(P); applied.push({ rb: this.handle, J: { x: J.x, y: J.y, z: J.z }, P: { x: P.x, y: P.y, z: P.z }, W: 0.5 * (J.x * (a.x + b.x) + J.y * (a.y + b.y) + J.z * (a.z + b.z)) }); return res; }; return () => { rb.applyImpulseAtPoint = o; }; };
    const u1 = wrap(sw), u2 = wrap(vb); const was = p.entered; if (was && R.steps === 0 && !R.entered) { R.preTap = true; R.entered = true; R.k0 = cur.k; R.zone = p.zone; }
    try { oPS.call(this, world, p, dt); } finally { u1(); u2(); }
    // r46: 겉에서 잰 깊이 (칼끝 → 그 토막 겉 가장 짧은 거리 · 엔진 projectPoint) · 뼈 겉을 지난 깊이 (뼈 모양이 서 있는 동안 · 뼈 겉 = 겉에서 inset)
    if (vcol && (p.entered || p.eng)) { const sd = sdepth(vcol, tipOf(att).tip); if (sd != null) { if (p.entered && sd > (R.sdep ?? 0)) R.sdep = sd; if (p.eng?.kind === 'bone') { const pass = sd - p.eng.inset; if (R.bonePass == null || pass > R.bonePass) R.bonePass = pass; R.boneShape = 1; } } }
    if (p.eng?.kind === 'side') R.sideHold = (R.sideHold || 0) + 1;
    R.zone0 = p.zone0 ?? null; R.boneSkip = p.boneSkip ?? 0;
    if (applied.length) { // T1
      const sJ = { x: 0, y: 0, z: 0 }, sT = { x: 0, y: 0, z: 0 };
      for (const a of applied) { if (!bodiesOK.has(a.rb)) cur.chk.t1Foreign++; sJ.x += a.J.x; sJ.y += a.J.y; sJ.z += a.J.z; sT.x += a.P.y * a.J.z - a.P.z * a.J.y; sT.y += a.P.z * a.J.x - a.P.x * a.J.z; sT.z += a.P.x * a.J.y - a.P.y * a.J.x; R.Wtool += a.W; }
      cur.chk.t1MaxJ = Math.max(cur.chk.t1MaxJ, Math.hypot(sJ.x, sJ.y, sJ.z)); cur.chk.t1MaxT = Math.max(cur.chk.t1MaxT, Math.hypot(sT.x, sT.y, sT.z)); cur.chk.t1Calls++;
    }
    if (p.entered && !was) { R.entered = true; R.k0 = cur.k; R.zone = p.zone; R.FP = r6(p.FP); R.vIn = r6(sTip); }
    if (p.entered) {
      R.steps++;
      if (p.Lin > R.LinMax) { R.LinMax = p.Lin; }
      if (smp.len > R.toolMax) R.toolMax = smp.len;
      R.dLinMaxStep = Math.max(R.dLinMaxStep, Math.abs(p.Lin - smp.len));
      // T4: 몸 안 칼날(도구) 5 mm 넘고 옆 빠르기 > 0.05 m/s 인데 칼에 건 옆 충격량 0
      if (smp.len > 0.005 && vlat > 0.05 && p.end == null) {
        cur.chk.t4Steps++;
        let lat = 0; for (const a of applied) if (a.rb === sw.handle) { const J = v3(a.J); J.addScaledVector(smp.ax, -J.dot(smp.ax)); lat += J.length(); }
        if (!(lat > 0)) cur.chk.t4Bad++;
      }
      // T5 (열린 채 칼날 밖)
      if (p.end == null) { if (!ov) { R.outRun++; if (R.outRun === 3) cur.chk.t5Out++; } else R.outRun = 0; }
      if (p.pierced && !R.pierced) { R.pierced = true; R.kPierce = cur.k - R.k0; R.LinAtPierce = r6(p.Lin); }
    }
    if (p.wound && !R.wound) R.wound = { type: p.wound.type, zone: p.wound.zone, sev: r6(p.wound.severity) };
    R.through = !!p.through; R.deep = !!p.deep; R.boneHit = p.boneHit; R.boneBroke = p.boneBroke; R.boneSteps = p.boneSteps || 0; R.boneCapped = p.boneCapped || 0; R.bandAt = p.band ? 1 : 0; R.W = r6(p.W);
    if (p.band && p.Lin >= R.LinMax - 1e-9) R.bandAtMax = 1; else if (p.Lin >= R.LinMax - 1e-9) R.bandAtMax = 0;
  };
  Combat.prototype.pierceEnd = function (p, why) {
    oPE.call(this, p, why);
    const R = p.__r; if (!R || !cur) return;
    R.boneHit = p.boneHit; R.boneBroke = p.boneBroke; R.boneSkip = p.boneSkip ?? 0; R.through = !!p.through; R.deep = !!p.deep;
    R.end = why; R.dur = r6(R.entered ? (cur.k - R.k0 + 1) * DT : 0); R.Wtool = r6(R.Wtool); R.LinMax = r6(R.LinMax); R.toolMax = r6(R.toolMax); R.dLinMaxStep = r6(R.dLinMaxStep);
    cur.closed.push({ R, vc: p.pr.vc, att: p.pr.w.fighter, k: cur.k, why, entered: !!R.entered }); // r46: 닫힘 모두 (clear · side · miss · gone …)
    const c5 = cur.chk.t5Close; c5[why] = (c5[why] || 0) + 1;
  };
}
// ── r46 뼈 모양 (엔진) ──
if (HAS_ENG) {
  const oES = Combat.prototype.pierceEngSet, oED = Combat.prototype.pierceEngDrop, oEA = Combat.prototype.pierceEngAfter;
  const keOf = (p) => KE(p.pr.w.body) + KE(p.pr.v.body);
  Combat.prototype.pierceEngSet = function (world, p, vcol, kind) {
    if (!p.__r || !cur?.on) return oES.call(this, world, p, vcol, kind);
    const k0 = keOf(p), had = p.eng?.h; const r = oES.call(this, world, p, vcol, kind); const k1 = keOf(p);
    cur.chk.b.keJump = Math.max(cur.chk.b.keJump, Math.abs(k1 - k0));
    if (p.eng && p.eng.h !== had) { cur.chk.b.engSet++; cur.keWatch.push({ p, what: 'set', R: p.__r }); if (p.eng.kind === 'bone') { p.__r.boneInset = p.eng.inset; p.__r.boneSetK = cur.k; } }
    return r;
  };
  Combat.prototype.pierceEngDrop = function (p, world) {
    if (!p.__r || !cur?.on || !p.eng) return oED.call(this, p, world);
    const k0 = keOf(p); const brk = p.kBreak === this.stepNo && p.eng.kind === 'bone'; oED.call(this, p, world); const k1 = keOf(p);
    cur.chk.b.keJump = Math.max(cur.chk.b.keJump, Math.abs(k1 - k0)); cur.chk.b.engDrop++; cur.keWatch.push({ p, what: brk ? 'break' : 'drop', R: p.__r });
  };
  Combat.prototype.pierceEngAfter = function () {
    const snap = []; if (cur?.on) for (const p of this.pierce.values()) if (p.eng?.kind === 'bone' && p.__r) snap.push([p, p.engF, PIERCE.bone[p.zone ?? p.zone0]?.F]);
    oEA.call(this);
    for (const [p, F, Bf] of snap) {
      const R = p.__r; const broke = p.kBreak === this.stepNo; cur.chk.b.steps++;
      if (F > 0) { if (R.bFirst == null) (R.bFirst = r6(F)), (R.bFirstK = cur.k); R.bMax = r6(Math.max(R.bMax ?? 0, F)); }
      if (R.bFirstK != null && (R.bSeq ||= []).length < 40) R.bSeq.push(+F.toFixed(1));
      const nI = this._pw?.integrationParameters?.numSolverIterations ?? 4, Fc = F * nI / (nI + 1); // r46 고침: 게임이 n/(n+1) 로 고쳐 견줌 — 줄도 고친 힘으로 (F 는 날 값 그대로 적음)
      if ((Fc > Bf) !== broke) { cur.chk.b.mis++; if (cur.chk.b.misList.length < 10) cur.chk.b.misList.push({ k: cur.k, F: r6(F), Fc: r6(Fc), Bf, broke }); }
      if (broke) { R.bBreakF = r6(F); R.kBreak = cur.k; }
      R.boneHit = p.boneHit; R.boneBroke = p.boneBroke; R.boneF = Bf;
    }
  };
}

function endRun(pk, run) { const r = cur.chk.t3Run; if (run === 1) r.one++; else if (run === 2) r.two++; else { r.long++; if (cur.chk.t3LongList.length < 10) cur.chk.t3LongList.push({ k: cur.k, pk, run }); } }
function attach(G, pairs) {
  cur.G = G; cur.closed = []; cur.keWatch = []; const C = G.combat; const oAS = C.afterStep.bind(C);
  // r46: 엔진 한 스텝 앞뒤 — 뼈 · 받침 모양이 선 장부의 칼 + 토막 운동 에너지 · 뼈 닿음이 한 일 (엔진 충격량 × 그 점 상대 빠르기 앞뒤 평균)
  const wst = G.world.step.bind(G.world);
  G.world.step = function (eq, hooks) {
    if (!cur?.on || !C.pierce) return wst(eq, hooks);
    const pre = []; for (const p of C.pierce.values()) if (p.__r && p.entered) { pre.push({ p, kind: p.eng?.kind ?? null, col: p.eng?.col ?? null, m0: [mot(p.pr.w.body), mot(p.pr.v.body)], ke0: KE(p.pr.w.body) + KE(p.pr.v.body) }); }
    const kw = cur.keWatch.map((x) => ({ ...x, ke0: KE(x.p.pr.w.body) + KE(x.p.pr.v.body) })); cur.keWatch = [];
    const res = wst(eq, hooks);
    for (const x of pre) { cur.chk.b.dKEall.push(r6(KE(x.p.pr.w.body) + KE(x.p.pr.v.body) - x.ke0)); if (!x.col || !x.col.isValid?.()) continue; const m1 = [mot(x.p.pr.w.body), mot(x.p.pr.v.body)];
      // 닿음 점마다: 엔진 법선 충격량 × 그 점의 칼 − 토막 상대 빠르기 (스텝 앞뒤 평균) — + = 뼈 · 받침 닿음이 칼 + 토막에 에너지를 넣음
      let W = 0; for (const bc of blades(C, x.p.pr.w.fighter)) G.world.contactPair(bc, x.col, (man, flipped) => { const n = v3(man.normal()); const c1 = flipped ? x.col : bc; const t1 = v3(c1.translation()), r1 = q3(c1.rotation());
        const tA = new THREE.Vector3(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize(), tB = n.clone().cross(tA);
        for (let i = 0; i < man.numContacts(); i++) { const lp = man.localContactPoint1(i); if (!lp) continue; const P = v3(lp).applyQuaternion(r1).add(t1);
          const rel = (m) => { const a = pv(m[0], P), b = pv(m[1], P); return a.sub(b); }; const vr = rel(x.m0).add(rel(m1)).multiplyScalar(0.5); // 칼 − 토막
          const Jv = n.clone().multiplyScalar(man.contactImpulse(i)); // n: collider1 → collider2 · collider2 가 +n·J 를 받음
          W += (flipped ? 1 : -1) * Jv.dot(vr); } });
      if (W !== 0) { cur.chk.b.Wbone.push(r6(W)); if (W > 0.05) { cur.chk.b.WbonePos++; (cur.chk.b.Wpos ||= []).push({ k: cur.k, kind: x.kind, W: r6(W), part: x.p.pr.v.part, pierced: !!x.p.pierced }); } } }
    for (const x of kw) { const d = KE(x.p.pr.w.body) + KE(x.p.pr.v.body) - x.ke0; const L = x.what === 'set' ? cur.chk.b.dKEset : x.what === 'break' ? cur.chk.b.dKEbreak : cur.chk.b.dKEdrop; L.push(r6(d)); }
    return res;
  };
  for (const [a] of pairs) cur.stuck.set(a.index, { run: 0, max: 0, n06: 0, armed: a.armed });
  C.afterStep = function (world, eq) {
    oAS(world, eq);
    if (cur?.on) {
      // T5 닫힌 다음 스텝에 겹침
      const keep = []; for (const x of cur.closed) {
        const vcol = world.getCollider(x.vc); if (!vcol) continue;
        const ln = x.att.armed ? inLenSample(vcol, x.att).len : 0; if (ln > 0.005 && !x.lineBad) { x.lineBad = 1; cur.chk.t5Line++; x.R.closedLine = r6(ln); } // ② 닫힌 스텝 · 다음 스텝에 중심선이 5 mm 넘게 안
        if (x.k >= cur.k) { keep.push(x); continue; }
        if (overlapAny(C, x.att, vcol)) { cur.chk.t5Closed++; x.R.closedOverlap = 1; let J = 0; for (const bc of blades(C, x.att)) world.contactPair(bc, vcol, (man) => { for (let i = 0; i < man.numContacts(); i++) J += man.contactImpulse(i); }); cur.chk.t5ClosedJmax = Math.max(cur.chk.t5ClosedJmax, J); if (cur.chk.t5ClosedList.length < 12) cur.chk.t5ClosedList.push({ k: cur.k, why: x.why, part: x.R.part, J: r6(J) }); }
      } cur.closed = keep;
      for (const [a, v] of cur.pairs) {
        const st = cur.stuck.get(a.index);
        if (st.armed && !a.armed) cur.drops++; st.armed = a.armed;
        if (!a.armed) { st.run = 0; continue; }
        let any = false; const ghostNow = new Set();
        for (const name in v.bodies) {
          const rb = v.bodies[name]; const vcol = rb.collider(0); if (!vcol || !C.info.get(vcol.handle)) continue;
          if (!overlapAny(C, a, vcol)) continue;
          const smp = inLenSample(vcol, a); if (smp.len > 0.01) any = true; if (smp.len <= 0.005) continue;
          // T3 갈래
          const pk = `${a.index}:${vcol.handle}`; const t = cur.chk.t3;
          if (C.pierce?.has(pk) || cur.ledgers.some((R) => R.att === a.index && R.part === name && R.end == null)) t.pierce++;
          else if (cur.rigid.get(pk) === cur.k) t.rigid++;
          else if (blades(C, a).some((bc) => C.cutting.has(`${bc.handle}:${vcol.handle}`))) t.cut++;
          else if (a.instantGhost > 0 || a.holdGhost > 0) t.secret++;
          else { t.ghost++; ghostNow.add(pk); if (cur.chk.t3List.length < 20) cur.chk.t3List.push({ k: cur.k, att: a.index, part: name, len: r6(smp.len) }); }
        }
        // r46 T3 다듬은 줄: 같은 칼 · 같은 토막의 유령 스텝이 이어진 길이 (한 스텝 · 두 스텝 · 두 스텝 넘음)
        for (const [pk, run] of cur.ghostRun) if (pk.startsWith(`${a.index}:`) && !ghostNow.has(pk)) { endRun(pk, run); cur.ghostRun.delete(pk); }
        for (const pk of ghostNow) if (pk.startsWith(`${a.index}:`)) cur.ghostRun.set(pk, (cur.ghostRun.get(pk) || 0) + 1);
        // T6 갈라 읽기 (r46): 0.6 s 넘은 묶음마다 — 시작 뒤 과녁 가슴이 친 쪽으로 온 거리 dT · 친 쪽 골반이 과녁 쪽으로 간 거리 dA (수평 · 시작 때 두 골반을 잇는 줄로) · 끝난 까닭(빠짐 / 장면 끝)
        if (any) { st.run++; st.max = Math.max(st.max, st.run);
          if (st.run === 1) { const ap = v3(a.bodies.pelvis.translation()), vp0 = v3(v.bodies.pelvis.translation()); const u = vp0.clone().sub(ap).setY(0).normalize(); st.ev = { k0: cur.k, u, c0: v3(v.bodies.chest.translation()), a0: ap, dT: 0, dA: 0 }; }
          else if (st.ev) { const c = v3(v.bodies.chest.translation()), ap = v3(a.bodies.pelvis.translation()); st.ev.dT = Math.max(st.ev.dT, -c.sub(st.ev.c0).dot(st.ev.u)); st.ev.dA = Math.max(st.ev.dA, ap.sub(st.ev.a0).dot(st.ev.u)); }
          if (st.run === Math.round(0.6 / DT) + 1) { st.n06++; (st.evs ||= []).push(st.ev); st.ev.open = true; } }
        else { if (st.ev?.open) { st.ev.open = false; st.ev.len = r6(st.run * DT); st.ev.end = 'out'; } st.run = 0; st.ev = null; }
      }
      for (const f of [cur.G.player, cur.G.enemy]) if (f.state === 'dead' && !cur.deaths.some((d) => d.who === f.index)) cur.deaths.push({ who: f.index, k: cur.k, t: r6(cur.k * DT) });
    }
    if (cur) cur.k++;
  };
}

const out = { scene: SCENE, root: ROOT, bone: args.bone ?? null, pierce: PIERCE ? JSON.parse(JSON.stringify(PIERCE)) : null, lvl: args.lvl ?? null, runs: [] };
const pushRun = (o) => { for (const [pk, run] of cur.ghostRun) endRun(pk, run); cur.ghostRun.clear(); const st = {};
  for (const [k, v] of cur.stuck) { if (v.ev?.open) { v.ev.len = r6(v.run * DT); v.ev.end = 'scene'; } st[k] = { maxS: r6(v.max * DT), n06: v.n06, evs: (v.evs || []).map((e) => ({ k0: e.k0, len: e.len ?? null, end: e.end ?? null, dT: r6(e.dT), dA: r6(e.dA) })) }; } out.runs.push({ ...o, chk: cur.chk, gate: cur.gate, gateS: cur.gateS ?? [], stuck: st, drops: cur.drops, deaths: cur.deaths, rows: cur.rows, ledgers: cur.ledgers }); };
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const GAP_MIN = 0.05; // m — 겨눈 칼끝 ↔ 과녁 겉 (r38 §10-4 · 도구 값 [확인 전])
function tapDist(G, P, E) { const { tip } = tipOf(P); let best = Infinity; for (const name in E.bodies) { const col = E.bodies[name].collider(0); if (!col || !G.combat.info.get(col.handle)) continue; const sd = sdepth(col, tip); if (sd != null) best = Math.min(best, -sd); } return best; }
if (SCENE === 'lunge' || SCENE === 'near') {
  const seeds = seedList(args.seeds ?? (SCENE === 'lunge' ? '7001-7020,8001-8020' : '4001-4040')); const add = +(args.add ?? 0.45); const WALK = +(args.walk ?? 0.6); const mode = String(args.mode ?? 'armwait');
  for (const W of WS) for (const s of seeds) {
    cur = newCur({ W, seed: s, mode: SCENE === 'lunge' ? mode : null, add: SCENE === 'lunge' ? add : null });
    const onTap = (G, P, E) => { cur.pairs = [[P, E]]; attach(G, cur.pairs); cur.on = true; cur.k = 0; };
    let r;
    if (SCENE === 'lunge') r = runLunge(M, H, s, W, { gap: BODY.reach[W] + BODY.front + add, walk: WALK, post: 2.0, wb: true, onTap, tap: (P) => { const ok = P.skill.thrust(); if (ok && mode === 'armfirst' && P.skill.tap) P.skill.tap.lungeOff = true; return ok; } });
    else { const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
      // r46 (c): 겨눈 칼끝이 탭 때 과녁 겉에서 GAP_MIN 넘게 떨어지게 — 같은 씨앗을 탭 앞까지 미리 돌려 거리를 잼 (탭 앞은 결정적) · 모자라면 골반 간격을 모자란 만큼 + 1 cm (적어도 2 cm) 늘려 다시 (열 번까지 — 겨눔 자세가 간격에 따라 바뀌어 곧게 안 늚)
      const STOP = {}; let tries = 0, best = null; cur.meta.gap0 = r6(gn);
      for (;;) { let d = null; try { M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 0, wb: true, onTap: (G, P, E) => { d = tapDist(G, P, E); M.freeWorld(G); throw STOP; } }); } catch (e) { if (e !== STOP) throw e; }
        if (args.dbgGap) console.log('gap', s, W, tries, gn.toFixed(3), d); if (best == null || d > best.d) best = { d, gn }; if (d > GAP_MIN || ++tries > 9) break; gn += Math.max(0.02, GAP_MIN + 0.01 - d); }
      gn = best.gn; cur.meta.dTap = r6(best.d); cur.meta.gap = r6(gn); cur.meta.gapTries = tries; // 열 번 안에 못 맞추면 가장 먼 간격 (판에 dTap 으로 남김)
      const rr = M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap }); r = rr[0] ?? null; }
    if (cur.on) pushRun({ W, seed: s, mode: cur.meta.mode, hit: !!r?.hit, gap0: cur.meta.gap0 ?? null, gap: cur.meta.gap ?? null, dTap: cur.meta.dTap ?? null });
    cur = null;
  }
} else if (SCENE === 'fight') {
  const seeds = seedList(args.seeds ?? '1-6'); const secs = +(args.secs ?? 30);
  for (const W of WS) for (const s of seeds) {
    const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI }); cur = newCur({ W, seed: s }); cur.pairs = [[G.player, G.enemy], [G.enemy, G.player]]; attach(G, cur.pairs); cur.on = true;
    for (let i = 0; i < Math.round(secs / DT); i++) G.step();
    pushRun({ W, seed: s, len: r6(G.t), over: G.player.state === 'dead' || G.enemy.state === 'dead' }); M.freeWorld(G); cur = null;
  }
}
writeFileSync(String(args.json), JSON.stringify(out));
const L = out.runs.flatMap((r) => r.ledgers.filter((x) => x.entered)); const nw = out.runs.reduce((a, r) => a + r.rows.filter((x) => x.cat === 'wound').length, 0);
console.log(`${SCENE} ${args.mode ?? ''} ${WS.join(',')} lvl ${args.lvl ?? '-'} · 판 ${out.runs.length} · 든 장부 ${L.length} · 뚫림 ${L.filter((x) => x.pierced).length} · 상처 줄 ${nw}`);
