// 가슴 빠르기 견줌: world.step 뒤 P · E 가슴 linvel (차례 · 뒤로 당김별) — 칸끼리 같은지
const [root] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
for (const order of ['PE', 'EP']) for (const who of ['P', 'PE']) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66 });
  const { player: P, enemy: E, world } = g; const r = [];
  for (let i = 0; i < 30; i++) {
    P.foe = E; E.foe = P; P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
    g.ai.update(DT); P.move.set(0, who.includes('P') ? -1 : 0); E.move.set(0, who.includes('E') ? -1 : 0);
    if (order === 'PE') { P.step(DT); E.step(DT); } else { E.step(DT); P.step(DT); }
    P.cacheState(); E.cacheState();
    world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(world, g.eventQueue);
    if ([0, 1, 9, 29].includes(i)) { const a = P.bodies.chest.linvel(), b = E.bodies.chest.linvel(); r.push(`${i}:P${a.x.toFixed(4)},${a.z.toFixed(4)} E${b.x.toFixed(4)},${b.z.toFixed(4)}`); }
  }
  const a = P.bodies.pelvis.translation(), b = E.bodies.pelvis.translation();
  console.log(order, who.padEnd(2), r.join(' '), `| d30 ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(4)}`);
}
