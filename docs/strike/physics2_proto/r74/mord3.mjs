// 폼멜 찍기(사람 · 가슴 사이 몇 가지): 무엇이 어디에 맞는지 · 반걸음이 나가는지 — node mord.mjs <뿌리>
const root = process.argv[2];
const { newRound, DT, CONFIG, THREE } = await import(`${root}/tools/sim/harness_m.mjs`);
const { TRADITIONS } = await import(`${root}/src/schools.js`);
const { mordMode } = await import(`${root}/src/mordschlag.js`);
class Still { constructor(me, foe) { this.me = me; this.foe = foe; } update() { this.me.move.set(0, 0); } }
CONFIG.ARENA.startHold = 0; for (const [gap, wait] of [[0.6, 0.1], [0.75, 0.1], [0.75, 0.4], [0.9, 0.4], [1.0, 2.4], [1.2, 2.4]]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed: 3, walls: false, AIClass: Still });
  const P = g.player, E = g.enemy;
  for (let i = 0; i < Math.round(wait / DT); i++) g.step();
  const cg = () => Math.hypot(P.bodies.chest.translation().x - E.bodies.chest.translation().x, P.bodies.chest.translation().z - E.bodies.chest.translation().z);
  const g0 = cg(), p0 = { ...P.bodies.pelvis.translation() };
  const hits = [];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === P) hits.push(`${r.zone}:${pr.w.part}:${Math.round(r.energy)}`); };
  const ok = P.skill.secret({ S: TRADITIONS.german.playerSecret, ctx: { ev: 'press' } });
  let fell = false, stiff = false, n = 0, minHead = Infinity;
  for (let i = 0; i < Math.round(3 / DT) && P.skill.sec; i++) { g.step(); n++; if (P.state !== 'stand') fell = true; if (P.skill.sec?.stage === 'stiff') stiff = true;
    const h = E.bodies.head.translation(), s = P.sword.translation(); minHead = Math.min(minHead, Math.hypot(h.x - s.x, h.y - s.y, h.z - s.z)); }
  const p1 = P.bodies.pelvis.translation();
  console.log(`가슴 사이 ${gap} · 기다림 ${wait} s (낼 때 실제 ${g0.toFixed(2)}): 냄 ${ok} · 꼴 ${mordMode(P)} · 맞음 [${hits.join(' ')}] · 넘어짐 ${fell} · 굳음 ${stiff} · ${(n * DT).toFixed(2)} s · 골반 옮김 ${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2)} m · 끝 가슴 사이 ${cg().toFixed(2)} · 칼 몸통과 상대 머리 가장 가까움 ${minHead.toFixed(2)} m · clip ${JSON.stringify(P.instantResult?.clip ?? null)} · 상대 상태 ${E.state}`);
  g.world.free();
}
