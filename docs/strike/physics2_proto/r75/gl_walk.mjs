// gl_walk.mjs — 사람이 자세를 든 채 걸어 들어올 때 AI 가 줄을 읽는 때 (guard_line 시험의 장면 · 재기만): node gl_walk.mjs <뿌리>
const root = process.argv[2];
const { newRound } = await import(`${root}/tools/sim/harness_m.mjs`);
const { G } = await import(`${root}/src/ai_techniques.js`);
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
for (const [name, pad, stick] of [['tagR', G.tagR, 0.35], ['pflugR', G.pflugR, 0.35], ['pflugR', G.pflugR, 0.5], ['pflugR', G.pflugR, 0.25], ['pflugL', G.pflugL ?? G.pflugR, 0.35]]) for (const seed of [2, 3, 4]) {
  const G0 = newRound({ seed, walls: true, weapon: 'longsword', weapon2: 'longsword', persona: { proficiency: 6 } });
  const P = G0.player, E = G0.enemy, ai = G0.ai; ai.mind = null; ai.level = { ...ai.level, read: 1 };
  const got = []; const go = ai.anticGo.bind(ai);
  ai.anticGo = (s, line) => { if (line) got.push({ line, t: +G0.t.toFixed(2), gap: +cg(P, E).toFixed(2) }); return go(s, line); };
  G0.before = (t) => { P.handOffset.set(pad[0], pad[1]); P.move.set(0, t > 1.2 ? stick : 0); P.stickY = P.move.y; };
  const g0 = cg(P, E); let gmin = 9, tmin = 0, fell = false; const modes = new Set();
  while (G0.t < 20 && !got.length) { G0.step(); const d = cg(P, E); if (d < gmin) { gmin = d; tmin = G0.t; } if (P.state !== 'stand') fell = true; modes.add(ai.mode); }
  console.log(`${name} · 스틱 ${stick} · 씨앗 ${seed}: 처음 가슴 사이 ${g0.toFixed(2)} · 읽기 ${got.length ? `${got[0].line} @${got[0].t} s (가슴 사이 ${got[0].gap})` : '없음(20 s)'} · 가장 가까움 ${gmin.toFixed(2)} @${tmin.toFixed(1)} s · 사람 넘어짐 ${fell} · AI 꼴 ${[...modes].join(',')} · 읽기 셈 ${JSON.stringify(ai.stats?.gl ?? {})}`.slice(0, 330));
  G0.world.free();
}
