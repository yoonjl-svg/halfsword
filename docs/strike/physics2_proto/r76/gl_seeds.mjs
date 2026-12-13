// gl_seeds.mjs — guard_line '읽는 쪽 (사람 상대)' 장면을 씨앗마다: node gl_seeds.mjs <뿌리> [씨앗들]
const root = process.argv[2];
const seeds = (process.argv[3] ?? '1,2,3,4,5,6,7,8').split(',').map(Number);
const { newRound } = await import(`${root}/tools/sim/harness_m.mjs`);
const { G } = await import(`${root}/src/ai_techniques.js`);
const { readGuard } = await import(`${root}/src/guard_line.js`);
function walk(seed, pad, tmax = 9) {
  const G0 = newRound({ seed, walls: true, weapon: 'longsword', weapon2: 'longsword', persona: { proficiency: 6 } });
  const P = G0.player, ai = G0.ai; ai.mind = null; ai.level = { ...ai.level, read: 1 };
  const got = []; const go = ai.anticGo.bind(ai);
  ai.anticGo = (s, line) => { if (line) got.push({ line, t: G0.t, seen: readGuard ? readGuard(P, s) : null }); return go(s, line); };
  G0.before = (t) => { P.handOffset.set(pad[0], pad[1]); P.move.set(0, t > 1.2 ? 0.35 : 0); P.stickY = P.move.y; };
  let cover = null, hand = null;
  while (G0.t < tmax && !got.length) G0.step();
  if (got.length) { for (let i = 0; i < 3; i++) G0.step(); cover = { mode: ai.mode, pre: ai.icpPre, glCover: ai.glCover, defLine: ai.defLine }; hand = [ai.hand.x, ai.hand.y]; }
  const r = { got, cover, hand, parry: ai.school.parry, stats: ai.stats.gl };
  G0.world.free(); return r;
}
for (const [name, pad] of [['tagR', G.tagR], ['pflugR', G.pflugR], ['밖', [0.32, -0.02]]]) for (const seed of seeds) {
  const r = walk(seed, pad);
  const g = r.got[0];
  console.log(`${name} 씨앗 ${seed}: ${g ? `읽기 ${g.line} @${g.t.toFixed(2)} 본 자세 ${g.seen?.guard} · 덮음 ${JSON.stringify(r.cover)} · 손 ${r.hand?.map(v => v.toFixed(2))} (막기 자리 ${JSON.stringify(r.parry?.[g.line])})` : `읽기 없음 ${JSON.stringify(r.stats ?? {})}`}`);
}
