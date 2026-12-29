// 임시: lunge_flow.test 의 sideTap 을 격자로 — node side_tap.mjs <go> <stop> <school> <weapon>
const root = process.env.ROOT; const [go, st, school, weapon] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
const { newRound, CONFIG, DT, THREE } = await import(root + '/tools/sim/harness_m.mjs');
const { makeWatch } = await import(root + '/tools/sim/thrust_drive_check.mjs');
const { allNodeIds, kitFromNodes } = await import(root + '/src/skill_tree_data.js');
CONFIG.GAIT.goAccel = go; CONFIG.GAIT.stopDecel = st;
const K = CONFIG.TIME.k; CONFIG.ARENA.startHold = 0;
const out = [];
for (const dir of [0.7, -0.7]) for (let w = 4; w <= 15; w++) {
  const walk = w / 10, after = 2.0;
  const kit = kitFromNodes(school, allNodeIds(school));
  const G0 = newRound({ weapon, weapon2: 'longsword', seed: 1, kit }); const gap = G0.player.swordArt.measure.reach + 0.4; G0.world.free();
  const G = newRound({ weapon, weapon2: 'longsword', seed: 1, gap, walls: false, kit, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  const P = G.player, E = G.enemy; G.ai.update = () => E.move.set(0, 0);
  P.skill.corr = CONFIG.SKILL.corr; P.skill.autoGuard = true;
  const W = makeWatch(P, G, THREE, K, DT);
  for (let t = 0; t < 1.0 * K; t += DT) { P.move.set(0, 0); E.handOffset.set(0, -0.5); G.step(); }
  for (let t = 0; t < walk * K; t += DT) { P.move.set(dir, 0); E.handOffset.set(0, -0.5); G.step(); }
  const t0 = G.t; P.skill.thrust(); let fell = null;
  for (let i = 0; i < (after * K) / DT; i++) { P.move.set(dir, 0); E.handOffset.set(0, -0.5); G.step(); W.step(); if (fell == null && P.state !== 'stand') fell = +((G.t - t0) / K).toFixed(2); }
  const tap = W.done()[0]; G.world.free();
  out.push({ dir, walk, freeze: tap?.freeze ?? null, fell, keys: tap });
}
const f = out.map((o) => o.freeze ?? 9);
console.log(`${go}/${st} ${school} ${weapon} | 0.3 s 넘게 머묾 ${f.filter((x) => x >= 0.3).length}/${f.length} · 넘어짐 ${out.filter((o) => o.fell != null).length} · 평균 ${(f.reduce((a, b) => a + b) / f.length).toFixed(3)} · ${out.map((o) => (o.dir < 0 ? '-' : '') + o.walk + ':' + o.freeze + (o.fell != null ? 'F' : '')).join(' ')}`);
if (process.argv[6]) console.log(JSON.stringify(out[4].keys));
