// wt.mjs — 걷다 낸 찌르기 자취 (재기만 · probe4 와 같은 판에 탭마다 걸음 꼴 · 칼끝 자취 · 발 앞뒤 · 상처를 더 적는다)
//  node wt.mjs --root=<칸> --weapon=rapier --variants=a-b [--secs=10] [--period=1.6] [--stick=0,1] [--ai] [--run] [--leg=0.5] [--stam=5]
//     [--game 게임 차림(저절로 막기 · 밀치기 켬)] [--foe=3] [--mode=thrust|req] [--req=json] [--stop=T] [--taps=N] [--rows] [--hash]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const THREE = H.THREE;
const CFG = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
const DT = H.DT, weapon = String(args.weapon ?? 'rapier'), secs = +(args.secs ?? 10), mode = String(args.mode ?? 'thrust'), period = +(args.period ?? 1.6);
const [sx, sy] = String(args.stick ?? '0,1').split(',').map(Number);
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
const REQ = args.req ? JSON.parse(String(args.req)) : { kind: 'lunge', fwd: 0.45, duration: 0.3 };
const foeD = args.foe != null ? +args.foe : null;
const stopT = args.stop != null ? +args.stop : Infinity; // 스틱을 놓는 때(s)
const maxTaps = args.taps != null ? +args.taps : Infinity;
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? +((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(3) : null; };
const mean = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)); return s.length ? +(s.reduce((p, q) => p + q, 0) / s.length).toFixed(3) : null; };
const tip = new THREE.Vector3();
const plates = [], taps = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: foeD ?? 3 });
  const P = G.player, E = G.enemy, R = rng(1000 + v * 7919);
  if (foeD == null) for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 60, y: t.y, z: t.z }, true); }
  if (args.ai) P.aiControlled = true; else P.humanInput = true;
  if (args.game) { P.canShove = true; P.skill.autoGuard = true; P.skill.corr = CFG.SKILL.corr; } // 게임 차림: main.js 가 사람 몸에 두는 것 (--game · r69/walk_act.mjs 와 같음)
  const [sa, sb, sc] = String(args.settle ?? '2.0,0.11,0').split(',').map(Number);
  const settle = Math.round((sa + sb * (v - (sc || 0))) / DT);
  for (let i = 0; i < settle; i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
  if (P.stamina) P.stamina.value = args.stam != null ? +args.stam : 100;
  if (args.leg != null) P.limbs.legF = +args.leg;
  if (args.legB != null) P.limbs.legB = +args.legB;
  const ph = (args.ph != null ? +args.ph : 1.2 + 0.6 * R()), n = Math.round(secs / DT);
  const L = P.gait.legs;
  const hsh = args.hash ? createHash('sha1') : null;
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, k = -1, cur = null, nF = 0, nAll = 0, ranSteps = 0, eDown = false;
  const e0 = E.bodies.pelvis.translation(); const ex0 = e0.x, ez0 = e0.z;
  const was = { F: true, B: true }, mine = [];
  let tBackF = null, tStop = null, tLastB = null;
  for (let i = 0; i < n && !fell; i++) {
    const t = i * DT;
    const on = t < stopT && !(args.stopAfter != null && mine.length && t >= mine[0].t0 + +args.stopAfter);
    const mx = on ? sx : 0, my = on ? sy : 0;
    P.move.set(mx, my); P.stickX = mx; P.stickY = my; P.runReach = args.run && on ? 1 : 0;
    if (!on && tStop == null) tStop = t;
    if (args.stam != null && P.stamina && args.stamHold) P.stamina.value = +args.stam;
    if (t >= ph && Math.floor((t - ph) / period) > k && mine.length < maxTaps) {
      k = Math.floor((t - ph) / period);
      if (cur) cur.done = true;
      const pp = P.bodies.pelvis.translation(), fw = P.forward(), cv = P.comVel ?? P.bodies.pelvis.linvel();
      const front = P.gait.frontLeg(fw);
      cur = { v, k, t0: t, px: pp.x, pz: pp.z, fx: fw.x, fz: fw.z, vf: cv.x * fw.x + cv.z * fw.z, frontF: front === 'F', run: !!P.run?.on, steps: [], lift: null, liftLeg: null, swap: null, land: null, tExt: null, reach: null,
        peak: -9, tPeak: null, extMax: -9, tExtMax: null, t12: null, t15: null, t18: null, done: false, dfoe: foeD != null ? P.foeDistance() : null, w0: G.wounds.length, dMin: 99, tDMin: null, tHit: null, sevTap: 0, wSeen: G.wounds.length };
      cur.ok = mode === 'thrust' ? !!P.skill.thrust() : !!P.gait.requestStep({ ...REQ });
      mine.push(cur);
    }
    const fw0 = P.forward(), front0 = P.gait.frontLeg(fw0);
    was.F = L.F.stance; was.B = L.B.stance;
    G.step();
    if (hsh) { const b = Buffer.alloc(8 * 7); for (const key of Object.keys(P.bodies)) { const tr = P.bodies[key].translation(), q = P.bodies[key].rotation(); [tr.x, tr.y, tr.z, q.x, q.y, q.z, q.w].forEach((x, j) => b.writeDoubleLE(x, j * 8)); hsh.update(b); } }
    const pp = P.bodies.pelvis.translation();
    if (P.run?.on) ranSteps++;
    if (cur && !cur.done) {
      const dt = t + DT - cur.t0;
      P.bladePoint(1, tip);
      const a = (tip.x - cur.px) * cur.fx + (tip.z - cur.pz) * cur.fz, e = (tip.x - pp.x) * cur.fx + (tip.z - pp.z) * cur.fz;
      if (dt <= Math.min(period, 1.5)) {
        if (a > cur.peak) { cur.peak = a; cur.tPeak = dt; }
        if (e > cur.extMax) { cur.extMax = e; cur.tExtMax = dt; }
        if (cur.t12 == null && a >= 1.2) cur.t12 = dt;
        if (cur.t15 == null && a >= 1.5) cur.t15 = dt;
        if (cur.t18 == null && a >= 1.8) cur.t18 = dt;
      }
      if (foeD != null) {
        const ec = E.bodies.chest.translation(); const dd = Math.hypot(tip.x - ec.x, tip.y - ec.y, tip.z - ec.z);
        if (dd < cur.dMin) { cur.dMin = dd; cur.tDMin = dt; }
        for (let j = cur.wSeen; j < G.wounds.length; j++) { const w = G.wounds[j]; if (w.att === P) { if (cur.tHit == null) cur.tHit = dt; cur.sevTap += w.severity || 0; cur.nHit = (cur.nHit || 0) + 1; } }
        cur.wSeen = G.wounds.length;
      }
      const tp = P.skill.tap;
      if (cur.tExt == null && tp && tp.K && tp.t >= tp.K.aim + tp.K.extend) { cur.tExt = dt; cur.reach = a; }
      for (const key of ['F', 'B']) {
        const l = L[key];
        if (was[key] && !l.stance && cur.lift == null) {
          cur.steps.push(`${l.kind}:${key === front0 ? 'front' : 'rear'}${P.gait.req?.swap && l.kind === 'req' ? ':swap' : ''}@${dt.toFixed(2)}`);
          if (l.kind === 'req') { cur.lift = dt; cur.liftLeg = key === front0 ? 'front' : 'rear'; cur.swap = !!P.gait.req?.swap; cur.liftKey = key; }
        }
        if (cur.lift != null && cur.land == null && key === cur.liftKey && !was[key] && l.stance) cur.land = dt;
      }
      if (dt >= period) cur.done = true;
    }
    if (mine.length) { nAll++; if (P.gait.frontLeg(P.forward()) === 'F') nF++; }
    if (tStop != null && P.gait.frontLeg(P.forward()) !== 'F') tLastB = t - tStop;
    if (tStop != null && tBackF == null && L.F.stance && L.B.stance && P.gait.frontLeg(P.forward()) === 'F') tBackF = t - tStop;
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) { fell = true; tFall = +t.toFixed(2); }
    if (foeD != null && E.state !== 'stand') eDown = true;
  }
  const ep = E.bodies.pelvis.translation();
  const ws = G.wounds.filter((w) => w.att === P), wsE = G.wounds.filter((w) => w.att === E);
  const pl = { v, fell, tFall, fracF: nAll ? +(nF / nAll).toFixed(3) : null, ran: +(ranSteps * DT).toFixed(2), wounds: ws.length, sev: +ws.reduce((s, w) => s + (w.severity || 0), 0).toFixed(3), en: +ws.reduce((s, w) => s + (w.energy || 0), 0).toFixed(1), tW1: ws.length ? +(ws[0].t).toFixed(2) : null, hurtMe: wsE.length,
    eMoved: foeD != null ? +Math.hypot(ep.x - ex0, ep.z - ez0).toFixed(2) : null, eDown, eState: foeD != null ? E.state : null, tBackF: tBackF == null ? null : +tBackF.toFixed(2), tLastB: tStop == null ? null : tLastB == null ? 0 : +tLastB.toFixed(2), endFrontF: P.gait.frontLeg(P.forward()) === 'F', hash: hsh ? hsh.digest('hex').slice(0, 12) : undefined };
  plates.push(pl);
  for (const r of mine) { r.fellIn = fell && r === cur; r.wn = (mine[mine.indexOf(r) + 1]?.w0 ?? G.wounds.length) - r.w0; taps.push(r); }
  if (args.rows) {
    console.log('#P ' + JSON.stringify(pl));
    for (const r of mine) console.log(['#T', r.v, r.k, 'vf=' + r.vf.toFixed(2), r.frontF ? 'Ffront' : 'Bfront', r.ok ? 'ok' : 'NO', r.steps.join(' '), 'lift=' + (r.lift?.toFixed(2) ?? '-'), 'land=' + (r.land?.toFixed(2) ?? '-'), 'tExt=' + (r.tExt?.toFixed(2) ?? '-'), 'reach=' + (r.reach?.toFixed(2) ?? '-'), 'peak=' + r.peak.toFixed(2) + '@' + (r.tPeak?.toFixed(2) ?? '-'), 't15=' + (r.t15?.toFixed(2) ?? '-'), 'ext=' + r.extMax.toFixed(2) + '@' + (r.tExtMax?.toFixed(2) ?? '-'), r.dfoe != null ? 'dfoe=' + r.dfoe.toFixed(2) + ' dMin=' + r.dMin.toFixed(2) + '@' + (r.tDMin?.toFixed(2) ?? '-') + ' hit=' + (r.tHit?.toFixed(2) ?? '-') + ' sev=' + r.sevTap.toFixed(2) : '', r.fellIn ? 'FELL' : ''].join(' '));
  }
  try { G.world.free(); } catch { /* */ }
}
const good = taps.filter((r) => r.ok && !r.fellIn && r.t0 + period <= secs);
const frac = (rows, f) => (rows.length ? +(rows.filter(f).length / rows.length).toFixed(3) : null);
console.log(JSON.stringify({
  weapon, mode, stick: [sx, sy], period, ai: !!args.ai, run: !!args.run, leg: args.leg ?? null, stam: args.stam ?? null, foe: foeD, n: plates.length, falls: plates.filter((p) => p.fell).length,
  fallsAt: plates.filter((p) => p.fell).map((p) => `${p.v}@${p.tFall}`).join(' '),
  taps: taps.length, okTaps: taps.filter((r) => r.ok).length, good: good.length,
  vfMed: med(good.map((r) => r.vf)), stepped: frac(good, (r) => r.lift != null), swap: frac(good, (r) => r.swap), gather: frac(good, (r) => r.steps.some((s) => s.startsWith('gather'))), rearLift: frac(good, (r) => r.liftLeg === 'rear'),
  liftMed: med(good.map((r) => r.lift)), landMed: med(good.map((r) => r.land)), tExtMed: med(good.map((r) => r.tExt)), reachMed: med(good.map((r) => r.reach)),
  peakMed: med(good.map((r) => r.peak)), tPeakMed: med(good.map((r) => r.tPeak)), extMaxMed: med(good.map((r) => r.extMax)), tExtMaxMed: med(good.map((r) => r.tExtMax)),
  t12Med: med(good.map((r) => r.t12)), t12n: good.filter((r) => r.t12 != null).length, t15Med: med(good.map((r) => r.t15)), t15n: good.filter((r) => r.t15 != null).length, t18Med: med(good.map((r) => r.t18)), t18n: good.filter((r) => r.t18 != null).length,
  frontFAtTap: frac(good, (r) => r.frontF), fracF: mean(plates.map((p) => p.fracF)), endFrontF: frac(plates, (p) => p.endFrontF), tBackFMed: med(plates.map((p) => p.tBackF)), tBackFn: plates.filter((p) => p.tBackF != null).length, tLastBMed: med(plates.filter((p) => !p.fell).map((p) => p.tLastB)), tLastBMax: Math.max(...plates.filter((p) => !p.fell && p.tLastB != null).map((p) => p.tLastB), -1), swappedAtStop: plates.filter((p) => !p.fell && p.tLastB > 0).length, neverBack: plates.filter((p) => !p.fell && p.tLastB != null && !p.endFrontF).length,
  ranMean: mean(plates.map((p) => p.ran)),
  wounds: plates.reduce((s, p) => s + p.wounds, 0), sev: +plates.reduce((s, p) => s + p.sev, 0).toFixed(2), en: +plates.reduce((s, p) => s + p.en, 0).toFixed(0), platesHit: plates.filter((p) => p.wounds > 0).length, tW1Med: med(plates.map((p) => p.tW1)), hurtMe: plates.reduce((s, p) => s + p.hurtMe, 0),
  tap0: foeD != null ? (() => { const a = taps.filter((r) => r.k === 0 && r.ok); return { n: a.length, dfoeMed: med(a.map((r) => r.dfoe)), hit: a.filter((r) => r.tHit != null).length, tHitMed: med(a.map((r) => r.tHit)), sev: +a.reduce((q, r) => q + r.sevTap, 0).toFixed(2), dMinMed: med(a.map((r) => r.dMin)), tDMinMed: med(a.map((r) => r.tDMin)) }; })() : undefined,
  tapsHit: foeD != null ? taps.filter((r) => r.tHit != null).length : undefined, tHitMedAll: foeD != null ? med(taps.map((r) => r.tHit)) : undefined,
  eMovedMed: med(plates.map((p) => p.eMoved)), eDown: plates.filter((p) => p.eDown).length,
  hashes: args.hash ? createHash('sha1').update(plates.map((p) => p.hash).join(',')).digest('hex').slice(0, 12) : undefined,
}));
