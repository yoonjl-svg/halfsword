// probe2: 차례 · 틱 구멍 탐침 (재기만)
const [root] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
function run(label, plan, who = 'P') {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66 });
  const { player: P, enemy: E, world } = g;
  const rows = [];
  plan.forEach((ord, i) => {
    P.foe = E; E.foe = P;
    P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
    g.ai.update(DT);
    P.move.set(0, who.includes('P') ? -1 : 0); E.move.set(0, who.includes('E') ? -1 : 0);
    for (const c of ord) (c === 'P' ? P : E).step(DT);
    P.cacheState(); E.cacheState();
    const a = P.bodies.chest.translation(), b = E.bodies.chest.translation();
    const n = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / n, uz = (b.z - a.z) / n;
    const fp = P.bodies.chest.userForce(), fe = E.bodies.chest.userForce();
    rows.push(`${ord}:${(fp.x*ux+fp.z*uz).toFixed(0)}/${(fe.x*ux+fe.z*uz).toFixed(0)}`);
    world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(world, g.eventQueue);
  });
  console.log(label.padEnd(14), rows.join(' '), '| owedE', E._owedF?.length ?? 0, 'owedP', P._owedF?.length ?? 0);
}
const R = (o, k) => Array(k).fill(o);
run('PE back=P', R('PE', 5));
run('EP back=P', R('EP', 5));
run('PE back=E', R('PE', 4), 'E');
run('EP back=E', R('EP', 4), 'E');
run('PE back=PE', R('PE', 4), 'PE');
run('alt back=PE', ['PE','EP','PE','EP','PE'], 'PE');
run('skipP back=E', ['PE','E','PE','PE'], 'E');
run('skipP back=P', ['PE','E','PE','PE'], 'P');
run('skipE back=P', ['PE','P','PE','PE'], 'P');
run('onlyP back=P', R('P', 6), 'P');
run('onlyP200', R('P', 200), 'P');
