// hold.mjs — '낮은 채로 버티는 길' 재기 앞머리 (재기 전용 · 게임 파일은 안 건드림 · 12/31 감사의 여섯째 편지). 유파의 모양 칸(골반 높이 · 발놀림 · 발 사이)은 그대로 두고 몸이 버티는 몫만 이 프로세스에서 덮어쓴다
//  쓰기: SCORE_ROOT=<뿌리> HOLD=<jp|it|all>:<꼴[+꼴]> node --import ./docs/strike/physics3_round1/hold.mjs <도구 …>  · HOLD 가 비면 아무것도 안 바꾸고 재기만. 건 횟수가 0 이면 안 걸린 것
//   leg125 · leg15  다리 관절 토크 한도 × 1.25 · × 1.5 (legs_vmc.js strengthOf — 받치고 미는 명시 토크. 발을 이끄는 관절 모터는 그대로)
//   leg16    × 1.28 = 처음 값(11/26)의 1.6 배 (여덟째 편지의 몫 가르기)
//   reach    디딤이 몸에서 닿는 끝 maxReach 0.5 → 0.6 m
//   quick    받아 딛는 발 뜬 시간 catchT 0.26 → 0.2 s
//   hurry    받는 발의 서두름이 '줄이기 앞'의 벗어남을 읽음 — 일본 버티기(steady 0.3)가 벗어남 offBalance 를 0.7 배로 줄여 서두름과 도움의 문턱(0.35)에 늦게 닿는다 (새 숫자 0)
//   aidraw   달아남 제동도 줄이기 앞의 벗어남을 읽음 (새 숫자 0 · 상한 0.2 배 그대로)
//   aidon    달아남 제동을 벗어남이 0 을 넘는 때부터 켬 (문턱 0.35 → 0 · 상한 그대로)       aidon15  aidon 에 상한 0.3 배 (잣대 밖 · 적기만)
//   aidon20 · aidon10  aidon 의 문턱을 0 대신 0.2 · 0.1 m (줄이기 앞의 벗어남으로 셈)      둘레 all = 유파를 가리지 않고 모든 몸 (일곱째 편지)
//   aidside  aidon 이되 문턱(0.35) 밑에서는 옆 몫만
//   toe      뜬발 들기 0.035 → 0.05 · 발끝 들기 0.06 → 0.2 (독일 값)
//   catchw   받아 딛는 발만 두 발 좌우 사이를 적어도 0.22 m
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const u = (p) => pathToFileURL(join(resolve(process.env.SCORE_ROOT), p)).href;
const { Fighter } = await import(u('src/fighter.js')), { Gait } = await import(u('src/gait.js')), { LegDrive } = await import(u('src/legs_vmc.js')), { GAIT, AID } = await import(u('src/config.js'));
const [side, form = ''] = String(process.env.HOLD ?? '').split(':'), F = form.split('+').filter(Boolean), TR = { jp: 'japanese', it: 'italian', all: 'all' }[side];
const KNOWN = ['leg125', 'leg16', 'leg15', 'reach', 'quick', 'hurry', 'aidraw', 'aidon', 'aidon20', 'aidon10', 'aidon15', 'aidside', 'toe', 'catchw'], n = Object.fromEntries(F.map((k) => [k, 0]));
if ((side && !TR) || F.some((k) => !KNOWN.includes(k))) { console.error(`hold: ${process.env.HOLD} 없음`); process.exit(3); }
const has = (k) => F.includes(k), mine = (f) => !!TR && !!f?.gait?.P && (TR === 'all' || f.gait.P.tradition === TR);
const raw = (f) => f.offBalance / (f.swayScale || 1);

const P0 = {}; if (has('reach')) P0.maxReach = 0.6; if (has('toe')) { P0.lift = 0.05; P0.toeUp = GAIT.toeUp; }
if (Object.keys(P0).length) Object.defineProperty(Gait.prototype, 'P', { configurable: true, get() { return this._P; }, set(v) { this._P = v?.tradition === TR ? Object.assign(Object.create(v), P0) : v; if (this._P !== v) for (const k of ['reach', 'toe']) if (has(k)) n[k]++; } });
const lk = has('leg15') ? 1.5 : has('leg16') ? 1.28 : has('leg125') ? 1.25 : 1;
if (lk !== 1) { const s = LegDrive.prototype.strengthOf; LegDrive.prototype.strengthOf = function (k) { const v = s.call(this, k); if (!mine(this.f)) return v; n[F.find((x) => x.startsWith('leg'))]++; return v * lk; }; }
if (has('catchw')) { const t = Gait.prototype.target; Gait.prototype.target = function (l, ...a) { if (l.kind !== 'catch' || !mine(this.f)) return t.call(this, l, ...a); const p = this._P, m = GAIT.minWidthMax; this.P = Object.assign(Object.create(p), { minWidth: 0.22 }); GAIT.minWidthMax = 0.22; n.catchw++; try { return t.call(this, l, ...a); } finally { this.P = p; GAIT.minWidthMax = m; } }; if (!Object.getOwnPropertyDescriptor(Gait.prototype, 'P')) Object.defineProperty(Gait.prototype, 'P', { configurable: true, get() { return this._P; }, set(v) { this._P = v; } }); }

const A = {}, W = new WeakMap(); // 재기: 유파마다 자세 · 걸음 · 도움
const rec = (f) => { const t = f.gait?.P && (f.gait.P.tradition ?? 'german'); return t ? (A[t] ??= { s: 0, aidN: 0, aidS: 0, aidMax: 0, rest: 0, y: 0, sy: 0, len: 0, wid: 0, s2: 0, bob: 0, wound: 0, st: {} }) : null; };
const up = Gait.prototype.update;
Gait.prototype.update = function (dt, ...a) {
  const f = this.f, m = mine(f), ob = f.offBalance, ct = GAIT.catchT;
  if (m && has('hurry')) { f.offBalance = raw(f); if (f.offBalance > GAIT.hurryFrom) n.hurry++; }
  if (m && has('quick')) { GAIT.catchT = 0.2; n.quick++; }
  let r; try { r = up.call(this, dt, ...a); } finally { GAIT.catchT = ct; if (m && has('hurry')) f.offBalance = ob; }
  const q = rec(f); if (!q || !this.active || f.state !== 'stand') { W.delete(this); return r; }
  const y = f.bodies.pelvis.translation().y, L = this.legs, w = W.get(this);
  q.s += dt; q.y += y * dt; if (w) q.bob += Math.abs(y - w.y);
  if (L.F.stance && L.B.stance) { const h = f.heading, x = Math.cos(h), z = -Math.sin(h), dx = L.F.plant.x - L.B.plant.x, dz = L.F.plant.z - L.B.plant.z; q.s2 += dt; q.len += (dx * x + dz * z) ** 2 * dt; q.wid += (-dx * z + dz * x) ** 2 * dt; }
  if (w) for (const k of ['F', 'B']) if (L[k].stance && !w[k]) { const e = (q.st[L[k].kind] ??= [0, 0]); e[0]++; e[1] += Math.hypot(L[k].plant.x - L[k].p0.x, L[k].plant.z - L[k].p0.z); }
  W.set(this, { y, F: L.F.stance, B: L.B.stance });
  return r;
};
const da = Fighter.prototype.driveAid;
Fighter.prototype.driveAid = function (dt) {
  const ob = this.offBalance, fm = AID.fleeMax, on = has('aidon') || has('aidon15') || has('aidon20') || has('aidon10'), thr = has('aidon20') ? 0.2 : has('aidon10') ? 0.1 : 0;
  if (mine(this) && F.some((k) => k.startsWith('aid'))) {
    const b = raw(this), k = F.find((x) => x.startsWith('aid'));
    if (b > GAIT.hurryFrom || (on && b > thr)) { this.offBalance = Math.max(ob, 1); if (ob <= GAIT.hurryFrom) n[k]++; }
    if (has('aidon15')) AID.fleeMax = 0.3;
  }
  let r; try { r = da.call(this, dt); } finally { this.offBalance = ob; AID.fleeMax = fm; }
  if (has('aidside') && mine(this) && !this.aidRec.fleeBrake?.on && raw(this) > 0 && AID.fleeMax > 0 && this.state === 'stand' && !(this.sitTime > 0) && this.legIntent && !(this.aidFleeOff > 0) && !this.openHold && !this.foe?.barge) { // 옆 몫만: fighter.js ⓔ 와 같은 문 · 같은 셈, 옆 축에 남긴 몫만 (aidRec 의 칸이 아직 없으면 만듦)
    const pel = this.bodies.pelvis, w = this.legIntent.want, v = pel.linvel(), sx = Math.sin(this.heading), sz = Math.cos(this.heading), d = (v.x - w.x) * sx + (v.z - w.z) * sz; // 옆 축 = 앞 축(cos h, −sin h)에 수직
    const Fm = -AID.fleeMax * (this.aidMg ?? this.totalMass * 9.81) * Math.sign(d) * Math.min(1, Math.abs(d) / GAIT.walkMin), e = (this.aidRec.fleeBrake ??= { on: false, rb: null, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0 });
    pel.addForce({ x: sx * Fm, y: 0, z: sz * Fm }, true); e.on = true; e.rb = pel; e.fx += sx * Fm; e.fz += sz * Fm; n.aidside++;
  }
  const q = rec(this); if (q && this.state === 'stand') { let x = 0, y = 0, z = 0; for (const [k, e] of Object.entries(this.aidRec)) if (e.on) { x += e.fx; y += e.fy; z += e.fz; } const h = Math.hypot(x, y, z), b = this.aidRec.fleeBrake, g = b?.on ? Math.hypot(b.fx, b.fz) : 0; q.aidN += h * dt; q.aidS += g * dt; if (g > q.aidMax) q.aidMax = g; }
  return r;
};
const aw = Fighter.prototype.applyWound; if (aw) Fighter.prototype.applyWound = function (...a) { const q = rec(this); if (q) q.wound++; return aw.apply(this, a); };
// 세게 맞음(재기만 · 모든 꼴에 같음): 가슴의 수평 빠르기가 한 스텝에 AID.fleeOffJolt 넘게 튄 때 — 게임의 '세게 맞으면 꺼짐' 눈과 같은 셈. 잦은 튐은 fleeOffT(1 s) 안이면 한 번으로 침. 그 1 s 안에 선 몸이 넘어지면 '세게 맞고 넘어짐'
const H = {}, kd = Fighter.prototype.knockDown, ss = Fighter.prototype.setState, E = { dead: 0 };
const hk = (f) => (H[f.gait.P.tradition ?? 'german'] ??= { hits: 0, falls: 0, hardFalls: 0 });
{ const d = Fighter.prototype.driveAid; Fighter.prototype.driveAid = function (dt) { const a = this.aidFleeOff > 0, r = d.call(this, dt); if (this.gait?.P && !a && this.aidFleeOff > 0 && this.state === 'stand') hk(this).hits++; return r; }; }
Fighter.prototype.knockDown = function (...a) { if (this.state === 'stand' && this.gait?.P) { const h = hk(this); h.falls++; if (this.aidFleeOff > 0) h.hardFalls++; } return kd.apply(this, a); };
Fighter.prototype.setState = function (s, ...a) { if (s === 'dead' && this.state !== 'dead') E.dead++; return ss.call(this, s, ...a); };
process.on('exit', () => { console.log('hard: ' + JSON.stringify({ H, dead: E.dead })); console.log('look: ' + JSON.stringify(A)); console.log(`hold: ${process.env.HOLD || '없음'} · 걸린 횟수 ${F.map((k) => `${k} ${n[k]}`).join(' · ')}`); });
