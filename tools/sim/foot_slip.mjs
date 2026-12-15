// foot_slip.mjs — 발 미끄럼 재기 (재기만 · 몸에 아무것도 걸지 않음). 사람 몸(P.humanInput)이 스틱을 민 채 걷거나 뛰는 동안,
//  딛은 발(걸음 장치의 stance)이 땅에 닿아 있는 스텝마다 그 발바닥이 수평으로 움직인 거리를 더한다.
//  자리: tools/sim/foot_slip.mjs (12/15 docs/strike/physics2_proto/r84/tools/foot_slip.mjs 에서 옮김 · 재는 셈은 그대로). 도움(src/fighter.js driveAid · config AID)의 '보이는 대가'(발이 미끄러지는 몫)를 재는 자.
//  쓰기 (저장소 뿌리에서): node tools/sim/foot_slip.mjs [--root=<다른 칸 뿌리 — 없으면 이 파일이 든 저장소>] [--scene=walk|run|strafe|back] [--weapon=longsword] [--variants=0-15] [--secs=8] [--stick=0,1] [--reach=0|1] [--rows] [--json=<파일>]
//    walk = 스틱 앞(0,1) · 길 몫 0 (걷기)   run = 스틱 앞 · 길 몫 1 (RUN.hold s 뒤 뛰기 켜짐 — --secs=10 권함)   strafe = 스틱 옆(1,0)   back = 스틱 뒤(0,-1)
//  틀: docs/strike/physics2_proto/r69/walk_act.mjs 와 같음 — 칸의 tools/sim/harness_m.mjs newRound({ walls:false, weapon, seed: 100 + v, AIClass: Dummy }) ·
//   가만히 선 허수아비를 +25 m 로 옮김 · 사람 입력 칸(main.js playerInputFrame 꼴 inputFrame) · 고르기 2.0 + 0.11 v s · 넘어짐 판정(상태 ≠ stand · 골반 < 0.5 m 0.25 s · 가슴 기울기 > 60° 0.25 s) 같음.
//  재는 뜻 (잣대는 몸 값과 따로 못박음 — 발 상자 반 길이 0.12 · 반 높이 0.035 · 닿음 틈 0.012 m = src/legs_vmc.js FOOT_HX · FOOT_HY · config LEGS.contactGap 을 옮겨 적은 수):
//   닿음   = 걸음 장치가 그 발을 딛은 발(gait.legs[k].stance)로 보고, 발바닥 가장 낮은 모서리가 땅 위 0.012 m 안 — 이번 스텝과 앞 스텝 모두.
//   미끄럼 = 발바닥 세 점(뒤꿈치 · 가운데 · 발끝) 가운데 가장 덜 움직인 점의 수평 옮김(m / 스텝). 발끝 · 뒤꿈치를 축으로 구르거나 도는 발은 0 에 가깝게 읽힘(구름 ≠ 미끄럼).
//            center = 발 몸체 가운데의 수평 옮김(구름 · 돎까지 들어간 큰 쪽 값 — 견줌용).  loaded = 그 발이 체중의 20 % 넘게 받치는 스텝만 센 미끄럼(걸음 장치가 읽은 땅 수직 힘 l.N).
//   걸음   = 한 발이 딛은 발이 된 때 ~ 뗀 때(stance 가 꺼짐). 걸음마다 평균은 잰 동안 끝까지 간(뗀) 걸음만 — 잴 때 이미 딛고 있던 첫 걸음 · 끝에 남은 걸음은 합에만.
//  끝에 JSON 한 줄: { scene, weapon, n, falls, vMean, pathMean, d1 · d2(스틱을 민 뒤 1 s · 2 s 동안 골반이 간 길 m — 첫걸음이 얼마나 바로 나가나), steps(끝난 걸음 수 합), slipSumMean(판마다 합의 평균 m), slipPerStep(걸음마다 평균 m), slipPerStepP95, slipPerMetre(미끄럼 ÷ 골반이 간 길),
//    loadedPerStep, centerPerStep, slipSpeedP95(닿은 스텝의 미끄럼 빠르기 95 % m/s), contactShare(딛은 발 스텝 가운데 닿은 몫), run: { … 뛰기 켜진 동안 뗀 걸음만 } }
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, resolve, dirname } from 'node:path';
import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const SCENES = { walk: { stick: [0, 1], reach: 0 }, run: { stick: [0, 1], reach: 1 }, strafe: { stick: [1, 0], reach: 0 }, back: { stick: [0, -1], reach: 0 } };
const scene = String(args.scene ?? 'walk');
if (!SCENES[scene]) { console.error('쓰는 법: node tools/sim/foot_slip.mjs [--root=<칸>] [--scene=walk|run|strafe|back] [--weapon=longsword] [--variants=0-15] [--secs=8] [--stick=0,1] [--reach=0] [--rows] [--json=<파일>]'); process.exit(2); }
const ROOT = args.root ? resolve(String(args.root)) : resolve(dirname(fileURLToPath(import.meta.url)), '../..'); // 없으면 이 저장소
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs');
const { closeInputGate, closeInputApply } = await imp('src/close_hold.js');
const { PlayerParryGuard } = await imp('src/parry_button.js');
const DT = H.DT, { SKILL } = H.CONFIG;
const weapon = String(args.weapon ?? 'longsword'), secs = +(args.secs ?? 8), far = +(args.far ?? 25);
const [sx, sy] = args.stick ? String(args.stick).split(',').map(Number) : SCENES[scene].stick;
const reach = args.reach != null ? +args.reach : SCENES[scene].reach;
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
const HX = 0.12, HY = 0.035, HZ = 0.05, GAP = 0.012, LOAD = 0.2; // 잣대 (못박음 — 머리말)
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }

/** 사람 입력 한 프레임 — walk_act.mjs inputFrame 그대로 (main.js playerInputFrame 의 손 · 탭 · 붙은 거리 문 · 막기 단추 · 걸음 차례) */
function inputFrame(P, guard, I, frameS) {
  const d = I.d, sk = P.skill;
  const exhausted = P.stamina.exhausted, autoPick = !!P.autoPick;
  if (exhausted || autoPick) { d.x = 0; d.y = 0; }
  let taps = exhausted || autoPick ? 0 : I.taps;
  const tapsIn = taps;
  const swipe = Math.hypot(d.x, d.y) / Math.max(frameS, 1e-3) >= SKILL.swingSpeed;
  const gate = closeInputGate(P, null);
  const secBusy = exhausted || !!sk.secretPhase || gate.lock;
  if (P.alive && (gate.lock || !secBusy) && closeInputApply(P, gate, d, taps, swipe, frameS, false)) taps = 0;
  if (secBusy) taps = 0;
  const parryDown = !!I.parry && !autoPick;
  let guardHold = false;
  if (guard) {
    guard.held = !!I.parry && !P.iaiDraw && !autoPick;
    if (guard.broken && (!guard.held || (!sk.swinging && !sk.tap && !swipe && taps === 0))) guard.broken = false;
    if (guard.held && (swipe || taps > 0)) guard.broken = true;
    guardHold = guard.held && !guard.broken && !secBusy;
  }
  sk.uniq?.feed(d.x, d.y, frameS, guardHold || !!guard?.held, guardHold);
  if (P.alive && !P.weapon?.gun && !secBusy && !guardHold) { P.handOffset.x += d.x; P.handOffset.y += d.y; }
  P.handHeld = !!I.touch;
  P.inputActive = !secBusy && Math.abs(d.x) + Math.abs(d.y) > 1e-5;
  P.handGrip = I.touch ? true : P.inputActive;
  if (taps > 0 && P.alive) sk.thrust();
  const feet = P.alive && !exhausted && !autoPick && sk.secretPhase !== 'stiff';
  const emv = P.emoMods?.move ?? 1;
  P.move.set(feet ? I.mx * emv : 0, feet ? I.my * emv : 0);
  P.stickX = feet ? I.mx : 0;
  P.stickY = feet ? I.my : 0;
  P.runReach = feet ? I.reach : 0;
  if (tapsIn > 0 || swipe || parryDown) P.runBreak = true;
}

// 발바닥 세 점(뒤꿈치 · 가운데 · 발끝)의 세계 자리와 가장 낮은 모서리 높이
const qrot = (q, x, y, z) => { // v' = q v q*
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + (q.y * tz - q.z * ty), y + q.w * ty + (q.z * tx - q.x * tz), z + q.w * tz + (q.x * ty - q.y * tx)];
};
function sole(rb) {
  const p = rb.translation(), q = rb.rotation();
  const pts = [-HX, 0, HX].map((a) => { const r = qrot(q, a, -HY, 0); return [p.x + r[0], p.y + r[1], p.z + r[2]]; });
  const fx = qrot(q, 1, 0, 0), fz = qrot(q, 0, 0, 1);
  const low = pts[1][1] - HX * Math.abs(fx[1]) - HZ * Math.abs(fz[1]);
  return { pts, low, c: [p.x, p.z] };
}
const pctl = (a, p) => { if (!a.length) return null; const s = Float64Array.from(a).sort(); return s[Math.floor(p * (s.length - 1))]; };
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(4));
const r2 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(2));

const rows = [], allSteps = [], allRun = [], allSpeed = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
  const P = G.player, E = G.enemy, g = P.gait;
  for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + far, y: t.y, z: t.z }, true); }
  P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = SKILL.corr;
  const guard = new PlayerParryGuard(P, E);
  P.stamina.controller = guard; G.before = () => guard.step(DT);
  const zero = () => ({ mx: 0, my: 0, reach: 0, taps: 0, parry: false, touch: false, d: { x: 0, y: 0 } });
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  for (let i = 0; i < settle; i++) { inputFrame(P, guard, zero(), DT); G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const Mg = (P.totalMass || 75) * 9.81, n = Math.round(secs / DT);
  const leg = { F: { prev: null, bout: null }, B: { prev: null, bout: null } };
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, path = 0, pp0 = P.bodies.pelvis.translation(), px = pp0.x, pz = pp0.z, vs = 0, vn = 0;
  let slip = 0, center = 0, loaded = 0, stanceSteps = 0, contactSteps = 0, runSteps = 0, d1 = null, d2 = null;
  const done = [], doneRun = [];
  const close = (k, ended) => { const b = leg[k].bout; leg[k].bout = null; if (!b) return; if (ended && !b.partial) { done.push(b); if (b.run) doneRun.push(b); } };
  for (let i = 0; i < n && !fell; i++) {
    const I = zero(); I.mx = sx; I.my = sy; I.reach = reach;
    inputFrame(P, guard, I, DT);
    G.step();
    const pp = P.bodies.pelvis.translation();
    path += Math.hypot(pp.x - px, pp.z - pz); px = pp.x; pz = pp.z;
    if (i + 1 === Math.round(1 / DT)) d1 = path; if (i + 1 === Math.round(2 / DT)) d2 = path;
    const cv = P.comVel ?? P.bodies.pelvis.linvel(); vs += Math.hypot(cv.x, cv.z); vn++;
    const running = !!P.run?.on; if (running) runSteps++;
    for (const k of ['F', 'B']) {
      const l = g.legs[k], L = leg[k];
      if (!l.stance) { close(k, true); L.prev = null; continue; }
      stanceSteps++;
      if (!L.bout) L.bout = { slip: 0, center: 0, loaded: 0, steps: 0, partial: i === 0, run: false };
      L.bout.run = L.bout.run || running;
      const s = sole(P.bodies[l.foot]);
      const on = s.low < GAP;
      if (on && L.prev) {
        contactSteps++;
        let d = Infinity;
        for (let j = 0; j < 3; j++) d = Math.min(d, Math.hypot(s.pts[j][0] - L.prev.pts[j][0], s.pts[j][2] - L.prev.pts[j][2]));
        const dc = Math.hypot(s.c[0] - L.prev.c[0], s.c[1] - L.prev.c[1]);
        slip += d; center += dc; L.bout.slip += d; L.bout.center += dc; L.bout.steps++;
        if ((l.N || 0) > LOAD * Mg) { loaded += d; L.bout.loaded += d; }
        allSpeed.push(d / DT);
      }
      L.prev = on ? s : null;
    }
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) { fell = true; tFall = +(i * DT).toFixed(2); }
  }
  const row = { v, fell, tFall, vMean: r2(vs / (vn || 1)), path: r2(path), d1: r4(d1), d2: r4(d2), steps: done.length, slipSum: r4(slip), centerSum: r4(center), loadedSum: r4(loaded),
    slipPerStep: done.length ? r4(done.reduce((a, b) => a + b.slip, 0) / done.length) : null, contactShare: r2(contactSteps / Math.max(1, stanceSteps)), runS: r2(runSteps * DT), runStepsDone: doneRun.length };
  rows.push(row);
  for (const b of done) allSteps.push(b);
  for (const b of doneRun) allRun.push(b);
  if (args.rows) console.log(JSON.stringify(row));
  try { G.world.free(); } catch { /* */ }
}
const mean = (a, f) => (a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : null);
const ok = rows.filter((r) => !r.fell);
const sumOf = (q) => rows.reduce((a, r) => a + (r[q] ?? 0), 0);
const pack = (S) => ({ steps: S.length, slipPerStep: r4(mean(S, (b) => b.slip)), slipPerStepP95: r4(pctl(S.map((b) => b.slip), 0.95)), loadedPerStep: r4(mean(S, (b) => b.loaded)), centerPerStep: r4(mean(S, (b) => b.center)), contactSPerStep: r4(mean(S, (b) => b.steps * DT)) });
const out = { scene, weapon, stick: [sx, sy], reach, secs, n: rows.length, falls: rows.length - ok.length, fallsAt: rows.filter((r) => r.fell).map((r) => `${r.v}@${r.tFall}`).join(' '),
  vMean: r2(mean(ok, (r) => r.vMean)), pathMean: r2(mean(rows, (r) => r.path)), d1: r4(mean(rows.filter((r) => r.d1 != null), (r) => r.d1)), d2: r4(mean(rows.filter((r) => r.d2 != null), (r) => r.d2)), slipSumMean: r4(mean(rows, (r) => r.slipSum)), ...pack(allSteps),
  slipPerMetre: r4(sumOf('slipSum') / Math.max(1e-9, sumOf('path'))), slipSpeedP95: r4(pctl(allSpeed, 0.95)), contactShare: r2(mean(rows, (r) => r.contactShare)),
  ...(allRun.length ? { run: { runS: r2(mean(rows, (r) => r.runS)), ...pack(allRun) } } : {}),
  ruler: `닿음 = stance 이고 발바닥 가장 낮은 모서리 < ${GAP} m (앞 스텝도) · 미끄럼 = 발바닥 세 점 가운데 가장 덜 움직인 점의 수평 옮김 · loaded = 땅 수직 힘 > 체중 ${LOAD}` };
console.log(JSON.stringify(out));
if (args.json) writeFileSync(String(args.json), JSON.stringify({ ...out, rows }, null, 1));
