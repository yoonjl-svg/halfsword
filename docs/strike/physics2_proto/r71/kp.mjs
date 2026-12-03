// kp.mjs — 대본 스틱 탐침 (재기만 · 게임 코드는 안 건드림). 판 · 사람 입력 프레임 · 넘어짐 판정은 r69/walk_act.mjs 와 같은 꼴(게임 차림)이고 스틱 대본만 자유롭게 쓴다.
//  node kp.mjs --root=<칸> --weapon=zweihander --variants=0-31 [--secs=10] [--period=3.2] [--stick=0,0] --seq="0:S,0;0.6:0,0" [--rows]
//   seq = '때(s):mx,my[,reach]' 를 ; 로 이음 — period 마다 처음부터(때는 그 번의 시작부터). S = 이번 번의 옆 부호(오른 · 왼 번갈아) · -S = 반대쪽. 마지막 값은 다음 번까지 이어짐. 첫 번 앞은 --stick.
//   [--ai]      몸을 AI 가 모는 몸으로(aiControlled) — 옆을 누르는 동안 gait.walking 이 서면 gait.sideDash 를 한 번 부른다 (src/ai_plan_ib.js:297 의 꼴)
//   [--leg=0.5] [--legB=0.5] 다리 건강 · [--stam=20 --stamHold] 기력 · [--nokit] 옆 박차기 칸을 안 익힌 몸(gait.P.burstSide 끔 — gait.js:158 과 같은 값)
//   [--foe=tap|ai] [--foeWeapon=rapier] [--gap=2.2] 상대가 앞에 섬: tap = 대본 몸이 period 마다(그 번의 시작에) 탭 찌르기 · ai = 게임 AI.
//     [--tapAt=0.3] tap 상대의 탭을 그 번의 시작보다 늦춤 · 다친 때(wl)는 탭부터 센 s:자리:크기
//     ai 일 때 내 대본(seq)은 상대 AI 가 치기(phase strike)로 들어간 때부터 센다(period 무시). [--noguard] 저절로 막기 · 막기 단추 끔(비켜남만 봄)
//  끝 줄 JSON: falls · n · bursts(박찬 걸음 수 평균) · old(옛 내다보기로 디딘 박찬 발 수) · cap(캡처 점으로 디딘 박찬 발 수) · dash(걷다 건 표시가 선 박찬 발 수) ·
//   lat06 · lat12(첫 누름 쪽으로 간 거리 m — 누른 뒤 0.6 · 1.2 s) · latTop(그 쪽 0.5 s 평균 빠르기 꼭대기) · hits(내가 다친 수) · sev(다친 크기 합) · dead · fallsAt
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
if (!args.root || !args.seq) { console.error('쓰는 법: node kp.mjs --root=<칸> --weapon=<무기> --seq="0:S,0;0.6:0,0" [--variants=0-31] …'); process.exit(2); }
const ROOT = resolve(String(args.root));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs');
const { closeInputGate, closeInputApply } = await imp('src/close_hold.js');
const { PlayerParryGuard } = await imp('src/parry_button.js');
const DT = H.DT, { SKILL } = H.CONFIG;
const weapon = String(args.weapon ?? 'zweihander'), secs = +(args.secs ?? 10), period = +(args.period ?? 3.2);
const [sx, sy] = String(args.stick ?? '0,0').split(',').map(Number);
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
const tapAt = +(args.tapAt ?? 0); // 대본 상대의 탭을 그 번의 시작에서 이만큼(s) 늦춤 — 내 누름(seq)이 탭보다 먼저 나가게
const FOE = args.foe ? String(args.foe) : null, gap = +(args.gap ?? 2.2), far = 25;
const SEQ = String(args.seq).split(';').map((s) => { const [t, r] = s.split(':'); const q = r.split(','); return { t: +t, mx: q[0], my: q[1], reach: q[2] != null ? +q[2] : 0 }; });
const val = (q, side) => (q === 'S' ? side : q === '-S' ? -side : +q);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const r2 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(2));

/** 사람 입력 한 프레임 — r69/walk_act.mjs inputFrame 그대로 (main.js playerInputFrame 의 손 · 탭 · 붙은 거리 문 · 막기 단추 · 걸음 차례) */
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

const out = [];
for (let v = v0; v <= v1; v++) {
  const opt = { walls: false, weapon, seed: 100 + v, gap: FOE ? gap : 3 };
  if (FOE !== 'ai') opt.AIClass = Dummy;
  if (FOE && args.foeWeapon) opt.weapon2 = String(args.foeWeapon);
  const G = H.newRound(opt);
  const P = G.player, E = G.enemy, R = rng(1000 + v * 7919), sk = P.skill, g = P.gait;
  if (!FOE) for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + far, y: t.y, z: t.z }, true); }
  if (FOE === 'tap') { E.humanInput = true; E.applyWound = () => {}; E.knockDown = () => {}; E.dropSword = () => {}; }
  if (args.ai) P.aiControlled = true; else P.humanInput = true;
  P.canShove = true; sk.autoGuard = !args.noguard; sk.corr = SKILL.corr;
  const guard = args.noguard || args.ai ? null : new PlayerParryGuard(P, E);
  if (guard) { P.stamina.controller = guard; G.before = () => guard.step(DT); }
  if (args.nokit) g.P.burstSide = false;
  const zero = () => ({ mx: 0, my: 0, reach: 0, taps: 0, parry: false, touch: false, d: { x: 0, y: 0 } });
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  if (FOE === 'ai') G.parkEnemy = true;
  for (let i = 0; i < settle; i++) { inputFrame(P, guard, zero(), DT); G.step(); }
  if (FOE === 'ai') G.parkEnemy = false;
  if (P.stamina) P.stamina.value = args.stam != null ? +args.stam : 100;
  if (args.leg != null) P.limbs.legF = +args.leg;
  if (args.legB != null) P.limbs.legB = +args.legB;
  const ph = 1.2 + 0.6 * R(), n = Math.round(secs / DT);
  // 박찬 발의 길 세기: burstAhead 를 감싸 부른 수를 세고(박찬 발이 떠 있는 동안), 박찬 발이 새로 설 때마다 한 줄
  const B = []; let bcur = null, legPrev = null, aiDashDone = false;
  const oa = g.burstAhead.bind(g);
  g.burstAhead = (...a) => { if (bcur) bcur.ahead++; return oa(...a); };
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, k = -1, cur = null, fastPrev = false, bursts = 0, asked = 0, strikePrev = false, t0seq = null, side = 1, nStrike = 0;
  const bufL = [], WIN = Math.round(0.5 / DT);
  const X = { d06S: 0, d06N: 0, d12S: 0, d12N: 0, latS: 0, latN: 0 };
  const close = (c) => { if (!c) return; if (c.d06 != null) { X.d06S += c.d06; X.d06N++; } if (c.d12 != null) { X.d12S += c.d12; X.d12N++; } if (Number.isFinite(c.lat)) { X.latS += c.lat; X.latN++; } };
  let tapDue = null, tapOk = 0, tTap = null;
  const DTAP = [];
  const FW = [];
  let nAsk = 0; // 지금까지 낸 번 수 (다친 때 적기용)
  const WL = []; let tNow = 0; // 내가 다친 때(그 번의 시작부터 s) · 자리
  G.onWound = (att, vic, r) => { if (vic === P) WL.push(`#${nAsk}@${t0seq == null ? '-' : (tNow - (tTap ?? t0seq)).toFixed(2)}:${r.zone}:${(r.severity ?? 0).toFixed(2)}`); };
  let dead = false, reachPrev = false, runPrev = false, tPress = null, ran = false;
  const RN = { runs: 0, lagS: 0, lagN: 0, lagMax: 0, overlap: 0, norun: 0, press: 0 }; // 뛰기: 끝까지 민 때부터 켜질 때까지(lag) · 빠른 걸음이 걸린 스텝에 켜진 수(overlap) · 버틴 셈 + 0.6 s 를 밀고도 안 켜진 누름(norun)
  for (let i = 0; i < n && !fell; i++) {
    const t = i * DT;
    tNow = t;
    const I = zero();
    I.mx = sx; I.my = sy;
    if (FOE === 'ai') {
      const st = G.ai.mode === 'attack' && G.ai.phase === 'strike';
      if (st && !strikePrev && (t0seq == null || t - t0seq > SEQ[SEQ.length - 1].t + 0.3)) { close(cur); t0seq = t; nStrike++; side = (nStrike + v) % 2 ? -1 : 1; asked++; nAsk = asked; cur = { t0: null, side, d06: null, d12: null, lat: -Infinity, p0: null, r0: null }; }
      strikePrev = st;
    } else if (t >= ph && Math.floor((t - ph) / period) > k) {
      k = Math.floor((t - ph) / period); close(cur); t0seq = t; side = (k + v) % 2 ? -1 : 1; asked++; nAsk = asked; aiDashDone = false;
      cur = { t0: null, side, d06: null, d12: null, lat: -Infinity, p0: null, r0: null };
      tapDue = FOE === 'tap' ? t + tapAt : null;
    }
    if (tapDue != null && t >= tapDue - 1e-9) { tapDue = null; if (E.alive) { tapOk += E.skill.thrust() ? 1 : 0; tTap = t; const a0 = P.bodies.pelvis.translation(), b0 = E.bodies.pelvis.translation(), ef = E.forward(); DTAP.push(`${Math.hypot(a0.x - b0.x, a0.z - b0.z).toFixed(2)}/${(((a0.x - b0.x) * -ef.z + (a0.z - b0.z) * ef.x)).toFixed(2)}`); } } // 탭 때 골반 사이 거리 / 상대가 보는 줄에서 옆으로 벗어난 몫(m)
    let pressing = 0;
    if (t0seq != null) {
      let s = null;
      for (const q of SEQ) if (t - t0seq >= q.t - 1e-9) s = q;
      if (s) { I.mx = val(s.mx, side); I.my = val(s.my, side); I.reach = s.reach; if (Math.abs(I.mx) > Math.abs(I.my)) pressing = Math.sign(I.mx); }
    }
    if (cur && cur.t0 == null && pressing) cur.t0 = t; // 옆을 누른 첫 스텝
    inputFrame(P, guard, I, DT);
    if (args.ai) { // AI 가 모는 몸의 옆 박차기: 걷는 중에만 gait.sideDash (ai_plan_ib.js:297)
      if (pressing && !aiDashDone && g.walking && g.sideDash(pressing)) aiDashDone = true;
      if (!pressing) aiDashDone = false;
    }
    const kSeen = g.fastK; // 이 스텝의 runStep 이 보는 값 (걸음 셈보다 먼저 돈다)
    G.step();
    const reachNow = I.reach >= 0.95, runNow = !!P.run?.on;
    if (reachNow && !reachPrev) { tPress = t; ran = false; RN.press++; }
    if (!reachNow && reachPrev && tPress != null && !ran && t - tPress >= H.CONFIG.RUN.hold + 0.6) RN.norun++;
    if (!reachNow) tPress = null;
    if (runNow && !runPrev) { RN.runs++; ran = true; if (kSeen > 1) RN.overlap++; if (tPress != null) { const lg = t - tPress; RN.lagS += lg; RN.lagN++; RN.lagMax = Math.max(RN.lagMax, lg); } }
    reachPrev = reachNow; runPrev = runNow;
    const fw = P.forward(), cv = P.comVel ?? P.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation();
    const vlat = cv.x * -fw.z + cv.z * fw.x;
    bufL.push(vlat); if (bufL.length > WIN) bufL.shift();
    const fastNow = g.fastK > 1;
    if (fastNow && !fastPrev) bursts++;
    fastPrev = fastNow;
    if (g.burstLeg && g.burstLeg !== legPrev) { bcur = { t: r2(t), dash: !!g.fastDash, side: g.fastSide, ahead: 0 }; B.push(bcur); }
    if (!g.burstLeg) bcur = null;
    legPrev = g.burstLeg;
    if (cur && cur.t0 != null) {
      if (!cur.p0) { cur.p0 = { x: pp.x, z: pp.z }; cur.r0 = { x: -fw.z, z: fw.x }; cur.f0 = { x: fw.x, z: fw.z }; }
      const dl = ((pp.x - cur.p0.x) * cur.r0.x + (pp.z - cur.p0.z) * cur.r0.z) * cur.side, dtt = t - cur.t0;
      if (cur.d06 == null && dtt >= 0.6) cur.d06 = dl;
      if (cur.d12 == null && dtt >= 1.2) cur.d12 = dl;
      if (cur.f12 == null && dtt >= 1.2) { cur.f12 = (pp.x - cur.p0.x) * cur.f0.x + (pp.z - cur.p0.z) * cur.f0.z; FW.push(cur.f12); } // 누른 때의 앞쪽으로 간 거리 (1.2 s 뒤 · + = 앞)
      if (dtt >= 0.5 && dtt < 1.4) cur.lat = Math.max(cur.lat, (bufL.reduce((a, x) => a + x, 0) / bufL.length) * cur.side);
    }
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (!P.alive) dead = true;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) { fell = true; tFall = +t.toFixed(2); }
  }
  close(cur);
  const W = G.wounds.filter((w) => w.vic === P);
  out.push({ v, fell, tFall, since: fell && t0seq != null ? r2(tFall - t0seq) : null, asked, bursts, old: B.filter((b) => b.ahead > 0).length, cap: B.filter((b) => b.ahead === 0).length, dash: B.filter((b) => b.dash).length,
    lat06: X.d06N ? r2(X.d06S / X.d06N) : null, lat12: X.d12N ? r2(X.d12S / X.d12N) : null, latTop: X.latN ? r2(X.latS / X.latN) : null, hits: W.length, sev: r2(W.reduce((a, w) => a + (w.severity ?? 0), 0)), dead, clashes: G.clashes, foeHits: G.wounds.length - W.length, wl: WL.join(' '), fwd12: FW.length ? r2(FW.reduce((q, x) => q + x, 0) / FW.length) : null, fwd12first: FW.length ? r2(FW[0]) : null, tapOk, dTap: DTAP.join(' '), press: RN.press, runs: RN.runs, norun: RN.norun, overlap: RN.overlap, runLag: RN.lagN ? +(RN.lagS / RN.lagN).toFixed(3) : null, runLagMax: RN.lagN ? r2(RN.lagMax) : null, digs: g.digs });
  if (args.rows) console.log(JSON.stringify(out[out.length - 1]));
  try { G.world.free(); } catch { /* */ }
}
const avg = (q, rows = out) => { const s = rows.filter((r) => r[q] != null); return s.length ? +(s.reduce((a, r) => a + r[q], 0) / s.length).toFixed(3) : null; };
const sum = (q) => out.reduce((a, r) => a + (r[q] ?? 0), 0);
const okr = out.filter((r) => !r.fell);
console.log(JSON.stringify({ probe: 'kp', weapon, seq: String(args.seq), stick: [sx, sy], period, ai: !!args.ai, leg: args.leg ?? null, legB: args.legB ?? null, stam: args.stam ?? null, nokit: !!args.nokit, foe: FOE, foeWeapon: args.foeWeapon ?? null, gap: FOE ? gap : null, noguard: !!args.noguard,
  falls: out.length - okr.length, n: out.length, fallsAt: out.filter((r) => r.fell).map((r) => `${r.v}@${r.tFall}(+${r.since})`).join(' '), asked: avg('asked'), bursts: avg('bursts'), old: sum('old'), cap: sum('cap'), dash: sum('dash'),
  lat06: avg('lat06'), lat12: avg('lat12'), latTop: avg('latTop'), lat12ok: avg('lat12', okr), fwd12: avg('fwd12'), fwd12first: avg('fwd12first'), hits: sum('hits'), hitRounds: out.filter((r) => r.hits > 0).length, sev: r2(sum('sev')), dead: out.filter((r) => r.dead).length, clashes: sum('clashes'), foeHits: sum('foeHits'),
  press: sum('press'), runs: sum('runs'), norun: sum('norun'), overlap: sum('overlap'), runLag: avg('runLag'), runLagMax: out.reduce((a, r) => Math.max(a, r.runLagMax ?? 0), 0), digs: sum('digs') }));
