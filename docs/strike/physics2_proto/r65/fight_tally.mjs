// 선임의 재기 — AI 대 AI 싸움(fights12 와 같은 판 · 벽 · 30 s · 기본 섞음)에서 판마다: 난 상처 수 · 상처 세기 합 · 죽음과 그 시간 · 넘어짐 · 첫 상처 시간 · 1.5 m 안에 있은 시간 (읽기만)
//  node fight_tally.mjs <칸> <첫 씨앗> <끝 씨앗>
const root = process.argv[2]; const s0 = +process.argv[3], s1 = +process.argv[4];
const { newRound, DT, AI } = await import(root + '/tools/sim/jelly_harness.mjs');
const seedRand = (seed) => { let s = seed * 9301 + 49297; Math.random = () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
for (let seed = s0; seed <= s1; seed++) {
  seedRand(seed);
  const G = newRound({ walls: true, seed }); const P = G.player, E = G.enemy; P.skill.level = 0.7;
  G.ai2 = new AI(P, E, 'normal');
  const hits = []; G.combat.hooks.onWound = (att, vic, r) => hits.push({ t: G.t, type: r.type, sev: r.severity || 0 });
  let downs = 0, near = 0, tDead = null; const prev = new Map();
  for (let i = 0; i < 30 / DT; i++) {
    G.step();
    for (const f of [P, E]) { if (prev.get(f) === 'stand' && (f.state === 'down' || f.state === 'getup')) downs++; prev.set(f, f.state); }
    if (tDead == null && (P.state === 'dead' || E.state === 'dead')) tDead = +G.t.toFixed(2);
    if (P.alive && E.alive && P.foeDistance() <= 1.5) near += DT;
  }
  const op = hits.filter(h => h.type !== 'blunt' && h.sev > 0);
  console.log(JSON.stringify({ seed, dead: tDead != null, tDead, downs, wounds: op.length, sev: +op.reduce((a, h) => a + h.sev, 0).toFixed(2), blunt: hits.length - op.length, tFirst: op.length ? +op[0].t.toFixed(2) : null, near: +near.toFixed(1) }));
  G.world.free();
}
