// mord_scene_push.mjs — 폼멜 AI 몫 시험 장면에서 '낸 뒤 언제까지 미는가'를 바꿔 봄 (재기만 · 총괄 12/13 물음): node mord_scene_push.mjs <뿌리>
//  규칙: stop = 내기 시작하면 멈춤(시험 그대로) · game = 게임의 걸음처럼 '휘두르는 중이 되기 앞까지' 밂(ai.js moveFeet 의 근접 밀치기 줄 — !me.skill.swinging) · t0.1 / t0.2 = 낸 뒤 그 시간만 밂 · always = 계속 밂
const root = process.argv[2];
const { newRound, DT, AI, CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
for (const rule of ['orig']) for (const gap0 of [1.0, 1.05, 1.1, 1.15, 1.2, 1.25]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap: gap0, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai;
  ai.watch = () => {}; E.canShove = true; let push = 0;
  ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
  for (let i = 0; i < Math.round(0.3 / DT); i++) g.step();
  const hits = []; g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === E && E.skill.sec) hits.push(`${r.zone}/${pr.w.part}`); };
  push = 1; let fired = false, fell = false, fireGap = null, after = 0, pushAfter = 0, swingAt = null;
  for (let i = 0; i < Math.round(10 / DT) && after < 1.5; i++) {
    g.step();
    if (!fired && ai.secretRun?.stage === 'mord') { fired = true; fireGap = cg(P, E); if (rule === 'orig') delete ai.moveFeet; }
    if (fired) {
      after += DT;
      if (swingAt == null && E.skill.swinging) swingAt = after;
      const stiff = ai.secretRun?.stage === 'stiff' || E.skill.sec?.stage === 'stiff';
      if (rule === 'orig') {} else if (rule === 'stop') push = 0;
      else if (rule === 'game') push = E.skill.swinging || stiff ? 0 : 1;
      else if (rule === 't0.1') push = after < 0.1 ? 1 : 0;
      else if (rule === 't0.2') push = after < 0.2 ? 1 : 0;
      else if (rule !== 'orig') push = 1;
      if (rule === 'orig' ? (E.stickY ?? 0) >= 0.5 : push) pushAfter += DT;
      if (E.state !== 'stand') fell = true;
    }
  }
  console.log(`${rule} · ${gap0}: 냄 ${fired} · 낼 때 ${fireGap?.toFixed(2)} m · 낸 뒤 민 시간 ${pushAfter.toFixed(2)} s · 휘두름 시작 ${swingAt?.toFixed(2) ?? '-'} s · AI 넘어짐 ${fell} · 맞음 ${[...new Set(hits)].join(' ') || '-'}`);
  g.world.free();
}
