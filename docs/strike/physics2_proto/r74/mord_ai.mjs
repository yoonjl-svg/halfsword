// 폼멜 찍기 시험의 AI 장면을 꼴 몇 가지로: 기다림 · 누르는 동안 AI 가 앞으로 미는 세기 — node mord_ai.mjs <뿌리>
const root = process.argv[2];
const { newRound, DT, CONFIG, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const { SECRET } = CONFIG;
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
for (const [wait, push, gap] of [[0.3, 0, 0.7], [0.02, 0, 0.7], [0.02, 0.5, 0.7], [0.02, 1, 0.7], [0.02, 1, 0.6], [0.3, 1, 0.7]]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai;
  ai.watch = () => {};
  ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
  for (let i = 0; i < Math.round(wait / DT); i++) g.step();
  const reach0 = mordHeadReach(E), g0 = cg(P, E); const hits = [];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === E && E.skill.sec) hits.push(`${r.zone}:${pr.w.part}:${Math.round(r.energy)}`); };
  E.barge = { phase: 'press' };
  let fired = false, fell = false, gFire = null, reachFire = null, tFire = null, pfell = false;
  for (let i = 0; i < Math.round((SECRET.mordPress + 1.5) / DT); i++) { g.step(); if (!fired && ai.secretRun?.stage === 'mord') { fired = true; gFire = cg(P, E); reachFire = mordHeadReach(E); tFire = i * DT; } if (fired && E.state !== 'stand') fell = true; if (P.state !== 'stand') pfell = true; }
  console.log(`기다림 ${wait} · 미는 세기 ${push} · 세운 ${gap}: 처음 닿는 거리 ${reach0}(${g0.toFixed(2)}) · 냄 ${fired}${fired ? ` @${tFire.toFixed(2)} s 가슴 사이 ${gFire.toFixed(2)} 닿는 거리 ${reachFire}` : ''} · 맞음 [${hits.join(' ')}] · AI 넘어짐 ${fell} · 상대 넘어짐 ${pfell} · 끝 ${cg(P, E).toFixed(2)}`);
  g.world.free();
}
