// p1.mjs — 미는 도움 반박 재기 (r64 chk · 재기만). node p1.mjs <나무> <장면> <씨앗> [무기] [--hon]
//  장면: fight(AI 대 AI 20 s) · run_stop · run_atk · dig_hit · back_stand · hurt_run · dig · back · run
//  건 힘을 따로 셈: 골반 addForce 를 몸마다 감싸 aidPush 안에서 건 수평 힘만 · 스텝마다 상태 갈래로 나눔.
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]), scene = process.argv[3], seed = +process.argv[4], weapon = process.argv[5] && !process.argv[5].startsWith('--') ? process.argv[5] : 'longsword';
const HON = process.argv.includes('--hon');
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs');
const DT = H.DT, { ARENA, AID } = H.CONFIG;
const human = scene !== 'fight';
const G = H.newRound({ seed, walls: scene === 'fight', weapon, weapon2: scene === 'fight' ? weapon : 'longsword', gap: scene === 'dig_hit' ? 1.6 : undefined, AI2Class: scene === 'fight' ? H.AI : undefined, onFighter(f) { if (f.index === 0 && human) f.humanInput = true; } });
const FS = scene === 'fight' ? [G.player, G.enemy] : [G.player];
if (scene !== 'fight' && scene !== 'dig_hit') G.park();
if (scene === 'dig_hit') G.ai.update = () => {};
const mass = (f) => { let m = 0; const seen = new Set(); for (const b of Object.values(f.bodies)) if (b && !seen.has(b.handle)) { seen.add(b.handle); m += b.mass(); } return m; };
const rec = FS.map((f) => {
  const R = { M: mass(f), cap: (AID.pushMax ?? 0) * mass(f) * 9.81, by: {}, peak: 0, Ns: 0, steps: 0, inPush: false, cur: 0, ledNs: 0, inAid: false };
  const pel = f.bodies.pelvis, oF = pel.addForce;
  pel.addForce = function (v, w) { const h = Math.hypot(v.x, v.z); if (R.inPush) R.cur += h; if (R.inAid) R.ledNs += h * DT; return oF.call(this, v, w); };
  if (f.aidPush) { const oA = f.aidPush; f.aidPush = function () { R.inPush = true; try { return oA.call(this); } finally { R.inPush = false; } }; }
  const oD = f.driveAid; f.driveAid = function (...a) { R.inAid = true; try { return oD.apply(this, a); } finally { R.inAid = false; } };
  return R;
});
const cat = (f) => {
  if (f.state !== 'stand') return f.state;
  const sk = f.skill, g = f.gait;
  if (sk?.swinging || sk?.tap || sk?.lunge > 0 || f.stamina?.attacking) return 'attack';
  if (f.barge) return 'barge';
  if (g?.fastK > 1 && g.kickNow?.()) return 'kick';
  if (f.run?.on) return 'run';
  if (g?.walking) return 'walk';
  return 'still';
};
let L = null;
if (HON) { const Hon = await imp('tools/sim/honesty64.mjs'); const P = G.player; L = Hon.attach(G.world, Object.entries(P.bodies).concat([['sword', P.sword]]).filter(([, b], i, a) => b && a.findIndex(([, c]) => c && c.handle === b.handle) === i), { fighter: P }); Hon.hook(G, [L]); }
// 끌림 재기 (사람 몸): 디딘 발 미끄럼 · 디딘 발 있는 몫 · 미는 힘 충격 ÷ 몸 운동량
const P = G.player; const D = { slip: [], stanceN: 0, n: 0, pushImp: 0, mom0: null, dir: null, ev: {} };
const fwdOf = () => { const q = P.bodies.pelvis.rotation(); const fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y), l = Math.hypot(fx, fz) || 1; return { x: fx / l, z: fz / l }; };
let fellAt = null, endState = null, stepI = 0;
const stepOnce = (watch) => {
  for (const R of rec) R.cur = 0;
  G.step(); stepI++;
  FS.forEach((f, i) => { const R = rec[i]; const c = cat(f); const b = (R.by[c] ||= { Ns: 0, steps: 0, pk: 0, n: 0 }); b.n++; if (R.cur > 1e-6) { b.Ns += R.cur * DT; b.steps++; b.pk = Math.max(b.pk, R.cur); R.Ns += R.cur * DT; R.steps++; R.peak = Math.max(R.peak, R.cur); } });
  if (watch && D.dir) {
    const g = P.gait; D.n++;
    let any = false; for (const k of ['F', 'B']) { const l = g.legs[k]; if (l.stance) any = true; if (l.stance && l.tLand > 0.03) { const fv = P.bodies['foot' + k].linvel(); D.slip.push(Math.hypot(fv.x, fv.z)); } }
    if (any) D.stanceN++;
    D.pushImp += rec[0].cur * DT; // (수평 크기 — 방향은 거의 가는 쪽)
  }
  if (fellAt == null && P.state !== 'stand' && P.state !== 'dead') { fellAt = +(stepI * DT).toFixed(2); out.fellState = P.state; }
  if (watch && out.fired == null && P.gait.fastK > 1) out.fired = +(stepI * DT).toFixed(3);
};
const stick = (x, y, r = 0) => { P.move.set(x, y); P.stickX = x; P.stickY = y; P.runReach = r; };
const comV = () => P.comVel ?? P.bodies.pelvis.linvel();
const settle = () => { const v = seed % 8, n = Math.round((2.5 + 0.11 * v) / DT), at = n - Math.round(0.5 / DT); for (let i = 0; i < n; i++) { stick(0, 0); if (i === at && seed >= 100) { const f = fwdOf(), a = v * 2.39996, c = Math.cos(a), s = Math.sin(a); P.bodies.chest.applyImpulse({ x: (f.x * c - f.z * s) * 6, y: 0, z: (f.z * c + f.x * s) * 6 }, true); } stepOnce(false); } out.startFeet = +P.gait.legs.F.stance + +P.gait.legs.B.stance; out.startWalking = !!P.gait.walking; if (P.stamina) P.stamina.value = 100; };
const startWatch = (dirSign) => { const f = fwdOf(); D.dir = { x: f.x * dirSign, z: f.z * dirSign }; D.p0 = P.bodies.pelvis.translation(); stepI = 0; fellAt = null; };
const along = () => { const v = comV(); return v.x * D.dir.x + v.z * D.dir.z; };
const out = { scene, seed, weapon, root: ROOT.split('/').slice(-1)[0] };
if (scene === 'fight') {
  for (let i = 0; i < Math.round(20 / DT); i++) stepOnce(false);
  out.falls = FS.map((f) => f.state);
} else {
  settle();
  if (scene === 'run' || scene === 'run_stop' || scene === 'run_atk' || scene === 'hurt_run') {
    if (scene === 'hurt_run') { P.limbs.legF = 0.3; }
    startWatch(1); let top = 0;
    const T1 = scene === 'run' || scene === 'hurt_run' ? 6 : 3;
    for (let i = 0; i < Math.round(T1 / DT); i++) { stick(0, 1, 1); stepOnce(true); top = Math.max(top, along()); }
    out.top = +top.toFixed(2); out.vEnd = +along().toFixed(2); out.runOn = !!P.run?.on;
    if (scene === 'run_stop') { const D0 = rec[0].Ns; for (let i = 0; i < Math.round(3 / DT); i++) { stick(0, 0); stepOnce(true); } out.afterNs = +(rec[0].Ns - D0).toFixed(1); out.vStop = +along().toFixed(2); }
    if (scene === 'run_atk') { const D0 = rec[0].Ns; let sw = 0; for (let i = 0; i < Math.round(3 / DT); i++) { stick(0, 1, 1); if (i < 12) { P.handOffset.x += (i < 6 ? 0.06 : -0.06); P.inputActive = true; P.handHeld = true; } else { P.inputActive = false; } stepOnce(true); if (P.skill.swinging) sw++; } out.swingSteps = sw; out.afterNs = +(rec[0].Ns - D0).toFixed(1); }
  } else if (scene === 'dig' || scene === 'dig_hit') {
    startWatch(1); let t10 = null; const T1 = scene === 'dig' ? 1.6 : 4; let bar = 0;
    for (let i = 0; i < Math.round(T1 / DT); i++) { stick(0, 1); stepOnce(true); const p = P.bodies.pelvis.translation(); const d = (p.x - D.p0.x) * D.dir.x + (p.z - D.p0.z) * D.dir.z; if (t10 == null && d >= 1) t10 = +((i + 1) * DT).toFixed(3); if (Math.abs((i + 1) * DT - 1) < DT / 2) out.d1 = +d.toFixed(2); if (Math.abs((i + 1) * DT - 0.5) < DT / 2) out.mom05 = { pushImp: +D.pushImp.toFixed(1), Mv: +(rec[0].M * along()).toFixed(1) }; if (P.barge) bar++; if (Math.abs((i + 1) * DT - 1) < DT / 2) out.mom10 = { pushImp: +D.pushImp.toFixed(1), Mv: +(rec[0].M * along()).toFixed(1) }; }
    out.t10 = t10; out.bargeSteps = bar; out.shoves = P.shoveN ?? P.bargeN ?? null; out.foe = G.enemy.state;
  } else if (scene === 'back' || scene === 'back_stand') {
    startWatch(-1); let dx05 = null, vPk = 0;
    for (let i = 0; i < Math.round(1.5 / DT); i++) { stick(0, -1); stepOnce(true); const t = (i + 1) * DT; if (t <= 0.5) vPk = Math.max(vPk, along()); if (dx05 == null && t >= 0.5 - 1e-9) { const p = P.bodies.pelvis.translation(); dx05 = +((p.x - D.p0.x) * D.dir.x + (p.z - D.p0.z) * D.dir.z).toFixed(3); out.mom05 = { pushImp: +D.pushImp.toFixed(1), Mv: +(rec[0].M * along()).toFixed(1) }; } }
    out.dx05 = dx05; out.vPk = +vPk.toFixed(2);
    if (scene === 'back_stand') { for (let i = 0; i < Math.round(3 / DT); i++) { stick(0, 0); stepOnce(false); } out.vRest = +Math.hypot(comV().x, comV().z).toFixed(2); out.walking = !!P.gait.walking; }
  }
  out.fellAt = fellAt; out.endState = P.state;
  D.slip.sort((a, b) => a - b);
  out.slip = D.slip.length ? { mean: +(D.slip.reduce((a, b) => a + b, 0) / D.slip.length).toFixed(2), p95: +D.slip[Math.floor(D.slip.length * 0.95)].toFixed(2) } : null;
  out.stanceShare = D.n ? +(D.stanceN / D.n).toFixed(2) : null;
}
out.push = rec.map((R) => ({ cap: +R.cap.toFixed(1), peak: +R.peak.toFixed(1), Ns: +R.Ns.toFixed(2), led: +R.ledNs.toFixed(2), steps: R.steps, by: Object.fromEntries(Object.entries(R.by).map(([k, b]) => [k, { n: b.n, Ns: +b.Ns.toFixed(2), steps: b.steps, pk: +b.pk.toFixed(0) }])) }));
if (L) { const S = L.summary(); const c = S.cats || {}; out.judge = { Ns: +(S.aidPush?.Ns ?? 0).toFixed(2), pk: +(S.aidPush?.peakN ?? 0).toFixed(1), steps: S.aidPush?.steps ?? 0, forceShare: +(100 * S.forceShare).toFixed(2), pushShareAll: +(100 * (S.aidPush?.shareAll ?? 0)).toFixed(2), workShare: +(100 * S.workShare).toFixed(2), pushWpos: +(c.aidPush?.Wpos ?? 0).toFixed(1), insideWpos: +(c.inside?.Wpos ?? 0).toFixed(1), musWpos: +(c.musclePair?.Wpos ?? 0).toFixed(1), outW: Object.fromEntries(['support', 'push', 'aid', 'aidPush', 'write', 'unpaired', 'damp'].map((k) => [k, +(c[k]?.Wpos ?? 0).toFixed(1)])) }; }
console.log(JSON.stringify(out));
G.world.free();
