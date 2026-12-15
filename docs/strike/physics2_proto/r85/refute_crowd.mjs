// crowd: 셋 · 넷 판에서 가슴 힘 합 (재기만)
const [root] = process.argv.slice(2);
const { newMatch } = await import(`${root}/tools/sim/jelly_harness.mjs`);
const DT = 1 / 120;
function run(label, count, foes, plan, gap = 0.5, mateGap = 0.4) {
  const G = newMatch({ count, seed: 1, gap, mateGap, ai: [] });
  const F = G.fighters, world = G.world;
  const out = [];
  plan.forEach((ord) => {
    F.forEach((f, i) => { f.foe = F[foes[i]]; f.faceTarget = f.foe.bodies.pelvis.translation(); f.move.set(0, -1); });
    for (const i of ord) F[i].step(DT);
    for (const f of F) f.cacheState();
    let sx = 0, sz = 0; const per = [];
    for (const f of F) { const u = f.bodies.chest.userForce(); sx += u.x; sz += u.z; per.push(Math.hypot(u.x, u.z).toFixed(0)); }
    out.push(`${ord.join('')}:[${per.join(',')}]Σ${Math.hypot(sx, sz).toFixed(0)}`);
    world.step(G.eventQueue, G.combat.physicsHooks); G.combat.afterStep(world, G.eventQueue);
  });
  console.log(label.padEnd(16), out.join(' '), '| owed', F.map((f) => f._owedF?.length ?? 0).join(','));
}
console.log('names', newMatch({ count: 3, seed: 1, ai: [] }).fighters.map((f) => f.name).join(','));
const A = [0, 1, 2], R = (o, k) => Array(k).fill(o);
run('3 all', 3, [1, 0, 1], R(A, 4));
run('3 rev', 3, [1, 0, 1], R([2, 1, 0], 4));
run('3 skip0 once', 3, [1, 0, 1], [A, [1, 2], A, A]);
run('3 skip1 once', 3, [1, 0, 1], [A, [0, 2], A, A]);
run('3 foe swap', 3, [1, 0, 1], R(A, 2)); // placeholder
run('4 all', 4, [1, 0, 1, 0], R([0, 1, 2, 3], 4));
