// 뛰기 장면 한 판을 0.1 s 마다 찍음 (디버그)
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]); const scene = process.argv[3] ?? 'run';
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const G = H.newRound({ walls: false, weapon: 'longsword', weapon2: 'longsword', seed: 100, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
G.park(); const P = G.player, g = P.gait;
for (let i = 0; i < 2 / H.DT; i++) { P.move.set(0, 0); P.runReach = 0; G.step(); }
if (P.stamina) P.stamina.value = 100;
let F = 0; const o = P.aidPush?.bind(P); if (o) P.aidPush = function () { const pf = this.bodies.pelvis.addForce; this.bodies.pelvis.addForce = (v, w) => { F = Math.hypot(v.x, v.z); return pf.call(this.bodies.pelvis, v, w); }; try { o(); } finally { this.bodies.pelvis.addForce = pf; } };
for (let i = 0; i < 4 / H.DT; i++) { F = 0; P.move.set(0, 1); P.stickX = 0; P.stickY = 1; P.runReach = scene === 'run' ? 1 : 0; G.step();
  if (i % 6 === 0) { const v = P.comVel; console.log((i * H.DT).toFixed(2), P.state, 'v', Math.hypot(v.x, v.z).toFixed(2), 'fK', g.fastK.toFixed(2), 'kick', g.kickNow(), 'brk', !!g.burstBrake, 'run', P.run?.on, P.run?.fast, 'vb', (P.run?.vb ?? 0).toFixed(2), 'aim', g.aimV ? Math.hypot(g.aimV.x, g.aimV.z).toFixed(2) : '-', 'on', P.aidPushOn, 'F', F.toFixed(0), 'st', g.legs.F.stance, g.legs.B.stance); }
  if (P.state !== 'stand') { console.log('fell', (i * H.DT).toFixed(2)); break; } }
