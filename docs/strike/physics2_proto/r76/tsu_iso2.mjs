// tsu_iso2.mjs — 상대 칼을 낮게 붙잡는 꼴의 어느 몫이 걸어 들어가는 몸을 세우나 (재기만): node tsu_iso2.mjs <뿌리>
const root = process.argv[2];
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
function run(force, low = [0, -0.5], dur = 14, w = 'uchigatana') {
  const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', AIClass: AI, persona: { proficiency: 4 } });
  const P = G.player, D = G.enemy; G.ai.update = () => {}; D.applyWound = () => {};
  let n = 0, fell = null, dmin = 9; const tr = []; let pose = '';
  G.before = () => {
    const sk = D.skill;
    if (low) D.handOffset.set(low[0], low[1]);
    for (const k of force) { if (['aimVel', 'vel', 'follow'].includes(k)) sk[k]?.set(0, 0); else sk[k]?.set(low[0], low[1]); }
    const dist = P.foeDistance(); const y = G.t > 1.5 && dist > 1.3 ? 0.45 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
  };
  while (G.t < dur) {
    G.step(); const d = P.foeDistance(); dmin = Math.min(dmin, d); if (fell == null && P.state !== 'stand') fell = G.t;
    if (n++ % 240 === 0 && G.t > 7.5) tr.push(`${G.t.toFixed(0)}:${d.toFixed(2)}`);
    if (Math.abs(G.t - 9) < 0.005) { const c = D.bodies.chest.translation(), f = D.forward(), a = D.bladePoint(0), b = D.bladePoint(1); const rel = (v) => `${((v.x - c.x) * f.x + (v.z - c.z) * f.z).toFixed(2)}/${v.y.toFixed(2)}`; pose = `상대 칼 뿌리 ${rel(a)} 끝 ${rel(b)} · 상대 손 ${D.handOffset.x.toFixed(2)},${D.handOffset.y.toFixed(2)} · 상대 활동 ${(D.skill.activity ?? 0).toFixed(2)} · 상대 휘두름 ${!!D.skill.swinging} · 내 활동 ${(P.skill.activity ?? 0).toFixed(2)}`; }
  }
  G.world.free();
  return `가장 가까움 ${dmin.toFixed(2)} · 넘어진 때 ${fell?.toFixed(1) ?? '없음'} · ${tr.join(' ')}\n     ${pose}`;
}
const ALL = ['prev', 'aim', 'aimRaw', 'anchor', 'aimVel', 'vel', 'follow'];
console.log(`모두 붙잡음: ${run(ALL)}`);
console.log(`손만: ${run([])}`);
for (const k of ALL) console.log(`${k} 만 뺌: ${run(ALL.filter((x) => x !== k))}`);
for (const k of ALL) console.log(`손 + ${k} 만: ${run([k])}`);
