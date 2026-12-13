// fight.mjs <root> <s0> <s1> <wP> <wE> [dur] — AI vs AI; P = Japanese body. step kinds, draw preemption, downs
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const root = resolve(process.argv[2]); const s0 = +process.argv[3], s1 = +process.argv[4];
const wP = process.argv[5] ?? 'uchigatana', wE = process.argv[6] ?? 'longsword', dur = +(process.argv[7] ?? 20);
const H = await import(pathToFileURL(join(root, 'tools/sim/harness_m.mjs')).href);
const tot = { kinds: {}, catchDuringDraw: 0, catchAfterReq: 0, catchInStance: 0, downs: 0, deadP: 0, deadE: 0, drawSteps: 0, reqSteps: 0, iaiT: 0 };
for (let seed = s0; seed <= s1; seed++) {
  const G = H.newRound({ walls: true, seed, weapon: wP, weapon2: wE, AI2Class: H.AI });
  const P = G.player, E = G.enemy, g = P.gait;
  const prevSt = { F: true, B: true }; let prev = 'stand', lastReqTD = -9, lastTDk = null;
  for (let i = 0; i < dur / H.DT; i++) {
    const dp = g.drawPending; const ss = P.secretStance;
    G.step();
    if (prev === 'stand' && (P.state === 'down' || P.state === 'getup')) tot.downs++;
    prev = P.state;
    if (P._stance?.key === 'iai') tot.iaiT += H.DT;
    for (const k of ['F', 'B']) {
      const l = g.legs[k];
      if (prevSt[k] && !l.stance) {
        tot.kinds[l.kind] = (tot.kinds[l.kind] ?? 0) + 1;
        if (l.kind === 'catch') { if (dp) tot.catchDuringDraw++; if (G.t - lastReqTD < 0.6) tot.catchAfterReq++; if (ss) tot.catchInStance++; }
      }
      if (!prevSt[k] && l.stance && (l.kind === 'req' || l.kind === 'gather')) { lastReqTD = G.t; tot.reqSteps++; }
      if (!prevSt[k] && l.stance && l.kind === 'draw') tot.drawSteps++;
      prevSt[k] = l.stance;
    }
  }
  if (P.state === 'dead') tot.deadP++; if (E.state === 'dead') tot.deadE++;
  try { G.world.free(); } catch { /* */ }
}
console.log(JSON.stringify({ root: root.slice(-4), rm: (await import(pathToFileURL(join(root, 'src/schools.js')).href)).JAPANESE_GAIT.reachMax, wP, wE, seeds: s1 - s0 + 1, dur, ...tot, iaiT: +tot.iaiT.toFixed(1) }));
