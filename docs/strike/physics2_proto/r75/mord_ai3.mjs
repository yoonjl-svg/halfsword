// mord_ai3.mjs — 폼멜 찍기 AI 몫: 겹치지 않게 세운 장면(떨어져 세움 → 0.3 s 가만히 → AI 가 앞으로 밀어 게임이 누르기를 검)을 세우는 거리 여럿으로 (재기만): node mord_ai3.mjs <뿌리>
const root = process.argv[2];
const { newRound, DT, CONFIG, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
let pass = 0, n = 0;
for (const weapon2 of ['longsword', 'kriegsmesser']) for (const gap of [1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4]) {
  const g = newRound({ weapon: 'longsword', weapon2, gap, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai; ai.watch = () => {}; E.canShove = true; let push = 0;
  ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
  for (let i = 0; i < Math.round(0.3 / DT); i++) g.step();
  const g0 = cg(P, E); push = 1; let tP = null, tF = null, gF = null, rF = null, fell = false, tFall = null; const hits = [];
  g.combat.hooks.onWound = (a, v, r, pt, pr) => { if (a === E && E.skill.sec) hits.push(`${r.zone}:${pr.w.part}:${Math.round(r.energy)}`); };
  for (let i = 0; i < Math.round(10 / DT); i++) { g.step(); if (tP == null && E.barge?.phase === 'press') tP = i * DT; if (tF == null && ai.secretRun?.stage === 'mord') { tF = i * DT; gF = cg(P, E); rF = mordHeadReach(E); } if (tF != null && E.state !== 'stand' && !fell) { fell = true; tFall = i * DT - tF; } if (tF != null && i * DT > tF + 1.5) break; }
  const head = hits.some((h) => h.startsWith('head:hilt')); const ok = tF != null && rF && gF <= 0.8 && !fell && head && Math.abs(g0 - gap) <= 0.05; n++; if (ok) pass++;
  console.log(`AI 무기 ${weapon2} · 세운 ${gap}: 가만히 둔 뒤 ${g0.toFixed(2)} · 누르기 ${tP?.toFixed(2) ?? '-'} · 냄 ${tF?.toFixed(2) ?? '안 냄'}${tF != null ? ` (가슴 사이 ${gF.toFixed(2)} · 닿는 거리 ${rF})` : ''} · 맞음 [${hits.join(' ')}] · AI 넘어짐 ${fell}${fell ? ` (낸 뒤 ${tFall.toFixed(2)} s)` : ''} → ${ok ? '모든 줄 섬' : '안 섬'}`);
  g.world.free();
}
console.log(`모든 줄이 선 장면 ${pass} / ${n}`);
