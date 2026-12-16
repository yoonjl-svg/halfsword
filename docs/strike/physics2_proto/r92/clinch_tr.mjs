// (재기만) stamina_clinch.test.mjs 의 physicalClinch(false) 장면을 그대로 돌리며 0.1 s 마다 자취
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const { newRound, DT } = H;
const g = newRound({ weapon: 'longsword', seed: 7, gap: 1.6, sameLook: true });
const fs = [g.player, g.enemy]; g.ai.update = () => {};
fs[0].canShove = true; fs[1].canShove = false;
let phase = 'approach', releaseAt = null, pressAt = null, active = 0;
g.before = t => {
  if (t > 2 && phase === 'approach' && fs[0].foeDistance() < 0.7) { phase = 'release'; releaseAt = t; }
  if (phase === 'release' && t - releaseAt > 0.15) { phase = 'press'; pressAt = t; }
  if (phase === 'press' && (t - pressAt > 3)) phase = 'after';
  fs.forEach((f, i) => { const v = t < 2 ? 0 : phase === 'approach' ? 1 : phase === 'press' ? (i === 0 ? 1 : 0) : 0; f.move.set(0, v); f.stickX = 0; f.stickY = v;
    const off = f.handOffset, dx = 0.18 - off.x, dy = -0.28 - off.y; const k = Math.min(1, DT / Math.max(Math.hypot(dx, dy), 1e-9)); off.x += dx * k; off.y += dy * k; });
};
let dMin = 9;
for (let i = 0; i < 120 * 9 && fs.every(f => f.alive); i++) {
  const c0 = fs[0].stamina.spent.clinch; g.step(); if (fs[0].stamina.spent.clinch > c0) active++;
  const d = fs[0].foeDistance(); dMin = Math.min(dMin, d);
  if (i % 12 === 0 && g.t > 1.9) { const f = fs[0], r = f.aidRec ?? {}; const fx = (n) => (r[n]?.on ? Math.round(Math.hypot(r[n].fx, r[n].fz)) : 0);
    console.log(g.t.toFixed(2), phase, 'd', d.toFixed(2), 'barge', f.barge ? f.barge.phase : '-', 'end', f.bargeEnd ?? '-', 'armed', f.closeArmed ? 1 : 0, 'req', f.gait.req ? 1 : 0, 'st', f.state, fs[1].state, 'go', fx('firstStep'), 'br', fx('stopBrake'), 'clinch', f.stamina.clinching ? 1 : 0, 'act', active); }
}
console.log('active', active, 'dMin', dMin.toFixed(3), 'phase', phase);
