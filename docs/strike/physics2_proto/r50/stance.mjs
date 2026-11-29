// 서 있기 5 s · 10 s 뒤 앞뒤 자세 길이 (재기만 · 긴칼 · 레이피어): node stance.mjs <칸>
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const out = [];
for (const w of ['longsword', 'rapier']) {
  const G = H.newRound({ walls: false, seed: 7, weapon: w, weapon2: 'longsword', gap: 20 });
  G.ai.update = () => G.enemy.move.set(0, 0);
  const P = G.player, L = () => { const g = P.gait, h = P.heading, fx = Math.cos(h), fz = -Math.sin(h); return Math.abs((g.legs.F.plant.x - g.legs.B.plant.x) * fx + (g.legs.F.plant.z - g.legs.B.plant.z) * fz).toFixed(3); };
  const r = [];
  for (let i = 1; i <= Math.round(10 / H.DT); i++) { P.move.set(0, 0); G.step(); if (i === Math.round(5 / H.DT) || i === Math.round(10 / H.DT)) r.push(L()); }
  out.push(`${w} ${r.join('/')} ${P.state}`); G.world.free();
}
console.log(ROOT.split('/').pop(), out.join(' · '));
