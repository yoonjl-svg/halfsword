// pom_scan.mjs — (재기만 · 12/26) tools/sim/mordschlag.test.mjs 의 'AI 몫' 장면(긴칼 · 독일 숙련 5 · 앞으로 밀어 게임이 건 누르기 → 창 → 폼멜로 머리)을 세우는 가슴 사이를 촘촘히 훑어, 줄이 모두 서는 장면 수와 안 서는 까닭을 셈
//  node pom_scan.mjs <칸 뿌리> <나머지 번호> <나눌 수> [첫 사이 0.86] [칸 수 120] [걸음 0.005] [씨 7] → 장면마다 JSON 한 줄
//  환경 변수 HOLD=6 이면 창이 열린 뒤 그만큼의 스텝 동안 내기를 붙듦(secret_sfx.test.mjs ⑧ 의 장면 — 전제 = 냄 · 끝남 · 붙은 거리 안 · 창이 열린 채 HOLD 스텝: pre)
const HOLD = +(process.env.HOLD ?? 0);
const [root, k, m, g0 = 0.86, n = 120, st = 0.005, seed = 7] = process.argv.slice(2).map((x, i) => (i ? +x : x));
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { SECRET } = await import(`${root}/src/config.js`);
const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const cg = (a, b) => { const p = a.bodies.chest.translation(), q = b.bodies.chest.translation(); return Math.hypot(p.x - q.x, p.z - q.z); };
for (let i = k; i < n; i += m) {
  const gap = +(g0 + i * st).toFixed(4);
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai; let push = 0;
  ai.watch = () => {}; E.canShove = true; ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
  for (let s = 0; s < Math.round(0.3 / DT); s++) g.step();
  const still = Math.abs(cg(P, E) - gap) <= 0.05, hits = [];
  g.combat.hooks.onWound = (a, v, r, pt, pr) => { if (a === E && E.skill.sec) hits.push(r.zone + '/' + pr.w.part); };
  push = 1; let fired = false, fell = false, pressed = false, fg = null, fr = null, after = 0, aid = 0, foeDown = false, opened = null, tf = null, ended = false, held = 0;
  const free0 = ai.secretFree, PR = ai.press; if (HOLD) ai.secretFree = () => false;
  for (let s = 0; s < Math.round((fired ? 13 : 10) / DT) && after < (HOLD ? 3 : 1.5); s++) {
    g.step();
    if (HOLD) { if (opened == null && PR.wins > 0) opened = s; if (opened != null && ai.secretFree !== free0 && ++held > HOLD) ai.secretFree = free0; if (fired && !ai.secretRun) ended = true; }
    if (P.aidRec?.fleeBrake?.on && E.barge) aid++;
    if (E.barge?.phase === 'press') pressed = true;
    if (!fired && ai.secretRun?.stage === 'mord') { fired = true; tf = s; fg = cg(P, E); fr = mordHeadReach(E); push = 0; }
    if (fired) after += DT;
    if (fired && E.state !== 'stand') fell = true;
    if (!fired && P.state !== 'stand') foeDown = true;
  }
  const why = !still ? 'gap' : !pressed ? 'nopress' : !fired ? 'nofire' : !(fr === true && fg <= SECRET.mordCloseN) ? 'far' : fell ? 'fell' : !hits.includes('head/hilt') ? 'nohead' : 'ok';
  console.log(JSON.stringify({ gap, why, ...(HOLD ? { pre: pressed && opened != null && fired && ended && fg <= SECRET.mordCloseN && tf - opened >= HOLD } : {}), fg: fg && +fg.toFixed(3), aid, foeDown }));
  g.world.free();
}
