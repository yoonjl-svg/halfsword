// 3 바퀴의 꼴 바꿔 보기 (재기만 — 게임 파일은 그대로). install(몸의 폴더, '꼴+꼴') · 사람이 모는 몸(AI 아님)의 새 휘두르기에만 걸림
//  step<cm>  진짜 한 발(SKILL.cutStepIn)을 모든 유파에 | need<cm>  모자란 거리(가슴 사이 − 맞닿기 거리)만큼 0.3 m 부터 이 길이까지, 칼 닿는 거리 밖이어도(lungeMax 안이면)
//  acc  그 걸음 동안 가속 한도 × burstAccel(req.accel — 땅을 미는 힘 · 밖 힘 아님) | push<배×10>  몸 따라감 배 | aid<배×100>  발이 떠 있는 동안 골반을 미는 밖 힘(체중의 배까지)
//  go<배×10>  미는 규칙(skill.lunge) 동안만 조종 속도의 가속 한도에 곱 | set  자세 길이를 고쳐 딛음(settleStance)을 모든 유파에
//  lean<rad×100>  휘두르는 동안(탭 · 비기 아님) 상체를 상대 쪽으로 숙이는 목표(척추 관절 · 밖 힘 아님): 맞닿기 거리를 넘은 만큼 커져 0.45 m 넘으면 이 값까지 | leanA<…>  거리와 상관없이 이 값
//  tapl  상체 싣기를 탭 찌르기에도
//  hold<배×10>  가만히 설 때 무게중심을 두 발 사이로 되돌리는 빠르기 GAIT.holdGain 에 곱 | tol<cm>  자세를 고쳐 딛는 허용 GAIT.settleTol | smax<번>  고쳐 딛는 걸음 수 한도 GAIT.settleMax (모두 모든 몸)
//  both  go · set 을 AI 가 모는 몸에도
//  gall<배×10>  걸음의 가속 한도 GAIT.goAccel · stopDecel 에 곱(모든 몸 · 늘 — 12/30 에 접은 '숫자 둘')
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
export const S = { n: {}, aidJ: 0, mgT: 0 };
export async function install(root, form) {
  const u = (p) => pathToFileURL(join(root, p)).href, { Fighter } = await import(u('src/fighter.js')), { Gait } = await import(u('src/gait.js')), { SKILL, GAIT } = await import(u('src/config.js')), m = await import(u('src/skill.js'));
  const Ctl = Object.values(m).find((c) => c?.prototype?.cutStepIn), F = Object.fromEntries(form.split('+').filter((p) => p !== 'none').map((p) => { const q = p.match(/^([a-zA-Z]+)(\d*)$/); if (!q || !['step', 'need', 'acc', 'push', 'aid', 'go', 'set', 'lean', 'leanA', 'gall', 'tapl', 'hold', 'tol', 'smax', 'both'].includes(q[1])) throw new Error(`꼴 ${p}`); return [q[1], q[2] ? +q[2] : 1]; }));
  if (F.hold) GAIT.holdGain *= F.hold / 10; if (F.tol) GAIT.settleTol = F.tol / 100; if (F.smax) GAIT.settleMax = F.smax;
  if (F.gall) { GAIT.goAccel *= F.gall / 10; GAIT.stopDecel *= F.gall / 10; }
  const GO = GAIT.goAccel, hit = (k) => { S.n[k] = (S.n[k] ?? 0) + 1; };
  if (F.step) Object.assign(SKILL.cutStepIn, { fwd: F.step / 100, schools: ['german', 'italian', 'iberian', 'japanese', 'chinese'], frames: null });
  let mine = false;
  const req = Gait.prototype.requestStep, csi = Ctl.prototype.cutStepIn, step = Fighter.prototype.step;
  Gait.prototype.requestStep = function (o = {}) { return req.call(this, mine ? { ...o, ...(F.push ? { push: F.push / 10 } : {}), ...(F.acc ? { accel: true } : {}) } : o); };
  Ctl.prototype.cutStepIn = function (d) {
    mine = true; let r;
    if (F.need) { const f = this.f, M = f.swordArt?.measure; r = !f.aiControlled && f.gait?.active && !f.gait.req && !this.sec && !this.tap && !(f.finish?.amt > 0.5) && M && d > M.contact && d < SKILL.lungeMax && f.gait.requestStep({ kind: 'lunge', fwd: Math.min(F.need / 100, Math.max(0.3, d - M.contact)), duration: 0.3 }); } else r = csi.call(this, d);
    mine = false; if (r) { this.f.cutReq = this.f.gait.req; hit('걸음'); } return r;
  };
  if (F.set) Object.defineProperty(Gait.prototype, 'P', { configurable: true, get() { return this._P; }, set(v) { this._P = v && (F.both || !this.f.aiControlled) ? Object.create(v, { settleStance: { value: true, enumerable: true } }) : v; } });
  const X = (F.lean || F.leanA || 0) / 100;
  if (X) Object.defineProperty(Fighter.prototype, 'lean', { configurable: true, get() { let l = this._lean ?? 0; const k = this.skill; if (!this.aiControlled && (F.tapl ? k?.swinging || k?.tap : k?.swinging && !k.tap) && !k.sec && this.state === 'stand' && this.foe?.alive && this.swordArt?.measure && this.move.y > -0.2) { const d = this.foeDistance(), M = this.swordArt.measure; const w = F.leanA ? 1 : Math.min(1, Math.max(0, (d - M.contact) / 0.45)); if (d < SKILL.lungeMax && w > 0) { l -= X * w; hit('lean'); } } return l; }, set(v) { this._lean = v; } });
  Fighter.prototype.step = function (dt) {
    if (this.aiControlled) {
      if (!F.both || !F.go || !(this.skill?.lunge > 0)) return step.call(this, dt);
      GAIT.goAccel = (GO * F.go) / 10; hit('go(AI)'); const r = step.call(this, dt); GAIT.goAccel = GO; return r;
    }
    if (F.go && this.skill?.lunge > 0) { GAIT.goAccel = (GO * F.go) / 10; hit('go'); }
    const G = this.gait, w = this.legIntent?.want;
    if (F.aid && this.cutReq && G?.req === this.cutReq && G.legs && w && G.legs.F.stance !== G.legs.B.stance) {
      const sp = Math.hypot(w.x, w.z), pel = this.bodies.pelvis, v = pel.linvel();
      if (sp > 1e-6) { const lack = sp - (v.x * w.x + v.z * w.z) / sp; if (lack > 0) { let M = 0; const seen = new Set(); for (const b of Object.values(this.bodies)) if (b && !seen.has(b.handle)) { seen.add(b.handle); M += b.mass(); } const J = (F.aid / 100) * M * 9.81 * Math.min(1, lack / GAIT.walkMin) * dt; pel.applyImpulse({ x: (w.x / sp) * J, y: 0, z: (w.z / sp) * J }, true); S.aidJ += J; hit('aid'); } }
    }
    const r = step.call(this, dt); GAIT.goAccel = GO; if (this.state === 'stand') S.mgT += dt; return r;
  };
  return S;
}
