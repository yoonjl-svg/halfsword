// p2: 셋이 한 몸을 민다 · 틱 안 foe 바꿈 (재기만)
const [root] = process.argv.slice(2);
const { newMatch } = await import(`${root}/tools/sim/jelly_harness.mjs`);
const DT = 1 / 120;
function run(label, count, foes, plan, swap) {
  const G = newMatch({ count, seed: 1, gap: 0.5, mateGap: 0.4, ai: [] });
  const F = G.fighters, world = G.world;
  const out = [];
  plan.forEach((ord) => {
    F.forEach((f, i) => { f.foe = F[foes[i]]; f.faceTarget = f.foe.bodies.pelvis.translation(); f.move.set(0, -1); });
    ord.forEach((i, k) => { F[i].step(DT); if (swap && k === 0) { F[i].foe = F[swap]; F[i].shove(); } });
    let sx = 0, sz = 0; const per = [];
    for (const f of F) { const u = f.bodies.chest.userForce(); sx += u.x; sz += u.z; per.push(Math.hypot(u.x, u.z).toFixed(0)); }
    out.push(`${ord.join('')}:[${per.join(',')}]Σ${Math.hypot(sx, sz).toFixed(0)}`);
    for (const f of F) f.cacheState();
    world.step(G.eventQueue, G.combat.physicsHooks); G.combat.afterStep(world, G.eventQueue);
  });
  console.log(label.padEnd(18), out.join(' '), '| owed', F.map((f) => f._owedF?.length ?? 0).join(','));
}
const R = (o, k) => Array(k).fill(o);
run('4 three->3 last', 4, [3, 3, 3, 0], R([0, 1, 2, 3], 3));
run('4 three->3 first', 4, [3, 3, 3, 0], R([3, 0, 1, 2], 3));
run('4 three->3 mid', 4, [3, 3, 3, 0], R([0, 3, 1, 2], 3));
run('3 swap foe midtick', 3, [1, 0, 1], R([0, 1, 2], 3), 2);
