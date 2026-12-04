// walk_act_y.mjs — (r69/walk_act.mjs 에 넘어진 판의 까닭 · 쪽 · 상처 · 밀치기 단계 기록과 환경 변수 NOSHOVE · NOFOESWORD · NOMYSWORD 를 더한 재기 전용 판 · 12/04) 걷다가 내는 동작 탐침 (재기만 · r67/probe4.mjs 를 넓힘). 사람 몸(P.humanInput)이 스틱을 민 채(기본 앞으로 · 걷기) 걷다가 period 마다 동작 하나를 낸다.
//  node walk_act.mjs --root=<칸> --weapon=longsword|rapier|zweihander --act=<이름> [--variants=0-15] [--secs=10] [--period=1.6] [--stick=0,1] [--rows]
//    [--hold=0.6 누름 · 놓음 길이 s] [--gap=3 앞 허수아비 거리 m] [--cutv=4 긋는 손 빠르기 패드 m/s] [--dir=over|side|under 베기 방향 고정] [--runT=1.2 뛰는 길이 s] [--reach=0 걷는 동안 스틱 길 몫]
//    [--keep=1.8 turn 에서 허수아비를 다시 물리는 거리] [--p4 probe4 차림] [--far=25 먼 허수아비 자리 m] [--autoGuard=0|1] [--mortal 앞 허수아비도 다침]
//  끝에 JSON 한 줄: { act, weapon, setup, far, autoGuard, falls, n, fallsAt('흔듦@넘어진 때(+마지막 동작 뒤 s)'), vMean, vTop, asked(낸 수 평균), done(정말 난 수 평균), … 동작별 셈, note }. --rows 면 흔듦마다 한 줄 먼저.
//  넘어짐 판정 · 판 만들기(칸의 tools/sim/harness_m.mjs newRound) · 흔듦(seed 100 + v · 첫 동작 때 1.2 ~ 1.8 s) · 상대(가만히 선 허수아비 Dummy)는 probe4 와 같음. 차림 둘:
//   기본(game) = 먼 허수아비를 땅 위 +25 m 에 · P.skill.autoGuard 켬(main.js:692). --p4 = probe4 그대로(+60 m · autoGuard 끔) — thrust 값이 probe4 와 같음 [잰].
//   probe4 의 +60 m 는 harness 땅(±30 m · harness_m.mjs:38) 밖이라 허수아비가 끝없이 떨어지고(골반 높이 5.5 s 에 −57 m), 탭 찌르기는 상대 가슴을 겨누므로(skill.js thrustTarget) 아래를 겨눈 찌르기가 됨 [잰 · 읽은].
//  입력 = main.js playerInputFrame 이 사람 몸에 두는 칸 · 부르는 함수 그대로 (AI 길 없음 · 줄 번호는 본판 main 7a2ef714):
//   스틱 P.move · P.stickX · P.stickY (main.js:3207-3209 ← input.js:204) · 뛰기 P.runReach (3211 ← input.js:226 스틱 길 몫 · 0.95 넘게 실제 2 s 버티면 뜀 run.js:107-110) · 공격 · 막기 입력이면 P.runBreak (3212)
//   찌르기 탭 = P.skill.thrust() (3200) · 베기 = 손가락 끌기 몫을 P.handOffset 에 더함 (3191-3192) + P.handHeld · inputActive · handGrip (3195-3199) — 검술 층이 손 목표 빠르기 > SKILL.swingSpeed 를 휘두르기로 읽음 (skill.js:1688)
//   막기 = PlayerParryGuard(main.js:663-664) 의 held (3171) + 스텝마다 guard.step (3314) · 붙은 거리 문 closeInputGate · closeInputApply (3128 · 3159 — 1 m 안 공격 입력은 손잡이 찍기 · 묶인 동안 버림) · 밀치기 P.canShove (693 — fighter.js:1638 closeStep 이 스틱을 읽음)
//   몸 돌림 = 조종 입력 없음: 스텝마다 P.faceTarget = 상대 골반 (main.js:3305 → fighter.js:1163 updateHeading 초당 BODY.turnSpeed 까지 · 뛰는 동안만 스틱 쪽) — turn 은 허수아비를 옆으로 옮겨 낸다.
//  입력 프레임: 끌기 동작(cut*)은 2 스텝마다(재기 손가락 봇 tools/sim/special_balance.mjs:193 fingerBot 꼴 — 시작 자리로 1.2 패드 m/s · 4 프레임 멈춤 · 획 cutv · 6 프레임 쉼), 그 밖은 스텝마다(값이 한결같아 같음 · 탭은 probe4 와 같은 스텝).
//  동작(--act) · 세는 값(done — 낸 번마다 증거가 있으면 1):
//   thrust     찌르기 탭 — 탭 뒤 P.skill.tap 이 새로 선 번 (thr · ok = thrust() 가 참인 수)
//   cut        베기 한 번(방향 = 흔듦 % 3: over 위에서 · side 옆에서 · under 아래에서) — 획 프레임 동안 P.skill.swinging 이고 손 목표 빠르기의 획 쪽 몫 > swingSpeed 인 스텝이 있는 번 (swings = skill.swings · stamMin 가장 낮은 기력)
//   cutcombo   베기 둘(같은 길을 멈춤 없이 되돌아 그음) — 두 획 모두 위 증거가 있는 번
//   block      막기 단추 hold s — guard.active 인 스텝이 있는 번
//   stop       스틱 hold s 놓음 — 앞 빠르기(0.5 s 평균)가 놓기 전보다 0.2 m/s 넘게 준 번 (vLow = 가장 낮은 0.5 s 평균). 몸은 입력보다 0.6 s 쯤 늦게 따라와 hold 0.6 으로는 거의 안 줆 → --hold=1.2 --period=2.4 [잰]
//   reverse    스틱 뒤로 hold s — stop 과 같은 증거 (back = 0.5 s 평균이 −0.1 m/s 밑으로 간 번 — 정말 뒤로 감)
//   side       스틱 옆(오른 · 왼 번갈아)으로 hold s — 그 쪽 옆 빠르기(0.5 s 평균)가 0.2 m/s 넘은 번 (latTop)
//   turn       허수아비를 옆 90° · gap m 로 옮김(오른 · 왼 번갈아 · keep 안으로 다가서면 같은 쪽으로 gap 까지 다시 물림) — 몸 방향이 60° 넘게 돈 번
//   runwalk    스틱 끝(runReach 1)을 뛸 때까지 + runT s 민 뒤 걷기(runReach 0)로 period s — 뛰기가 켜졌다 꺼진 번 (period 는 걷는 사이 · 한 바퀴 ≈ 2.2 + runT + period s 라 --secs=14 쯤 권함)
//   bump       앞 gap m 허수아비로 걸어 들어감(동작 없음 · period 무시) — 부딪힌 판 1: 밀치기가 남(shoves) 또는 민 채 0.3 s 넘게 못 나아감(stuckT) 또는 칼이 맞닿음(clashes)
//   thrustnear 앞 gap m 허수아비로 걸어 들어가며 탭 — 찌르기(thr) 또는 손잡이 찍기(pom)가 선 번 (lockDrop = 묶여 버려진 공격 입력 closeLog.lockAtk)
//   cutnear    같은 꼴로 베기 — 휘두르기 증거 또는 손잡이 찍기가 선 번
//    (앞 허수아비는 다치지 않음 — 첫 칼에 죽어 눕지 않게 · 밀려 넘어지는 것은 물리대로. 10 s 내내 밀고 들어가 붙은 거리 씨름이 길다 — 걸어 들어가는 몫만 보려면 --secs=5)
//   더한 것: dig(서서 앞으로 밀어 독일 파고들기 gait.js:930-932 — gait.digs 가 는 번) · backburst(서서 뒤로 hold s — 독일 뒤 박차기 gait.js:923 · 박찬 걸음 fastK > 1 이 선 번) ·
//    runthrust(뛰다 탭 — 뛰기를 끊고 찌르기가 선 번) · runstop(뛰다 스틱 hold s 놓음 — 앞 빠르기가 0.2 m/s 넘게 준 번). 이베리아(zweihander) 옆 박차기(gait.js:937-946)는 side 의 bursts 로 셈.
//  동작이 한 번도 안 난 꼴(done 0)은 falls 가 0 이어도 '못 잼' — note 에 적음.
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ACTS = ['thrust', 'cut', 'cutcombo', 'block', 'stop', 'reverse', 'side', 'turn', 'runwalk', 'bump', 'thrustnear', 'cutnear', 'dig', 'backburst', 'runthrust', 'runstop'];
const act = String(args.act ?? '');
if (!args.root || !ACTS.includes(act)) { console.error(`쓰는 법: node walk_act.mjs --root=<칸> --weapon=longsword|rapier|zweihander --act=${ACTS.join('|')} [--variants=0-15] [--secs=10] [--period=1.6] [--stick=0,1] [--rows]`); process.exit(2); }
const ROOT = resolve(String(args.root));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs');
const { closeInputGate, closeInputApply } = await imp('src/close_hold.js');
const { PlayerParryGuard } = await imp('src/parry_button.js');
const DT = H.DT, { SKILL, RUN } = H.CONFIG;
const weapon = String(args.weapon ?? 'longsword'), secs = +(args.secs ?? 10), period = +(args.period ?? 1.6), hold = +(args.hold ?? 0.6), gap = +(args.gap ?? 3);
const SLOW = 0.2; // stop · reverse · runstop: 앞 빠르기(0.5 s 평균)가 이만큼(m/s) 넘게 줄면 '바뀜'
const cutv = +(args.cutv ?? 4), runT = +(args.runT ?? 1.2), reach0 = +(args.reach ?? 0), keep = +(args.keep ?? 1.8);
const P4 = !!args.p4, far = +(args.far ?? (P4 ? 60 : 25)), autoGuard = args.autoGuard != null ? args.autoGuard !== '0' : !P4; // --p4 = probe4 차림 그대로
const [sx, sy] = String(args.stick ?? '0,1').split(',').map(Number);
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
const NEAR = act === 'bump' || act === 'thrustnear' || act === 'cutnear', DRAG = act.startsWith('cut'), RUNACT = act.startsWith('run'), STAND = act === 'dig' || act === 'backburst';
const FR = DRAG ? 2 : 1; // 입력 프레임(스텝 수)
// 베기 길 (패드 자리 [옆, 위] — 어깨 지붕 → 왼 아래 · 오른 옆 → 왼 옆 · 오른 아래 → 왼 위 · src/ai_techniques.js 자세표의 자리 값)
const DIRS = { over: { from: [0.42, 0.42], path: [[0.12, 0.14], [-0.4, -0.42]] }, side: { from: [0.52, 0.06], path: [[0.0, 0.1], [-0.52, 0.06]] }, under: { from: [0.38, -0.44], path: [[0.04, -0.08], [-0.22, 0.26]] } };
const DIRN = Object.keys(DIRS);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const r2 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(2));

/** 사람 입력 한 프레임 (main.js playerInputFrame 의 손 · 탭 · 붙은 거리 문 · 막기 단추 · 걸음 차례 그대로 — 비기 · 고유 동작 · 뽑기 · 감정은 이 판에 없음). I = { d, taps, parry, touch, mx, my, reach } */
function inputFrame(P, guard, I, frameS) {
  const d = I.d, sk = P.skill;
  const exhausted = P.stamina.exhausted, autoPick = !!P.autoPick;
  if (exhausted || autoPick) { d.x = 0; d.y = 0; }
  let taps = exhausted || autoPick ? 0 : I.taps;
  const tapsIn = taps;
  const swipe = Math.hypot(d.x, d.y) / Math.max(frameS, 1e-3) >= SKILL.swingSpeed;
  const gate = closeInputGate(P, null);
  const secBusy = exhausted || !!sk.secretPhase || gate.lock;
  const out = { ok: false };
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
  if (taps > 0 && P.alive) out.ok = !!sk.thrust();
  const feet = P.alive && !exhausted && !autoPick && sk.secretPhase !== 'stiff';
  const emv = P.emoMods?.move ?? 1;
  P.move.set(feet ? I.mx * emv : 0, feet ? I.my * emv : 0);
  P.stickX = feet ? I.mx : 0;
  P.stickY = feet ? I.my : 0;
  P.runReach = feet ? I.reach : 0;
  if (tapsIn > 0 || swipe || parryDown) P.runBreak = true;
  return out;
}

/** 손가락 획 → 프레임 [dx, dy, 닿음, 획 번호(0 = 획 아님), 획 쪽 ux, uy] (fingerBot.make 꼴 · 흔들림 없음) */
function strokeFrames(P, strokes) {
  const FRAME = FR * DT, fr = [];
  let x = P.handOffset.x, y = P.handOffset.y;
  const to = (p, vel, held, tag) => {
    for (let q = 0; q < 400; q++) {
      const dx = p[0] - x, dy = p[1] - y, dd = Math.hypot(dx, dy);
      if (dd < 1e-6) break;
      const st = Math.min(dd, vel * FRAME);
      x += (dx / dd) * st; y += (dy / dd) * st;
      fr.push([(dx / dd) * st, (dy / dd) * st, held, tag, dx / dd, dy / dd]);
    }
  };
  strokes.forEach((s, i) => {
    if (i === 0) { to(s.from, SKILL.recoverSpeed, false, 0); for (let q = 0; q < 4; q++) fr.push([0, 0, false, 0, 0, 0]); }
    for (const p of s.path) to(p, cutv, true, i + 1);
  });
  for (let q = 0; q < 6; q++) fr.push([0, 0, false, 0, 0, 0]);
  return fr;
}
function placeFoe(E, x, z) {
  const p = E.bodies.pelvis.translation(), dx = x - p.x, dz = z - p.z;
  for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + dx, y: t.y, z: t.z + dz }, true); }
}

const out = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: NEAR ? gap : 3 });
  const P = G.player, E = G.enemy, R = rng(1000 + v * 7919), sk = P.skill, g = P.gait;
  if (!NEAR) for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + far, y: t.y, z: t.z }, true); }
  if (NEAR && !args.mortal) { E.applyWound = () => {}; E.knockDown = () => {}; E.dropSword = () => {}; } // 허수아비는 다치지 않음 (tools/sim/finger_cut.mjs drillOne 꼴 — 밀려 넘어지는 것은 물리대로 · --mortal 이면 끔)
  P.humanInput = true;
  P.canShove = !process.env.NOSHOVE;
  if (process.env.NOFOESWORD) for (const c of E.swordColliders) c.setCollisionGroups(0);
  if (process.env.NOMYSWORD) for (const c of P.swordColliders) c.setCollisionGroups(0);
  const ZW = { why: null, wl: [], jolt: 0, tNow: 0, bal: null };
  { const { BODY, BALANCE } = H.CONFIG, oK = P.knockDown, oJ = P.takeJolt;
    P.knockDown = function (heavy) { if (this.state === 'stand') { const tilt = this.tiltDeg() - (this.hunch || 0) * 180 / Math.PI; ZW.why = tilt > BODY.fallTiltDeg ? 'tilt' : this.balance <= 0 ? 'balance0' : this.offBalanceTime > BALANCE.fallDelay ? 'footing' : this.sitTime > (BALANCE.sitDelay ?? 9) ? 'sit' : this.legsCannotSupport ? 'legs' : 'other'; ZW.bal = +(+this.balance).toFixed(2); ZW.tilt = Math.round(tilt); ZW.off = +(+this.offBalanceTime).toFixed(2); } return oK.call(this, heavy); };
    P.takeJolt = function (J) { ZW.jolt = Math.max(ZW.jolt, J); return oJ.call(this, J); };
    const oW = G.onWound; G.onWound = (att, vic, r) => { if (vic === P) ZW.wl.push({ t: ZW.tNow, by: att === E ? 'foe' : att === P ? 'self' : '?', zone: r?.zone ?? '-', type: r?.type ?? '-', e: Math.round(r?.energy ?? 0), sev: +(+(r?.severity ?? 0)).toFixed(2) }); return oW?.(att, vic, r); }; } sk.autoGuard = autoGuard; sk.corr = SKILL.corr; // main.js newRound 가 사람 몸에 두는 것 (693 · 692 · 691)
  const guard = args.noguard ? null : new PlayerParryGuard(P, E);
  if (guard) { P.stamina.controller = guard; G.before = () => guard.step(DT); }
  const zero = () => ({ mx: 0, my: 0, reach: 0, taps: 0, parry: false, touch: false, d: { x: 0, y: 0 } });
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  for (let i = 0; i < settle; i++) { inputFrame(P, guard, zero(), DT); G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const ph = 1.2 + 0.6 * R(), n = Math.round(secs / DT);
  const dirName = DIRS[args.dir] ? String(args.dir) : DIRN[v % 3];
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, asked = 0, done = 0, vTop = 0, vs = 0, vn = 0, k = -1, tAsk = null, lab = '';
  let cur = null, Q = [], last = null, tapPrev = false, pomPrev = false, fastPrev = false, I = zero();
  const X = { ok: 0, thr: 0, pom: 0, swings0: sk.swings, digs0: g.digs, shoves0: P.shoves, bursts: 0, gapMin: Infinity, foeDown: null, keeps: 0, runs: 0, stamMin: 100, stuckT: 0, lowS: 0, lowN: 0, back: 0, latS: 0, latN: 0, d06S: 0, d06N: 0, d12S: 0, d12N: 0, lagS: 0, lagN: 0, lagMax: 0 };
  let rph = 'walk0', rt = 0; // 뛰기 동작 차례: walk0 → press → run → (halt) → walk → press …
  let sph = null, st0 = 0; // 서기 동작 차례: stand → go
  const open = (t) => ({ t0: t, pre: mF(), low: Infinity, lat: -Infinity, h0: P.heading, turn: 0, sw: [0, 0, 0], guardN: 0, thr: 0, pom: 0, digs0: g.digs, fast: 0, ran: false, ranOff: false, exitT: null, side: 0, p0: null, r0: null, d06: null, d12: null });
  const judge = (c) => {
    if (!c) return;
    const cutOk = c.sw[1] > 0;
    const ok = act === 'thrust' ? c.thr > 0 : act === 'cut' ? cutOk : act === 'cutcombo' ? cutOk && c.sw[2] > 0 : act === 'block' ? c.guardN > 0
      : act === 'stop' || act === 'reverse' ? c.low <= c.pre - SLOW : act === 'side' ? c.lat >= 0.2 : act === 'turn' ? c.turn >= Math.PI / 3
      : act === 'thrustnear' ? c.thr + c.pom > 0 : act === 'cutnear' ? cutOk || c.pom > 0 : act === 'dig' ? g.digs > c.digs0 : act === 'backburst' ? c.fast > 0
      : act === 'runwalk' ? c.ran && c.ranOff : act === 'runthrust' ? c.ran && c.thr > 0 : act === 'runstop' ? c.ran && c.exitT != null && c.low <= c.pre - SLOW : false;
    if (ok) done++;
    if (Number.isFinite(c.low)) { X.lowS += c.low; X.lowN++; if (c.low < -0.1) X.back++; }
    if (Number.isFinite(c.lat)) { X.latS += c.lat; X.latN++; }
    if (c.d06 != null) { X.d06S += c.d06; X.d06N++; }
    if (c.d12 != null) { X.d12S += c.d12; X.d12N++; }
  };
  const bufF = [], bufL = [], WIN = Math.round(0.5 / DT), mean = (a) => (a.length ? a.reduce((q, x) => q + x, 0) / a.length : 0), mF = () => mean(bufF), mL = () => mean(bufL); // 지난 0.5 s 평균 (걸음 한 번의 출렁임을 고름)
  const ZT = { sh: P.shoves, buf: [], holds: 0, tShove: null, tHeld: null, tPom: null, tTap: null, tSw: null, tReq: null, reqKind: null }; let ZF = {};
  const vfNow = () => { const cv = P.comVel ?? P.bodies.pelvis.linvel(), fw = P.forward(); return cv.x * fw.x + cv.z * fw.z; };
  for (let i = 0; i < n && !fell; i++) {
    const t = i * DT;
    const frameNow = i % FR === 0;
    if (FR === 1) I = zero();
    I.mx = sx; I.my = sy; I.reach = reach0;
    I.taps = 0;
    // ── 동작 대본 ──
    if (RUNACT) {
      if (rph === 'walk0' && t >= ph) rph = 'walk', (rt = t - period);
      if (rph === 'walk' && t >= rt + period) { judge(cur); cur = open(t); asked++; tAsk = t; lab = 'press'; rph = 'press'; rt = t; }
      if (rph === 'press') {
        I.reach = 1;
        if (P.run?.on) { X.lagS += t - rt; X.lagN++; X.lagMax = Math.max(X.lagMax, t - rt); rph = 'run'; rt = t; cur.ran = true; X.runs++; tAsk = t; lab = 'run'; } // (runLag = 스틱을 끝까지 민 때부터 뛰기가 켜질 때까지 s — 12/03 덧붙임)
        else if (t - rt > RUN.hold + 1.0) { rph = 'walk'; rt = t; lab = 'norun'; }
      } else if (rph === 'run') {
        I.reach = 1;
        if (t >= rt + runT) {
          cur.exitT = t; cur.pre = mF(); cur.low = Infinity; tAsk = t; lab = 'exit';
          if (act === 'runthrust') I.taps = 1;
          if (act === 'runstop') { rph = 'halt'; rt = t; } else { rph = 'walk'; rt = t; }
          I.reach = act === 'runthrust' ? 1 : 0;
        }
      }
      if (rph === 'halt') { I.mx = 0; I.my = 0; I.reach = 0; if (t >= rt + hold) { rph = 'walk'; rt = t; } }
    } else if (act !== 'bump' && t >= ph && Math.floor((t - ph) / period) > k) {
      k = Math.floor((t - ph) / period); judge(cur); cur = open(t); asked++; tAsk = t;
      cur.side = (k + v) % 2 ? -1 : 1;
      if (act === 'thrust' || act === 'thrustnear') I.taps = 1;
      if (DRAG) { const D = DIRS[dirName]; Q = strokeFrames(P, act === 'cutcombo' ? [D, { path: [D.path[0], D.from] }] : [D]); }
      if (act === 'turn') {
        const p = P.bodies.pelvis.translation(), h = P.heading, s = cur.side; // 오른쪽 = (sin h, cos h) [x, z] (fighter.right · run.js 와 같은 틀)
        placeFoe(E, p.x + Math.sin(h) * s * gap, p.z + Math.cos(h) * s * gap);
      }
      if (STAND) { sph = 'stand'; st0 = t; }
    }
    if (cur && !RUNACT) {
      const inHold = t < cur.t0 + hold;
      if (act === 'block') I.parry = inHold;
      if (act === 'stop' && inHold) { I.mx = 0; I.my = 0; }
      if (act === 'reverse' && inHold) { I.mx = -sx; I.my = -sy; }
      if (act === 'side' && inHold) { I.mx = cur.side; I.my = 0; }
      if (STAND) {
        if (sph === 'stand') {
          I.mx = 0; I.my = 0;
          if ((Math.hypot(g.vf.x, g.vf.z) < 0.25 && !g.walking) || t - st0 > 1.5) { sph = 'go'; st0 = t; cur.t0 = t; }
        }
        if (sph === 'go' && act === 'backburst' && t < st0 + hold) { I.mx = 0; I.my = -1; }
      }
    }
    // ── 입력 프레임 → 한 스텝 ──
    if (frameNow) {
      if (DRAG) { last = Q.shift() ?? null; I.d = { x: last ? last[0] : 0, y: last ? last[1] : 0 }; I.touch = !!last?.[2]; }
      const o = inputFrame(P, guard, I, FR * DT);
      if (I.taps > 0 && o.ok) X.ok++;
    }
    G.step();
    // ── 재기 ──
    const vf = vfNow(), fw = P.forward(), cv = P.comVel ?? P.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation();
    const vlat = cv.x * -fw.z + cv.z * fw.x; // 오른쪽 +
    bufF.push(vf); bufL.push(vlat); if (bufF.length > WIN) { bufF.shift(); bufL.shift(); }
    vTop = Math.max(vTop, vf); if (t > 1) { vs += vf; vn++; }
    const tapNow = !!sk.tap, pomNow = !!sk.pom, fastNow = g.fastK > 1;
    if (tapNow && !tapPrev) { X.thr++; if (cur) cur.thr++; }
    if (pomNow && !pomPrev) { X.pom++; if (cur) cur.pom++; }
    if (fastNow && !fastPrev) { X.bursts++; if (cur) cur.fast++; }
    tapPrev = tapNow; pomPrev = pomNow; fastPrev = fastNow;
    if (cur) {
      const w0 = RUNACT ? cur.exitT : cur.t0; // 바뀐 입력만 든 0.5 s 평균: 입력 뒤 0.5 s 부터 hold + 0.8 s 까지 (몸은 입력보다 0.5 s 쯤 늦게 따라옴 [잰])
      if (w0 != null && t >= w0 + 0.5 && t < w0 + hold + 0.8) { cur.low = Math.min(cur.low, mF()); if (cur.side) cur.lat = Math.max(cur.lat, mL() * cur.side); }
      if (act === 'side') { // 옆으로 간 거리: 옆을 누른 때의 골반 자리 · 오른쪽 틀에서 누른 쪽으로 0.6 s · 1.2 s 뒤 (lat06 · lat12 — 12/03 덧붙임)
        if (!cur.p0) { cur.p0 = { x: pp.x, z: pp.z }; cur.r0 = { x: -fw.z, z: fw.x }; }
        const dl = ((pp.x - cur.p0.x) * cur.r0.x + (pp.z - cur.p0.z) * cur.r0.z) * cur.side, dt = t - cur.t0;
        if (cur.d06 == null && dt >= 0.6) cur.d06 = dl;
        if (cur.d12 == null && dt >= 1.2) cur.d12 = dl;
      }
      cur.turn = Math.max(cur.turn, Math.abs(wrap(P.heading - cur.h0)));
      if (guard?.active) cur.guardN++;
      if (last && last[3] > 0 && sk.swinging && sk.vel.x * last[4] + sk.vel.y * last[5] > SKILL.swingSpeed) cur.sw[last[3]]++;
      if (RUNACT && cur.ran && !P.run?.on) cur.ranOff = true;
    }
    if (act === 'bump' && t > 1 && bufF.length >= WIN && mF() < 0.3) X.stuckT += DT; // 민 채 못 나아감 (0.5 s 평균 앞 빠르기 < 0.3 m/s)
    const dF = P.foeDistance();
    X.gapMin = Math.min(X.gapMin, dF);
    if (X.foeDown == null && E.state !== 'stand') X.foeDown = r2(t);
    if (P.stamina) X.stamMin = Math.min(X.stamMin, P.stamina.value);
    if (act === 'turn' && asked > 0 && keep > 0) {
      const e = E.bodies.pelvis.translation(), ex = e.x - pp.x, ez = e.z - pp.z, dd = Math.hypot(ex, ez);
      if (dd < keep && dd > 1e-3) { placeFoe(E, pp.x + (ex / dd) * gap, pp.z + (ez / dd) * gap); X.keeps++; }
    }
    { const b = P.barge, held = !!b && b.phase === 'press' && b.hold > 0 && b.holdT < b.hold;
      ZW.tNow = t; if (P.shoves > ZT.sh) { ZT.sh = P.shoves; ZT.tShove = t; }
      if (held) { ZT.tHeld = t; if (!ZT.heldPrev) ZT.holds++; } ZT.heldPrev = held;
      if (sk.pom && !ZT.pomPrev) ZT.tPom = t; ZT.pomPrev = !!sk.pom;
      if (sk.tap && !ZT.tapPrev) ZT.tTap = t; ZT.tapPrev = !!sk.tap;
      if (sk.swinging) ZT.tSw = t;
      if (g.req) { ZT.tReq = t; ZT.reqKind = g.req.kind; }
      const e = E.bodies.pelvis.translation(), ux = e.x - pp.x, uz = e.z - pp.z, un = Math.hypot(ux, uz) || 1;
      const lv = P.bodies.pelvis.linvel(), c = P.bodies.chest.translation();
      ZT.buf.push([(lv.x * ux + lv.z * uz) / un, ((c.x - pp.x) * ux + (c.z - pp.z) * uz) / un, dF, held ? 1 : 0, b ? b.phase : '', pp.y, +P.balance]); if (ZT.buf.length > 60) ZT.buf.shift(); }
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) { fell = true; tFall = +t.toFixed(2);
      const B = ZT.buf, a = B.slice(-30), m = (i) => a.reduce((q, x) => q + x[i], 0) / a.length, s = (x) => (x == null ? null : +(t - x).toFixed(2)), L = B[B.length - 1];
      ZF = { fd: +dF.toFixed(2), fv: +m(0).toFixed(2), fv05: +B[0][0].toFixed(2), flean: +L[1].toFixed(2), flean05: +B[0][1].toFixed(2), fy05: +B[0][5].toFixed(2), fstate: P.state, ftrig: P.state !== 'stand' ? 'state' : lowFor > 0.25 ? 'low' : 'tilt', fheld: L[3], fheld05: B[0][3], fphase: L[4], fphase05: B[0][4], sShove: s(ZT.tShove), sHeld: s(ZT.tHeld), sPom: s(ZT.tPom), sTap: s(ZT.tTap), sSw: s(ZT.tSw), sReq: s(ZT.tReq), reqKind: ZT.reqKind, exh: !!P.stamina.exhausted, stam: Math.round(P.stamina.value), why: ZW.why, kbal: ZW.bal, ktilt: ZW.tilt, koff: ZW.off, bal05: +(+B[0][6]).toFixed(2), balMin: +Math.min(...B.map((x) => x[6])).toFixed(2), jolt: +ZW.jolt.toFixed(1), wn: ZW.wl.filter((w) => t - w.t <= 1.5).length, wAll: ZW.wl.length, wLast: ZW.wl.length ? ZW.wl[ZW.wl.length - 1] : null, wSince: ZW.wl.length ? +(t - ZW.wl[ZW.wl.length - 1].t).toFixed(2) : null }; }
  }
  judge(cur);
  if (act === 'bump') { asked = 1; done = P.shoves - X.shoves0 > 0 || X.stuckT > 0.3 || G.clashes > 0 ? 1 : 0; }
  out.push({ v, fell, tFall, sinceAsk: fell && tAsk != null ? +(tFall - tAsk).toFixed(2) : null, lab, asked, done, vTop: +vTop.toFixed(2), vMean: +(vs / (vn || 1)).toFixed(2), ...(DRAG ? { dir: dirName } : {}),
    ok: X.ok, thr: X.thr, pom: X.pom, lockDrop: P.closeLog?.lockAtk ?? 0, swings: sk.swings - X.swings0, shoves: P.shoves - X.shoves0, digs: g.digs - X.digs0, bursts: X.bursts, runs: X.runs, keeps: X.keeps, gapMin: r2(X.gapMin), stuckT: r2(X.stuckT), clashes: G.clashes, foeDown: X.foeDown, stamMin: r2(X.stamMin), vLow: X.lowN ? r2(X.lowS / X.lowN) : null, back: X.back, latTop: X.latN ? r2(X.latS / X.latN) : null, lat06: X.d06N ? r2(X.d06S / X.d06N) : null, lat12: X.d12N ? r2(X.d12S / X.d12N) : null, runLag: X.lagN ? +(X.lagS / X.lagN).toFixed(3) : null, runLagMax: X.lagN ? r2(X.lagMax) : null, holds: ZT.holds, wTot: ZW.wl.length, joltAll: +ZW.jolt.toFixed(1), ...ZF });
  if (args.rows) console.log(JSON.stringify(out[out.length - 1]));
  try { G.world.free(); } catch { /* */ }
}
const okr = out.filter((r) => !r.fell), avg = (q, rows = out) => (rows.length ? +(rows.reduce((a, r) => a + (r[q] ?? 0), 0) / rows.length).toFixed(2) : null);
const note = [];
const none = out.filter((r) => r.done === 0).length, pre = out.filter((r) => r.fell && r.asked === 0).length;
if (out.every((r) => r.done === 0)) note.push('못 잼: 동작이 한 번도 안 남');
else if (none) note.push(`done 0 인 흔듦 ${none} / ${out.length}`);
if (pre) note.push(`동작 앞에 넘어진 흔듦 ${pre}`);
const fd = out.filter((r) => r.foeDown != null).length;
if (fd) note.push(!NEAR && 1.5 + far > 29.5 ? `허수아비가 땅(±30 m) 밖 — 끝없이 떨어짐(probe4 꼴 · 찌르기가 아래를 겨눔)` : `허수아비가 선 자세를 잃은 흔듦 ${fd}`);
if (RUNACT && avg('runs') < 1) note.push('뛰기가 흔듦마다 한 번 밑 — --secs 를 늘릴 것');
const EXTRA = { thrust: ['ok', 'thr'], thrustnear: ['ok', 'thr', 'pom', 'lockDrop', 'shoves', 'gapMin'], cut: ['swings', 'stamMin'], cutcombo: ['swings', 'stamMin'], cutnear: ['swings', 'pom', 'lockDrop', 'shoves', 'gapMin'], bump: ['shoves', 'stuckT', 'clashes', 'gapMin'], stop: ['vLow', 'digs', 'bursts'], reverse: ['vLow', 'back', 'bursts'], side: ['latTop', 'lat06', 'lat12', 'bursts'],
  turn: ['keeps', 'gapMin'], dig: ['digs', 'bursts'], backburst: ['bursts'], runwalk: ['runs', 'stamMin', 'runLag', 'runLagMax'], runthrust: ['runs', 'thr', 'stamMin', 'runLag', 'runLagMax'], runstop: ['runs', 'vLow', 'stamMin', 'runLag', 'runLagMax'], block: [] };
const ex = Object.fromEntries((EXTRA[act] ?? []).map((q) => [q, avg(q)]));
const byDir = DRAG ? Object.fromEntries(DIRN.map((d) => { const rs = out.filter((r) => r.dir === d); return [d, `${rs.filter((r) => r.fell).length}/${rs.length}`]; })) : undefined;
console.log(JSON.stringify({ act, weapon, stick: [sx, sy], period, setup: P4 ? 'p4' : 'game', far: NEAR ? null : far, autoGuard, falls: out.length - okr.length, n: out.length, fallsAt: out.filter((r) => r.fell).map((r) => `${r.v}@${r.tFall}(+${r.sinceAsk}${r.lab ? ' ' + r.lab : ''})`).join(' '),
  vMean: avg('vMean', okr), vTop: avg('vTop'), asked: avg('asked'), done: avg('done'), ...ex, ...(byDir ? { byDir } : {}), note: note.join(' · ') }));
