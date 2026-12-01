// ledger_chk.mjs — 건 미는 힘의 합 = 정직 심판(honesty 갈래 aidPush)이 센 합 = 도움 장부 꼴(driveAid 안에서 골반에 건 수평 힘) 인가 (r64 · 재기만)
//  node ledger_chk.mjs <나무>  — 장면: 사람 몸 뛰기 4 s (처음 두 걸음은 파고들기) · 뒤 박차기 1 s
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]);
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const Hon = await imp('tools/sim/honesty64.mjs');
const DT = H.DT;
for (const [scene, mv, secs, wpn] of [['run', 1, 4, 'longsword'], ['run', 1, 4, 'rapier'], ['back', -1, 1, 'longsword']]) {
  const G = H.newRound({ walls: false, weapon: wpn, seed: 7, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.park(); const P = G.player;
  for (let i = 0; i < 3 / DT; i++) { P.move.set(0, 0); G.step(); }
  if (P.stamina) P.stamina.value = 100;
  // 도움 장부 꼴: driveAid 안에서 골반 addForce 의 수평 몫 (aid_ledger.mjs 의 watch 와 같은 자리)
  const led = { Ns: 0, pk: 0 }; const pel = P.bodies.pelvis, oF = pel.addForce, oD = P.driveAid; let inside = false;
  pel.addForce = function (v, w) { if (inside) { const h = Math.hypot(v.x, v.z); led.Ns += h * DT; led.pk = Math.max(led.pk, h); } return oF.call(this, v, w); };
  P.driveAid = function (...a) { inside = true; try { return oD.apply(this, a); } finally { inside = false; } };
  // 건 힘 그 자체: aidPush 가 부른 addForce
  const mine = { Ns: 0, pk: 0, n: 0 }; const oA = P.aidPush;
  P.aidPush = function () { const f0 = pel.addForce; pel.addForce = function (v, w) { const h = Math.hypot(v.x, v.z); mine.Ns += h * DT; mine.pk = Math.max(mine.pk, h); mine.n++; return f0.call(this, v, w); }; try { return oA.call(this); } finally { pel.addForce = f0; } };
  const L = Hon.attach(G.world, Object.entries(P.bodies).concat([['sword', P.sword]]).filter(([, b], i, a) => b && a.findIndex(([, c]) => c && c.handle === b.handle) === i), { fighter: P });
  Hon.hook(G, [L]);
  for (let i = 0; i < secs / DT; i++) { P.move.set(0, mv); P.stickX = 0; P.stickY = mv; P.runReach = scene === 'run' ? 1 : 0; G.step(); }
  const S = L.summary();
  console.log(JSON.stringify({ scene, wpn, applied: { Ns: +mine.Ns.toFixed(2), pk: +mine.pk.toFixed(1), steps: mine.n }, judge: { Ns: +S.aidPush.Ns.toFixed(2), pk: +S.aidPush.peakN.toFixed(1), steps: S.aidPush.steps, shareAll: +(100 * S.aidPush.shareAll).toFixed(2), forceShare: +(100 * S.forceShare).toFixed(2) }, ledger: { Ns: +led.Ns.toFixed(2), pk: +led.pk.toFixed(1) }, state: P.state }));
  G.world.free();
}
