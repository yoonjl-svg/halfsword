// kick_probe.mjs — 박찬 걸음 탐침 (재기만 · r84/tools/dash_probe.mjs 에 '가까운 상대' 칸을 더함 — 12/15 덩이 3 · 검토 일꾼이 짚은 '닿은 채 밀기').
//  더한 것: --foe=<m> 허수아비를 +25 m 대신 앞 <m> 에 세움(가만히 선 몸) · 줄마다 kImp(박찬 걸음 밀기 힘 × 시간 N·s) · kImpNear(가슴 사이 1.0 m 안에서의 몫) · foeD(상대 골반이 누른 쪽으로 밀린 거리 m) · foeFall · gapMin(가슴 사이 가장 작은 값)
// (원래 머리말) dash_probe.mjs — 박찬 걸음 탐침 (재기만 · r84 dash 줄). 사람 입력 몸(P.humanInput · docs/strike/physics2_proto/r69/walk_act.mjs 의 입력 칸 그대로 — 스틱만)으로
//  서 있다가(또는 걷다가) 스틱을 한 쪽으로 hold s 밀고, 누른 때부터 간 거리 · 빠르기 · 넘어짐 · 딛은 발 미끄럼 · 정직 심판(tools/sim/honesty.mjs attach · hook)의 선언된 밖 도움 네 갈래를 적는다.
//  node dash_probe.mjs --root=<칸> --weapon=longsword|rapier|zweihander --act=dig|back|side|walkside [--variants=0-15] [--hold=1.2] [--watch=2.0] [--rows] [--noledger]
//   dig = 서서 앞(0,1) · back = 서서 뒤(0,−1) · side = 서서 옆(±1,0 — 흔듦 짝홀로 번갈아) · walkside = 앞으로 1.6 s 걷다가 옆(±1,0)
//  끝에 JSON 한 줄. 거리 = 누른 때 골반 자리에서 누른 쪽(그때의 앞 · 오른쪽 틀)으로 간 m (d03 · d055 · d06 · d08 · d12 = 0.3 · 0.55 · 0.6 · 0.8 · 1.2 s 뒤) · vTop = 누른 쪽 무게중심 빠르기의 0.1 s 평균 최고 ·
//   t1m = 그 쪽으로 1 m 간 때(s · 못 가면 null) · fired = 박찬 걸음(gait.fastK > 1)이 선 판 · fall = 누른 뒤 watch s 안에 넘어진 판 ·
//   slip = 누른 뒤 hold s 동안 딛은 발(gait.legs.*.stance)의 발 강체가 수평으로 움직인 길이의 합(m · 두 발 합 · 딛은 지 3 스텝 지난 뒤부터) · slipMax = 한 스텝 가장 큰 미끄럼 빠르기(m/s)
//   aid = 누른 때 ~ watch s 의 정직 심판 선언된 밖 도움(yaw · 기울기 · 드는 힘 · 수평 힘 — 평균 · 스텝 최고) 판 평균 / 판 최고
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs');
const HON = args.noledger ? null : await imp('tools/sim/honesty.mjs');
const DT = H.DT;
// --aid=dashMax:0.5,dashK:600,dashV:1,dashTilt:0 — 칸의 config AID 값을 이 돌림에만 덮어 씀(본뜬 칸 전용 · 없는 열쇠면 멈춤)
const AIDSET = {};
if (args.aid) for (const kv of String(args.aid).split(',')) { const [k, x] = kv.split(/[:=]/); if (!(k in H.CONFIG.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } H.CONFIG.AID[k] = +x; AIDSET[k] = +x; }
const weapon = String(args.weapon ?? 'longsword'), act = String(args.act ?? 'dig'), hold = +(args.hold ?? 1.2), watch = +(args.watch ?? 2.0);
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const r3 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(3));
const bodiesOf = (f) => { const seen = new Set(), out = []; for (const [n, b] of [...Object.entries(f.bodies), ['sword', f.sword]]) if (b && !seen.has(b.handle)) { seen.add(b.handle); out.push([n, b]); } return out; };
function stick(P, mx, my) { // main.js playerInputFrame 의 걸음 칸 (walk_act.mjs inputFrame 의 끝 여섯 줄 — 손 · 탭 · 막기 없음)
  const feet = P.alive && !P.stamina.exhausted && !P.autoPick && P.skill.secretPhase !== 'stiff', emv = P.emoMods?.move ?? 1;
  P.move.set(feet ? mx * emv : 0, feet ? my * emv : 0); P.stickX = feet ? mx : 0; P.stickY = feet ? my : 0; P.runReach = 0;
  P.handHeld = false; P.inputActive = false; P.handGrip = false;
}
const rows = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
  const P = G.player, E = G.enemy, g = P.gait;
  { const sh = args.foe != null ? +args.foe - 3 : 25; for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + sh, y: t.y, z: t.z }, true); } }
  P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = H.CONFIG.SKILL.corr;
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  for (let i = 0; i < settle; i++) { stick(P, 0, 0); G.step(); }
  if (act === 'walkside') for (let i = 0; i < Math.round(1.6 / DT); i++) { stick(P, 0, 1); G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const side = v % 2 ? -1 : 1;
  const [mx, my] = act === 'dig' ? [0, 1] : act === 'back' ? [0, -1] : [side, 0];
  const fw = P.forward(), p0 = P.bodies.pelvis.translation(), o = { x: p0.x, z: p0.z };
  const dir = act === 'dig' ? { x: fw.x, z: fw.z } : act === 'back' ? { x: -fw.x, z: -fw.z } : { x: -fw.z * side, z: fw.x * side }; // 오른쪽 = (−fw.z, fw.x) (walk_act vlat 과 같은 틀)
  let L = null; const e0 = E.bodies.pelvis.translation(), eo = { x: e0.x, z: e0.z }; let kImp = 0, kImpNear = 0, gapMin = 99, foeFall = 0;
  if (HON) { L = HON.attach(G.world, bodiesOf(P), { fighter: P }); HON.hook(G, [L]); }
  const digs0 = g.digs, marks = { d03: 0.3, d055: 0.55, d06: 0.6, d08: 0.8, d12: 1.2 }, R = { v, side, fired: 0, fall: 0, tFall: null, t1m: null, vTop: -9, slip: 0, slipMax: 0, stamUse: 0, aidFs: 0, aidFpk: 0, aidN: 0, vEnd: null, tiltMax: 0 };
  const buf = [], WIN = Math.round(0.1 / DT), st = { F: { n: 0, x: 0, z: 0 }, B: { n: 0, x: 0, z: 0 } };
  let lowFor = 0, tiltFor = 0; const stam0 = P.stamina?.value ?? 0;
  const n = Math.round(watch / DT);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    if (t < hold) stick(P, mx, my); else stick(P, 0, 0);
    G.step();
    const pp = P.bodies.pelvis.translation(), cv = P.comVel ?? P.bodies.pelvis.linvel();
    const d = (pp.x - o.x) * dir.x + (pp.z - o.z) * dir.z, vd = cv.x * dir.x + cv.z * dir.z, t1 = t + DT;
    for (const [k, tm] of Object.entries(marks)) if (R[k] == null && t1 >= tm - 1e-9) R[k] = r3(d);
    if (R.t1m == null && d >= 1) R.t1m = r3(t1);
    buf.push(vd); if (buf.length > WIN) buf.shift();
    if (buf.length === WIN && t1 <= hold) R.vTop = Math.max(R.vTop, buf.reduce((a, x) => a + x, 0) / WIN);
    if (g.fastK > 1) R.fired = 1;
    if (P.aidDashF > 0) { R.aidFs += P.aidDashF * DT; R.aidFpk = Math.max(R.aidFpk, P.aidDashF); R.aidN++; } // 본뜬 칸이 적어 둔 수평 힘(N) — 심판 값과 견줄 검산
    R.tiltMax = Math.max(R.tiltMax, P.tiltDeg());
    { const kr = P.aidRec?.kickPush, kf = kr ? Math.hypot(kr.fx || 0, kr.fz || 0) : 0, ce = E.bodies.chest.translation(), cp = P.bodies.chest.translation(), gp = Math.hypot(ce.x - cp.x, ce.z - cp.z); gapMin = Math.min(gapMin, gp); kImp += kf * DT; if (gp <= 1.0) kImpNear += kf * DT; if (E.state !== 'stand') foeFall = 1; }
    if (R.vEnd == null && t1 >= hold + 0.5 - 1e-9) R.vEnd = r3(vd); // 놓은 뒤 0.5 s 의 그 쪽 빠르기 (못 멈추고 흐르는 몫)
    for (const k of ['F', 'B']) { // 딛은 발 미끄럼 (누른 동안만)
      const l = g.legs[k], b = P.bodies[l.foot], s = st[k];
      if (l.stance && b) {
        const q = b.translation();
        if (s.n >= 3 && t1 <= hold) { const dd = Math.hypot(q.x - s.x, q.z - s.z); R.slip += dd; R.slipMax = Math.max(R.slipMax, dd / DT); }
        s.n++; s.x = q.x; s.z = q.z;
      } else s.n = 0;
    }
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (!R.fall && (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25)) { R.fall = 1; R.tFall = r3(t1); }
  }
  R.dEnd = r3((P.bodies.pelvis.translation().x - o.x) * dir.x + (P.bodies.pelvis.translation().z - o.z) * dir.z); R.aidFavg = r3(R.aidFs / watch); R.aidT = r3(R.aidN * DT); R.aidFpk = r3(R.aidFpk); R.tiltMax = r3(R.tiltMax); delete R.aidFs; delete R.aidN;
  { const e1 = E.bodies.pelvis.translation(); R.foeD = r3((e1.x - eo.x) * dir.x + (e1.z - eo.z) * dir.z); R.kImp = r3(kImp); R.kImpNear = r3(kImpNear); R.gapMin = r3(gapMin); R.foeFall = foeFall; }
  R.digs = g.digs - digs0; R.stamUse = r3(stam0 - (P.stamina?.value ?? 0)); R.slip = r3(R.slip); R.slipMax = r3(R.slipMax); R.vTop = r3(R.vTop);
  if (L) { const a = L.summary().aid; R.aid = a ? { yaw: r3(a.yaw.avg), yawPk: r3(a.yaw.peak), tilt: r3(a.tilt.avg), tiltPk: r3(a.tilt.peak), liftN: r3(a.lift.avgN), liftPkN: r3(a.lift.peakN), pushN: r3(a.push.avgN), pushPkN: r3(a.push.peakN), stepShare: r3(a.stepShare) } : null; }
  rows.push(R);
  if (args.rows) console.log(JSON.stringify(R));
  try { G.world.free(); } catch { /* */ }
}
const mean = (k, rs = rows) => { const xs = rs.map((r) => r[k]).filter((x) => x != null); return xs.length ? r3(xs.reduce((a, x) => a + x, 0) / xs.length) : null; };
const fired = rows.filter((r) => (act === 'dig' ? r.digs > 0 : r.fired)), aidK = ['yaw', 'yawPk', 'tilt', 'tiltPk', 'liftN', 'liftPkN', 'pushN', 'pushPkN', 'stepShare'];
const aid = {}; for (const k of aidK) { const xs = rows.map((r) => r.aid?.[k]).filter((x) => x != null); aid[k] = xs.length ? r3(k.endsWith('Pk') || k.endsWith('PkN') ? Math.max(...xs) : xs.reduce((a, x) => a + x, 0) / xs.length) : null; }
console.log(JSON.stringify({ act, weapon, foe: args.foe ?? null, kImp: mean('kImp'), kImpNear: mean('kImpNear'), foeD: mean('foeD'), foeFalls: rows.filter((r) => r.foeFall).length, gapMin: mean('gapMin'), aidSet: AIDSET, n: rows.length, hold, watch, fired: fired.length, falls: rows.filter((r) => r.fall).length, fallsAt: rows.filter((r) => r.fall).map((r) => `${r.v}@${r.tFall}`).join(' '),
  d03: mean('d03'), d055: mean('d055'), d06: mean('d06'), d08: mean('d08'), d12: mean('d12'), d12fired: mean('d12', fired), d055fired: mean('d055', fired), vTop: mean('vTop'), vTopFired: mean('vTop', fired),
  t1mN: rows.filter((r) => r.t1m != null).length, t1m: mean('t1m'), F: { n: fired.length, falls: fired.filter((r) => r.fall).length, d03: mean('d03', fired), d055: mean('d055', fired), d06: mean('d06', fired), d08: mean('d08', fired), d12: mean('d12', fired), dEnd: mean('dEnd', fired), vTop: mean('vTop', fired), vEnd: mean('vEnd', fired), t1m: mean('t1m', fired), t1mN: fired.filter((r) => r.t1m != null).length, slip: mean('slip', fired), tiltMax: mean('tiltMax', fired), pushN: r3(fired.reduce((a, r) => a + (r.aid?.pushN ?? 0), 0) / (fired.length || 1)), pushOnS: mean('aidT', fired) }, slip: mean('slip'), slipMax: Math.max(...rows.map((r) => r.slipMax)), digs: mean('digs'), dEnd: mean('dEnd'), vEnd: mean('vEnd'), tiltMax: mean('tiltMax'), tiltTop: Math.max(...rows.map((r) => r.tiltMax)), mockF: { avgN: mean('aidFavg'), pkN: Math.max(...rows.map((r) => r.aidFpk)), onS: mean('aidT') }, aid }));
