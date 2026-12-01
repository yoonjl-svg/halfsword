// 재는 대본: fights12 와 같은 AI 대 AI 판(벽 · 씨앗 1~12 · 30 s · 기본 섞음) — 판마다 밀치기 · 누르기 · 묶임 · 칼 씨름 · 넘어짐 셈 (읽기만)
const root = process.argv[2]; const T = +(process.argv[3] ?? 30); const s0 = +(process.argv[4] ?? 1), s1 = +(process.argv[5] ?? 12);
const { newRound, DT, AI } = await import(root + '/tools/sim/jelly_harness.mjs');
const seedRand = (seed) => { let s = seed * 9301 + 49297; Math.random = () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const rows = [];
for (let seed = s0; seed <= s1; seed++) {
  seedRand(seed);
  const G = newRound({ walls: true, seed }); const P = G.player, E = G.enemy; P.skill.level = 0.7;
  G.ai2 = new AI(P, E, 'normal');
  const c = { seed, w: `${P.weapon?.name ?? P.weaponKey ?? '?'}/${E.weapon?.name ?? E.weaponKey ?? '?'}`, can: `${!!P.canShove}/${!!E.canShove}`, shove: 0, press: 0, held: 0, ring: 0, downs: 0, near1: 0 };
  const prevB = new Map(), prevS = new Map();
  c.aidNs = 0; c.aidSteps = 0; for (const f of [P, E]) { const o = f.aidPush?.bind(f); if (o) f.aidPush = function () { const pel = this.bodies.pelvis, pf = pel.addForce; pel.addForce = (v, w) => { c.aidNs += Math.hypot(v.x, v.z) * DT; c.aidSteps++; return pf.call(pel, v, w); }; try { o(); } finally { pel.addForce = pf; } }; }
  for (let i = 0; i < T / DT; i++) {
    G.step();
    for (const f of [P, E]) {
      const b = f.barge; const pb = prevB.get(f);
      if (b && b !== pb) c.shove++;
      if (b?.phase === 'press' && !(pb && pb.phase === 'press' && pb === b && prevB.get(f + 'p'))) { if (!prevB.get(f.index + 'p')) { c.press++; if (b.hold > 0) c.held++; } }
      prevB.set(f.index + 'p', b?.phase === 'press'); prevB.set(f, b);
      if (f.bargeEnd === 'ring' && prevS.get(f.index + 'r') !== f.shoves) { c.ring++; prevS.set(f.index + 'r', f.shoves); }
      if (prevS.get(f) === 'stand' && (f.state === 'down' || f.state === 'getup')) c.downs++; prevS.set(f, f.state);
    }
    if (P.alive && E.alive && P.foeDistance() <= 1.0) c.near1 += DT;
  }
  c.shovesField = `${P.shoves}/${E.shoves}`; c.near1 = +c.near1.toFixed(1); c.aidNs = +c.aidNs.toFixed(1);
  rows.push(c); console.log(JSON.stringify(c));
  G.world.free();
}
