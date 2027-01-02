// 3 바퀴: 베는 동안 몸이 얼마나 나가나 · 꼴 바꿔 보기(재기만 — 게임 파일은 그대로).  SCORE_ROOT=<재는 몸> node reach.mjs <꼴,…> [--seeds=1-3] [--kinds=cut] [--gaps=1.4:2.6:0.1] [--json=파일]
//  꼴(+ 로 이음): none | step30 · step45 …  진짜 한 발(SKILL.cutStepIn)을 모든 유파에(걸음 길이 cm) | need<cm>  모자란 거리(가슴 사이 − 맞닿기 거리)만큼, 0.3 m 부터 이 길이까지 내딛음(lungeMax 안이면 늘)
//                | go<배×10>  베며 미는 동안(skill.lunge)만 조종 속도의 가속 한도 GAIT.goAccel 에 곱 | push<배×10>  그 걸음의 몸 따라감 배(req.push) | acc  그 걸음 동안 가속 한도 × burstAccel(req.accel — 리솔루토 런지가 쓰는 것)
//                | set  모든 유파가 자세 길이를 고쳐 딛음(P.settleStance — 지금 일본만) | aid<배×100>  그 걸음의 발이 떠 있는 동안만 골반을 앞으로 미는 도움(체중의 배 · 걸음이 바라는 빠르기에 모자란 만큼)
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const root = resolve(process.env.SCORE_ROOT ?? '.'), u = (p) => pathToFileURL(join(root, p)).href, arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const { strokeRun } = await import(u('tools/sim/thrust_motion.mjs')), { CONFIG, DT } = await import(u('tools/sim/harness_m.mjs')), { Fighter } = await import(u('src/fighter.js')), { Gait } = await import(u('src/gait.js')), { SkillControl } = await import(u('src/skill.js')).then((m) => ({ SkillControl: Object.values(m).find((c) => c?.prototype?.cutStepIn) }));
const { SKILL, GAIT, TIME } = CONFIG, CS0 = { ...SKILL.cutStepIn }, GO = GAIT.goAccel, CELLS = arg('cells', 'german:longsword,italian:rapier,iberian:zweihander,japanese:uchigatana,chinese:hwando').split(',').map((c) => c.split(':'));
const [s0, s1] = arg('seeds', '1-3').split('-').map(Number), [g0, g1, gd] = arg('gaps', '1.4:2.6:0.1').split(':').map(Number);
let set = false, aid = 0, go = 1, push = 0, acc = false, need = 0, mine = false, log = null;
Object.defineProperty(Gait.prototype, 'P', { configurable: true, get() { return this._P; }, set(v) { this._P = set && v && this.f.humanInput ? Object.create(v, { settleStance: { value: true, enumerable: true } }) : v; } });
const csi = SkillControl.prototype.cutStepIn;
SkillControl.prototype.cutStepIn = function (d) { mine = true; let r; if (need) { const f = this.f, M = f.swordArt?.measure; r = !f.aiControlled && f.gait?.active && !f.gait.req && !this.sec && !this.tap && !(f.finish?.amt > 0.5) && M && d > M.contact && d < SKILL.lungeMax && f.gait.requestStep({ kind: 'lunge', fwd: Math.min(need, Math.max(0.3, d - M.contact)), duration: 0.3 }); } else r = csi.call(this, d); mine = false; if (r) this.f.cutReq = this.f.gait.req; return r; };
const step = Fighter.prototype.step, req = Gait.prototype.requestStep;
Gait.prototype.requestStep = function (o = {}) { if (mine) o = { ...o, ...(push ? { push } : {}), ...(acc ? { accel: true } : {}) }; const r = req.call(this, o); if (log && this.f.humanInput && r) log.req ??= `${o.kind} ${o.fwd}`; return r; };
Fighter.prototype.step = function (dt) {
  if (!this.humanInput) return step.call(this, dt);
  if (this.skill?.lunge > 0) GAIT.goAccel = GO * go;
  const G = this.gait, w = this.legIntent?.want;
  if (aid && this.cutReq && G?.req === this.cutReq && G.legs && w && (!G.legs.F.stance || !G.legs.B.stance) && (G.legs.F.stance || G.legs.B.stance)) {
    const sp = Math.hypot(w.x, w.z), pel = this.bodies.pelvis, v = pel.linvel();
    if (sp > 1e-6) { const lack = sp - (v.x * w.x + v.z * w.z) / sp; if (lack > 0) { let m = 0; const seen = new Set(); for (const b of Object.values(this.bodies)) if (b && !seen.has(b.handle)) { seen.add(b.handle); m += b.mass(); } const J = aid * m * 9.81 * Math.min(1, lack / GAIT.walkMin) * dt; pel.applyImpulse({ x: (w.x / sp) * J, y: 0, z: (w.z / sp) * J }, true); } }
  }
  const r = step.call(this, dt); GAIT.goAccel = GO;
  if (log && this.skill) {
    const p = this.bodies.pelvis.translation(), h = this.skill.swinging || log.t0 != null;
    if (h) { log.t0 ??= log.t; log.p0 ??= { x: p.x, z: p.z }; const e = this.foe.bodies.pelvis.translation(); log.e0 ??= { x: e.x - p.x, z: e.z - p.z }; const L = Math.hypot(log.e0.x, log.e0.z); log.path.push([(log.t - log.t0) / TIME.k, ((p.x - log.p0.x) * log.e0.x + (p.z - log.p0.z) * log.e0.z) / L]); if (this.state !== 'stand') log.down = true; }
    log.t += dt;
  }
  return r;
};
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; }, at = (q, t) => q.path.find((x) => x[0] >= t)?.[1] * 100;
const out = [], kinds = arg('kinds', 'cut').split(',');
for (const form of process.argv[2].split(',')) {
  go = 1; push = 0; acc = false; need = 0; set = false; aid = 0; SKILL.cutStepIn = { ...CS0 };
  for (const p of form.split('+')) { const n = +(p.match(/\d+/)?.[0] ?? 0); if (p.startsWith('step')) Object.assign(SKILL.cutStepIn, { fwd: n / 100, schools: ['german', 'italian', 'iberian', 'japanese', 'chinese'], frames: null }); else if (p.startsWith('go')) go = n / 10; else if (p.startsWith('push')) push = n / 10; else if (p.startsWith('need')) need = n / 100; else if (p === 'acc') acc = true; else if (p === 'set') set = true; else if (p.startsWith('aid')) aid = n / 100; else if (p !== 'none') throw new Error(p); }
  for (const kind of kinds) for (const [school, weapon] of CELLS) {
    const R = [];
    for (let g = g0; g <= g1 + 1e-9; g += gd) for (let s = s0; s <= s1; s++) { log = { t: 0, path: [] }; const r = strokeRun({ school, weapon, kind, seed: s, gap: +g.toFixed(2) }); R.push({ g: +g.toFixed(2), s, hit: r.tTouch != null, tT: r.tTouch, E: r.first?.E ?? null, sev: r.sev, tip: r.vMax, b20: at(log, 0.2), b30: at(log, 0.3), b50: at(log, 0.5), req: log.req ?? '', down: !!log.down }); log = null; }
    const far = (s) => Math.max(0, ...R.filter((x) => x.s === s && x.hit).map((x) => x.g)), S = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i), mid = R.filter((x) => x.g > 1.55 && x.g < 2.25);
    console.log(`${form.padEnd(16)} ${kind} ${school.padEnd(9)} 가장 먼 ${S.map(far).join(' ')} · 닿음 ${R.filter((x) => x.hit).length}/${R.length} · 몸 나감 cm(0.2·0.3·0.5 s) ${[0.2, 0.3, 0.5].map((_, i) => med(mid.map((x) => x[['b20', 'b30', 'b50'][i]])).toFixed(0)).join(' · ')} · 칼끝 ${med(R.map((x) => x.tip)).toFixed(1)} · 닿음까지 ${med(R.map((x) => x.tT ?? NaN)).toFixed(2)} s · J ${med(R.map((x) => x.E ?? NaN)).toFixed(0)} · 넘어짐 ${R.filter((x) => x.down).length}`);
    out.push({ form, kind, school, R });
  }
}
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out));
