// shove_probe.mjs — 밀쳐내기(Fighter.shove)의 짝 힘이 world.step 바로 앞에 두 가슴에 남아 있는지 읽음 (재기만 · r84 shove 줄)
//  쓰기: node shove_probe.mjs <칸 뿌리> [스텝 수=3]
//  판: 긴칼 대 긴칼 · 씨앗 1 · 처음 사이(gap)를 좁혀 가슴 사이 0.55 ~ 0.75 m(닿음 몫 0 · 뒤로 당김 몫만)에 세움.
//  세 경우(누가 뒤로 당기나: P · E · 둘 다) × 두 스텝 차례(P → E · E → P) — 스텝 고리는 harness_m.mjs G.step 과 같은 차례를 손으로 돌림(차례만 바꿈).
//  읽는 값: world.step 바로 앞 rb.userForce()(강체에 쌓인 밖 힘)를 P → E 줄에 비춘 값(N) — P 가슴 − = 상대에게서 멀어지는 쪽 · E 가슴 + = 상대에게서 멀어지는 쪽.
const [root, nStr = '3'] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const out = [];
for (const order of ['PE', 'EP']) for (const who of ['P', 'E', 'PE']) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66 });
  const { player: P, enemy: E, world } = g;
  const rows = [];
  for (let i = 0; i < +nStr; i++) {
    P.foe = E; E.foe = P;
    P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
    g.ai.update(DT);
    P.move.set(0, who.includes('P') ? -1 : 0); E.move.set(0, who.includes('E') ? -1 : 0);
    const d = P.foeDistance();
    if (order === 'PE') { P.step(DT); E.step(DT); } else { E.step(DT); P.step(DT); }
    P.cacheState(); E.cacheState();
    const a = P.bodies.chest.translation(), b = E.bodies.chest.translation();
    const n = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / n, uz = (b.z - a.z) / n;
    const fp = P.bodies.chest.userForce(), fe = E.bodies.chest.userForce();
    rows.push({ i, d: +d.toFixed(3), P: +(fp.x * ux + fp.z * uz).toFixed(1), E: +(fe.x * ux + fe.z * uz).toFixed(1) });
    world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(world, g.eventQueue);
  }
  out.push({ order, back: who, rows });
  console.log(`차례 ${order === 'PE' ? 'P→E' : 'E→P'} · 뒤로 당김 ${who.padEnd(2)} | ` + rows.map((r) => `d=${r.d} P가슴 ${r.P} N · E가슴 ${r.E} N · 합 ${(r.P + r.E).toFixed(1)}`).join(' | '));
}
console.log(JSON.stringify(out));
