// r49 T6 박힘 파기 — r46 rd/rmeasure.mjs 의 가까운 장면(같은 시작 거리 셈)을 본떠, 살갗이 뚫린 뒤 스텝마다 칼 · 손 · 찌르기 상태 · 버팀 · 굳은 닿음을 적는다. 읽기만(몸에 힘 · 자리 · 빠르기를 걸지 않음).
//  --force=0.2 : 뚫린 뒤 그 초에 친 쪽의 찌르기 명령을 거둠으로 넘김(탭 시계를 거둠 시작으로 · '맞음' 표시를 세움 · 탭이 이미 끝났으면 손 목표는 이미 자세 — 아무것도 안 함). 명령 층만 · 몸은 안 건드림.
//  node dig.mjs --root=<칸> [--seeds=4001-4040] [--force=0.2] --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const THREE = await imp('node_modules/three/build/three.module.js'); const { Combat } = await imp('src/combat.js');
const CFG = await imp('src/config.js'); const TH = CFG.THRUST;
const M = makeMeasure(H); const DT = H.DT; const W = String(args.w ?? 'rapier'); const FORCE = args.force != null ? +args.force : null;
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z); const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(4));
const HAS_P = !!Combat.prototype.pierceStep; const NS = 100;
function bladeLine(f) { const cfg = f.weaponCfg; const sw = f.sword; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation())); const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength); return { ax, b0, L: cfg.bladeLength, tip: b0.clone().addScaledVector(ax, cfg.bladeLength) }; }
const sdep = (col, pt) => { const pj = col.projectPoint(pt, false); if (!pj) return null; const d = Math.hypot(pj.point.x - pt.x, pj.point.y - pt.y, pj.point.z - pt.z); return pj.isInside ? d : -d; };
function inLen(vcol, bl) { let n = 0; const pt = new THREE.Vector3(); for (let i = 0; i < NS; i++) { pt.copy(bl.b0).addScaledVector(bl.ax, (bl.L * (i + 0.5)) / NS); if (vcol.containsPoint(pt)) n++; } return (n * bl.L) / NS; }
// 칼(콜라이더 a) 쪽이 받은 닿음 충격량의 축 몫 · 크기 (manifold normal = collider1 → collider2 · 세계 · flipped 면 뒤집힘 — 선언 narrow_phase.d.ts) — 마찰 몫은 뺌
function axJ(world, a, b, ax) { let Jax = 0, J = 0; world.contactPair(a, b, (m, flipped) => { if (m.numSolverContacts() === 0) return; const n = v3(m.normal()); const sgn = flipped ? 1 : -1; for (let q = 0, k = m.numContacts(); q < k; q++) { const j = Math.max(0, m.contactImpulse(q)); J += j; Jax += sgn * j * n.dot(ax); } }); return { Jax, J }; }
let run = null, inPS = false, psJ = null;
// 판정 코드(pierceStep)가 칼 몸에 건 충격량 (축 몫) — applyImpulseAtPoint 감싸기 (읽기만 · 원래 부름 그대로)
let wrapped = false;
function wrapRB(rb) { if (wrapped) return; wrapped = true; const proto = Object.getPrototypeOf(rb); const o = proto.applyImpulseAtPoint;
  proto.applyImpulseAtPoint = function (J, P, w) { if (inPS && psJ && run && this.handle === run.swH) { psJ.x += J.x; psJ.y += J.y; psJ.z += J.z; } return o.call(this, J, P, w); }; }
if (HAS_P) { const oPS = Combat.prototype.pierceStep;
  Combat.prototype.pierceStep = function (world, p, dt) { if (!run?.on || p.pr.w.fighter !== run.P) return oPS.call(this, world, p, dt); psJ = { x: 0, y: 0, z: 0 }; inPS = true; try { return oPS.call(this, world, p, dt); } finally { inPS = false; run.psJ.push({ p, J: psJ }); psJ = null; } }; }
// 반사실 (재기용 · 게임 파일은 그대로): --cf=noflesh = 뚫린 뒤 찌르기 명령이 거두는 동안(recover · none) 그 장부의 살 버팀 충격량 쌍(piercePush)을 걸지 않음
const CF = String(args.cf ?? '');
if (CF === 'noflesh' && Combat.prototype.piercePush) { const oPP = Combat.prototype.piercePush;
  Combat.prototype.piercePush = function (p, ...a) { if (run?.on && p.pierced && p.pr.w.fighter === run.P && ['recover', 'none'].includes(tapPhase(run.P.skill))) { run.cfSkip = (run.cfSkip ?? 0) + 1; return; } return oPP.call(this, p, ...a); }; }
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre = null) { const r = oS.call(this, pr, point, passing, pre); if (run?.on && pr.w.fighter === run.P && pr.v.fighter === run.E) run.strikes.push({ k: run.k, pre: !!pre, passing: !!passing, r: !!r, part: pr.v.part }); return r; };
function tapPhase(sk) { const tp = sk.tap; if (!tp) return 'none'; if (tp.abort) return 'abort'; if (tp.down) return 'down'; const K = tp.K, t = tp.t; return t < K.aim ? 'aim' : t < K.aim + K.extend ? 'extend' : t < K.aim + K.extend + K.hold ? 'hold' : 'recover'; }
function attach(G) {
  const C = G.combat; run.G = G; wrapRB(G.player.sword); run.swH = G.player.sword.handle;
  run.P0 = v3(G.player.bodies.pelvis.translation()); run.E0 = v3(G.enemy.bodies.pelvis.translation()); run.dir = run.E0.clone().sub(run.P0).setY(0).normalize();
  const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) { run.psJ = []; oAS(world, eq); if (run.on) per(world, C); run.k++; };
}
function per(world, C) {
  const { P, E } = run; const k = run.k; const sk = P.skill; const tp = sk.tap;
  if (tp && run.tapK0 == null) run.tapK0 = k;
  // 맞음 표시
  const lnd = !!(tp?.it?.landed || tp?.drive?.landed); if (lnd && run.landK == null) run.landK = k;
  // 친 쪽 장부 (과녁 E)
  let led = null; for (const [, p] of C.pierce ?? []) if (p.pr.w.fighter === P && p.pr.v.fighter === E) { if (!led || p.pierced) led = p; }
  for (const x of run.psJ) if (x.p.pierced && run.pierceK == null) { run.pierceK = k; run.pp = x.p; }
  if (!HAS_P && run.pierceK == null && run.strikes.length) run.pierceK = run.strikes[0].k;
  if (!P.sword || !P.armed) { if (run.pierceK != null && run.outK == null) run.outK = k - run.pierceK; return; }
  const bl = bladeLine(P);
  if (run.pierceK == null) return;
  if (!run.ax) { run.ax = bl.ax.clone(); run.hT0 = v3(P.handTarget); run.h0 = v3(P.sword.translation()); run.Ep0 = v3(E.bodies.pelvis.translation()); run.tip0 = bl.tip.clone(); run.seg = E.bodies[run.pp?.pr.v.part ?? 'chest'] ?? E.bodies.chest; run.seg0 = v3(run.seg.translation()); run.Pc0 = v3(P.bodies.chest.translation()); }
  const ax = run.ax; const rel = k - run.pierceK;
  // 몸 안 칼날 (과녁 모든 토막 · 엔진 질의)
  let L = 0, Lmax = 0, Lpart = null; const vcols = [];
  for (const [h, inf] of C.info) if (inf.fighter === E && inf.kind !== 'weapon') { const col = world.getCollider(h); if (!col) continue; vcols.push({ h, col, part: inf.part }); const l = inLen(col, bl); L += l; if (l > Lmax) (Lmax = l), (Lpart = inf.part); }
  // 판정 코드가 칼에 건 충격량 (축 몫 + = 칼끝 쪽으로 미는 · − = 빼내는 쪽으로)
  let Jfl = 0, JflMag = 0; for (const x of run.psJ) { const j = v3(x.J); Jfl += j.dot(ax); JflMag += j.length(); }
  // 굳은 닿음: 칼 ↔ 과녁 다른 토막 (장부가 꺼둔 쌍은 뺌 — 그 쌍의 manifold 는 낡은 값을 낼 수 있음) · 칼 ↔ 서 있는 뼈 모양
  const ledVc = new Set(); for (const [, p] of C.pierce ?? []) if (p.pr.w.fighter === P) ledVc.add(p.pr.vc);
  let Jo = 0, JoAx = 0, Jb = 0, JbAx = 0;
  for (const sc of P.swordColliders) { for (const v of vcols) { if (ledVc.has(v.h)) continue; const r = axJ(world, sc, v.col, ax); Jo += r.J; JoAx += r.Jax; }
    for (const [h, p] of C.pierceEng ?? []) if (p.pr.w.fighter === P) { const c = world.getCollider(h); if (!c) continue; const r = axJ(world, sc, c, ax); if (p.eng?.kind === 'bone') { Jb += r.J; JbAx += r.Jax; } else { Jo += r.J; JoAx += r.Jax; } } }
  const hT = v3(P.handTarget).sub(run.hT0).dot(ax), h = v3(P.sword.translation()).sub(run.h0).dot(ax);
  const dEp = -v3(E.bodies.pelvis.translation()).sub(run.Ep0).dot(run.dir); // + = 과녁 골반이 친 쪽으로
  const dPp = v3(P.bodies.pelvis.translation()).sub(run.P0).dot(run.dir); // 친 쪽 골반이 앞으로 (탭 앞부터)
  const pp = run.pp;
  const dTip = bl.tip.clone().sub(run.tip0).dot(ax), dSeg = v3(run.seg.translation()).sub(run.seg0).dot(ax), dPc = v3(P.bodies.chest.translation()).sub(run.Pc0).dot(ax), cosAx = bl.ax.dot(ax);
  run.tr.push([rel, r4(L), Lpart, r4(hT), r4(h), tapPhase(sk), tp ? r4(tp.t) : null, lnd ? 1 : 0, r4(Jfl), r4(JflMag), r4(Jo), r4(JoAx), r4(Jb), r4(JbAx), r4(dEp), r4(dPp), led ? 1 : 0, pp?.boneOff ? 1 : 0, tp?.it ? (tp.it.landed ? 'L' : 'it') : '-', P.gait?.lungeBrake ? 1 : 0, r4(dTip), r4(dSeg), r4(dPc), r4(cosAx)]);
  if (L > 0.01) run.lastIn = rel; else if (run.outK == null && rel > 0) run.outK = rel;
  // 흉내: 뚫린 뒤 FORCE 초에 찌르기 명령을 거둠으로 (명령 층)
  if (FORCE != null && rel === Math.round(FORCE / DT) && tp && !tp.down) { const K = tp.K; const end = K.aim + K.extend + K.hold; run.forced = { phase: tapPhase(sk), t: r4(tp.t) }; if (tp.t < end) tp.t = end; if (tp.it) tp.it.landed = true; if (tp.drive) tp.drive.landed = true; }
  else if (FORCE != null && rel === Math.round(FORCE / DT) && !tp) run.forced = { phase: 'none' };
}
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } }; const GAP_MIN = 0.05;
function tapDist(G, P, E) { const { tip } = bladeLine(P); let best = Infinity; for (const name in E.bodies) { const col = E.bodies[name].collider(0); if (!col || !G.combat.info.get(col.handle)) continue; const sd = sdep(col, tip); if (sd != null) best = Math.min(best, -sd); } return best; }
const out = { cell: ROOT, force: FORCE, K: { aim: TH.aim, extend: TH.extend, hold: TH.hold, recover: TH.recover }, cols: ['rel', 'L', 'part', 'hTax', 'hax', 'phase', 'tapT', 'landed', 'Jfl', 'JflMag', 'Jother', 'JotherAx', 'Jbone', 'JboneAx', 'dEpelvis', 'dPpelvis', 'ledOpen', 'boneOff', 'it', 'lungeBrake', 'dTip', 'dSeg', 'dPchest', 'cosAx'], runs: [] };
for (const s of seedList(args.seeds ?? '4001-4040')) {
  run = { seed: s, on: false, k: 0, tr: [], strikes: [], psJ: [], pierceK: null, outK: null, landK: null, tapK0: null };
  const onTap = (G, P, E) => { run.P = P; run.E = E; attach(G); run.on = true; run.k = 0; };
  const R = rng(s * 7 + 1); let gn = null; for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
  const STOP = {}; let tries = 0, best = null;
  for (;;) { let d = null; try { M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 0, wb: true, onTap: (G, P, E) => { d = tapDist(G, P, E); M.freeWorld(G); throw STOP; } }); } catch (e) { if (e !== STOP) throw e; }
    if (best == null || d > best.d) best = { d, gn }; if (d > GAP_MIN || ++tries > 9) break; gn += Math.max(0.02, GAP_MIN + 0.01 - d); }
  M.runThrust(s, W, { gap: best.gn, pelvisGap: best.gn, post: 3.2, wb: true, onTap });
  const pp = run.pp;
  out.runs.push({ seed: s, pierceK: run.pierceK, outRel: run.outK, lastIn: run.lastIn ?? null, landK: run.landK, tapK0: run.tapK0, strikes: run.strikes, forced: run.forced ?? null, cfSkip: run.cfSkip ?? 0,
    led: pp ? { part: pp.pr.v.part, zone: pp.zone, kPierce: pp.kPierce, kBreak: pp.kBreak ?? null, end: pp.end ?? null, kEnd: pp.kEnd ?? null, LinMax: r4(pp.LinMax), wound: !!pp.wound } : null, tr: run.tr });
  run = null;
}
writeFileSync(String(args.json), JSON.stringify(out));
console.log(`판 ${out.runs.length} · 뚫림 ${out.runs.filter((r) => r.pierceK != null).length}`);
