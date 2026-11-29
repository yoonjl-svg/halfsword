// 긴칼 들고 60 s 서기: 칼 · 손 높이와 팔꿈치 각이 처지는지
import url from 'node:url'; import path from 'node:path';
const [C, w = 'longsword'] = process.argv.slice(2);
const H = await import(url.pathToFileURL(path.join(C, 'tools/sim/harness_m.mjs')).href);
const G = H.newRound({ walls: false, weapon: w, seed: 1 }); const P = G.player, DT = G.world.timestep;
const ang = (a, b) => { const qa = a.rotation(), qb = b.rotation(); const d = Math.abs(qa.x * qb.x + qa.y * qb.y + qa.z * qb.z + qa.w * qb.w); return +(2 * Math.acos(Math.min(1, d)) * 57.3).toFixed(1); };
const out = [];
for (let i = 1; i <= Math.round(60 / DT); i++) {
  P.move?.set?.(0, 0); G.step();
  if ([240, 1200, 3600, 7200].includes(i)) out.push({ t: +(i * DT).toFixed(0), swordY: +P.sword.translation().y.toFixed(3), farmSY: +P.bodies.farmS.translation().y.toFixed(3), farmOY: +P.bodies.farmO.translation().y.toFixed(3), elbowS: ang(P.bodies.uarmS, P.bodies.farmS), elbowO: ang(P.bodies.uarmO, P.bodies.farmO), headY: +P.bodies.head.translation().y.toFixed(3), state: P.state });
}
console.log(JSON.stringify(out));
