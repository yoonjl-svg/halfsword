// p1: 차례 E→P 전체 판 해시 · 같은 씨앗 두 번 · 두 번 밟기 · 멈춤(세계 스텝 없음) 힘 셈
import { createHash } from 'node:crypto';
const [root, mode] = process.argv.slice(2);
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
function hashRun(order, seed, ticks) {
  const g = newRound({ weapon: 'longsword', seed, gap: +(process.env.GAP||0.6), AI2Class: AI });
  const { player: P, enemy: E, world } = g;
  const h = createHash('sha1');
  let shoveTicks = 0;
  for (let i = 0; i < ticks; i++) {
    P.foe = E; E.foe = P;
    P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
    g.ai.update(DT); g.ai2.update(DT);
    for (const c of order) (c === 'P' ? P : E).step(DT);
    const fe = E.bodies.chest.userForce(); if (Math.abs(fe.x) + Math.abs(fe.z) > 1e-9) shoveTicks++;
    P.cacheState(); E.cacheState();
    world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(world, g.eventQueue);
    for (const f of [P, E]) for (const { rb } of f.meshes) { const t = rb.translation(); h.update(`${t.x},${t.y},${t.z};`); }
  }
  return `shoveTicks ${shoveTicks} ${h.digest('hex').slice(0, 12)} state ${P.state}/${E.state} alive ${P.alive}/${E.alive} wounds ${g.wounds.length} stepN ${world._stepN}`;
}
if (mode === 'hash') {
  console.log('EP s3 ', hashRun('EP', 3, 1200));
  console.log('EP s7 ', hashRun('EP', 7, 1200));
  console.log('PE s3 ', hashRun('PE', 3, 1200));
  console.log('PE s3b', hashRun('PE', 3, 1200));
  console.log('E  s3 ', hashRun('E', 3, 600));
}
if (mode === 'force') {
  // 두 번 밟기 · 멈춤
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, gap: 0.66 });
  const { player: P, enemy: E, world } = g;
  const prep = () => { P.foe = E; E.foe = P; P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation(); g.ai.update(DT); P.move.set(0, -1); E.move.set(0, 0); };
  const rd = (lbl) => { const a = P.bodies.chest.translation(), b = E.bodies.chest.translation(); const n = Math.hypot(b.x-a.x,b.z-a.z)||1, ux=(b.x-a.x)/n, uz=(b.z-a.z)/n; const fp=P.bodies.chest.userForce(), fe=E.bodies.chest.userForce(); console.log(lbl.padEnd(22), (fp.x*ux+fp.z*uz).toFixed(0), '/', (fe.x*ux+fe.z*uz).toFixed(0), 'owedE', E._owedF?.length ?? 0, 'owedN', E._owedN, 'tick', world._stepN|0); };
  const ws = () => { P.cacheState(); E.cacheState(); world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(world, g.eventQueue); };
  prep(); P.step(DT); E.step(DT); rd('PE normal'); ws();
  prep(); P.step(DT); P.step(DT); E.step(DT); rd('PPE (P twice)'); ws();
  prep(); P.step(DT); E.step(DT); E.step(DT); rd('PEE (E twice)'); ws();
  prep(); P.step(DT); E.step(DT); P.step(DT); E.step(DT); rd('PEPE no wstep'); ws();
  prep(); P.step(DT); E.step(DT); rd('pause1 PE'); prep(); P.step(DT); E.step(DT); rd('pause2 PE (no ws)'); prep(); P.step(DT); E.step(DT); rd('pause3 PE (no ws)'); ws();
  prep(); P.step(DT); rd('P only, then ws'); ws(); prep(); E.step(DT); rd('next tick E only'); ws();
  prep(); P.step(DT); P.shove(); E.step(DT); rd('P + extra shove()'); ws();
  prep(); P.step(DT); E.step(DT); E.shove(); rd('PE + E.shove() outside'); ws();
  prep(); P.step(DT); E.step(DT); P.shove(); rd('PE + P.shove() outside'); ws();
}
