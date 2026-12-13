// mord_push.mjs — 게임의 AI 가 폼멜 찍기를 내는 동안 앞으로 미는가 · 그리고 넘어지는가 (재기만 · 감사 12/13 넷째 물음): node mord_push.mjs <뿌리> <무기> <상대 무기> <씨앗 처음> <씨앗 끝> [초=40]
//  두 AI 독일 숙련 5(폼멜 찍기를 쓰는 몸) · 게임의 걸음(ai.js moveFeet) 그대로. 낸 판마다: 내는 동안(비기 단계 mord) 스틱 앞 몫 ≥ 0.5 인 스텝 몫 · 낼 때 밀치기 단계 · 가슴 사이 ·
//  칼자루가 맞은 곳 · 낸 뒤 1.5 s 안에 낸 몸이 넘어졌나
const [root, w1, w2, s0, s1, secs = '40'] = process.argv.slice(2);
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const P5 = { proficiency: { german: 5 } };
const runs = [];
for (let seed = +s0; seed <= +s1; seed++) {
  const g = newRound({ weapon: w1, weapon2: w2, seed, walls: true, AIClass: AI, AI2Class: AI, persona: P5, persona2: P5 });
  const F = [g.player, g.enemy], ais = [g.ai2, g.ai];
  const chest = (f) => f.bodies.chest.translation();
  const cur = [null, null]; const open = [];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (pr?.w?.part !== 'hilt') return; const k = F.indexOf(att); const c = cur[k] ?? open.filter((x) => x.k === k).at(-1); if (c && c.hilt == null) c.hilt = r.zone; };
  const n = Math.round(+secs / DT);
  for (let i = 0; i < n && F[0].alive && F[1].alive; i++) {
    g.step();
    const d = Math.hypot(chest(F[0]).x - chest(F[1]).x, chest(F[0]).z - chest(F[1]).z);
    F.forEach((f, k) => {
      const m = ais[k]?.secretRun?.stage === 'mord';
      if (m && !cur[k]) { cur[k] = { k, seed, t: +g.t.toFixed(2), gap: +d.toFixed(2), barge: f.barge?.phase ?? null, steps: 0, push: 0, stiffSteps: 0, hilt: null, fell: false, t1: null }; runs.push(cur[k]); }
      if (m && cur[k]) { cur[k].steps++; if ((f.stickY ?? 0) >= 0.5) cur[k].push++; if (f.skill?.sec?.stage === 'stiff') cur[k].stiffSteps++; }
      if (!m && cur[k]) { cur[k].t1 = g.t; open.push(cur[k]); cur[k] = null; }
      for (const c of [cur[k], ...open.filter((x) => x.k === k)]) if (c && f.state !== 'stand' && g.t - c.t <= 1.5 + c.steps * DT) c.fell = true;
    });
    while (open.length && g.t - open[0].t1 > 1.5) open.shift();
  }
  g.world.free();
}
for (const c of runs) console.log(JSON.stringify({ root: root.split('/').pop(), seed: c.seed, t: c.t, gap: c.gap, barge: c.barge, mordS: +(c.steps * DT).toFixed(2), pushShare: +(c.push / (c.steps || 1)).toFixed(2), stiffShare: +(c.stiffSteps / (c.steps || 1)).toFixed(2), hilt: c.hilt, fell: c.fell }));
console.log(JSON.stringify({ root: root.split('/').pop(), seeds: `${s0}-${s1}`, fired: runs.length, pushedMost: runs.filter((c) => c.push / (c.steps || 1) >= 0.5).length, fell: runs.filter((c) => c.fell).length, head: runs.filter((c) => c.hilt === 'head').length, neck: runs.filter((c) => c.hilt === 'neck').length, noHit: runs.filter((c) => c.hilt == null).length }));
