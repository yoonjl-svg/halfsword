// m1.mjs — 박찬 걸음 재기 (r64 · 재기만): 파고들기(de_dig_feel digRun 장면 · 롱소드) 1 m 에 닿는 때 · 뒤 박차기(burst_whiff ⑧ 장면 꼴) 0.5 s 물러난 거리 · 골반 최고 빠르기
//  node m1.mjs <나무> [씨앗 1-4]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]); const [s0, s1] = (process.argv[3] ?? '1-4').split('-').map(Number);
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { digRun } = await imp('tools/sim/de_dig_feel.mjs');
const DT = H.DT, { ARENA } = H.CONFIG;
const wrapAid = (P) => { const A = { Ns: 0, pk: 0, n: 0 }; const o = P.aidPush?.bind(P); if (o) P.aidPush = function () { const pel = this.bodies.pelvis, pf = pel.addForce; pel.addForce = (v, w) => { const h = Math.hypot(v.x, v.z); A.Ns += h * DT; A.pk = Math.max(A.pk, h); A.n++; return pf.call(pel, v, w); }; try { o(); } finally { pel.addForce = pf; } }; return A; };
const out = { dig: [], walk: [], back: [] };
for (let seed = s0; seed <= s1; seed++) {
  for (const mode of ['dig', 'walk']) { const r = digRun({ mode, gap: 2.6, dur: 1.6, seed }); out[mode].push({ seed, t10: r.t10, dx06: r.dx06, dx10: r.dx10, fell: r.fell, kSteps: r.steps.filter((s) => s.fastK > 1).length }); }
  // 뒤 박차기: 서 있다가 스틱 곧장 뒤 (상대는 쉬는 과녁)
  const G = H.newRound({ seed, walls: true, weapon: 'longsword', weapon2: 'longsword', gap: 1.6 });
  G.ai.update = () => {};
  while (G.t < ARENA.startHold + 0.1) G.step();
  const X = G.player, g = X.gait; X.move.set(0, 0);
  for (let i = 0; i < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); i++) G.step();
  const A = wrapAid(X);
  const p0 = X.bodies.pelvis.translation(), q = X.bodies.pelvis.rotation();
  const fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y), fl = Math.hypot(fx, fz);
  let fired = null, vPk = 0, dx05 = null, fell = null, slip = [];
  for (let i = 0; i < Math.round(2 / DT); i++) {
    X.move.set(0, -1); X.stickX = 0; X.stickY = -1; G.step();
    const t = (i + 1) * DT, v = X.bodies.pelvis.linvel(), vb = -(v.x * fx + v.z * fz) / fl;
    if (fired == null && g.fastK > 1) fired = +t.toFixed(3);
    if (t <= 0.5 + 1e-9) vPk = Math.max(vPk, vb);
    if (dx05 == null && t >= 0.5 - 1e-9) { const p = X.bodies.pelvis.translation(); dx05 = +(-((p.x - p0.x) * fx + (p.z - p0.z) * fz) / fl).toFixed(3); }
    if (t <= 1) for (const k of ['F', 'B']) { const l = g.legs[k]; if (l.stance && l.tLand > 0.03) { const fv = X.bodies['foot' + k].linvel(); slip.push(Math.hypot(fv.x, fv.z)); } }
    if (fell == null && X.state !== 'stand') fell = +t.toFixed(2);
  }
  slip.sort((a, b) => a - b);
  out.back.push({ seed, fired, dx05, vPk: +vPk.toFixed(2), fell, aidNs: +A.Ns.toFixed(1), aidPk: +A.pk.toFixed(0), slipMean: slip.length ? +(slip.reduce((a, b) => a + b, 0) / slip.length).toFixed(3) : null, slip95: slip.length ? +slip[Math.floor(slip.length * 0.95)].toFixed(3) : null });
  G.world.free();
}
console.log(JSON.stringify({ root: ROOT, ...out }));
