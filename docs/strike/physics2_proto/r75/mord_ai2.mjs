// mord_ai2.mjs — 폼멜 찍기 시험의 AI 몫을 '겹치지 않게 세운' 장면으로 (재기만): node mord_ai2.mjs <뿌리>
//  떨어져 세우고(가슴 사이 gap) AI 가 스틱을 앞으로 밀어 붙는다(발을 묶지 않음). 누르기는 (가) 게임이 스스로 걸게 두거나 (나) 가슴 사이가 near 안으로 든 때 손으로 건다(시험과 같은 E.barge).
const root = process.argv[2];
const { newRound, DT, CONFIG, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const { SECRET } = CONFIG;
const cg = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
for (const [gap, mode, near, push] of [[1.2, 'self', 0, 1], [1.2, 'hand', 0.8, 1], [1.2, 'hand', 0.7, 1], [1.0, 'hand', 0.8, 1], [1.5, 'hand', 0.8, 1], [1.2, 'hand', 0.8, 0.6], [1.2, 'handStop', 0.7, 1]]) for (const seed of [7, 8, 9]) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai;
  ai.watch = () => {}; E.canShove = true;
  let pressed = false, stop = false;
  ai.moveFeet = function () { const v = stop ? 0 : push; this.me.move.set(0, v); this.me.stickX = 0; this.me.stickY = v; };
  const hits = []; g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === E && E.skill.sec) hits.push(`${r.zone}:${pr.w.part}:${Math.round(r.energy)}`); };
  let fired = false, fell = false, tPress = null, tFire = null, gFire = null, rFire = null, gPress = null, pfell = false, tBarge = null, pressT = 0;
  const N = Math.round((SECRET.mordPress + 6) / DT);
  for (let i = 0; i < N; i++) {
    const d = cg(P, E);
    if (mode !== 'self' && !pressed && d <= near) { E.barge = { phase: 'press' }; pressed = true; tPress = i * DT; gPress = d; if (mode === 'handStop') stop = true; }
    g.step();
    if (E.barge && tBarge == null) tBarge = i * DT;
    if (E.barge?.phase === 'press') { pressT += DT; if (tPress == null) { tPress = i * DT; gPress = d; } }
    if (!fired && ai.secretRun?.stage === 'mord') { fired = true; tFire = i * DT; gFire = cg(P, E); rFire = mordHeadReach(E); }
    if (fired && E.state !== 'stand') fell = true; if (!fired && P.state !== 'stand') pfell = true;
    if (fired && i * DT > tFire + 1.5) break;
  }
  console.log(`세운 ${gap} · ${mode}${near ? ' ≤ ' + near : ''} · 미는 세기 ${push} · 씨앗 ${seed}: 밀치기 시작 ${tBarge?.toFixed(2) ?? '-'} · 누르기 시작 ${tPress?.toFixed(2) ?? '-'}(가슴 사이 ${gPress?.toFixed(2) ?? '-'}) · 누른 ${pressT.toFixed(2)} s · 냄 ${fired}${fired ? ` @${tFire.toFixed(2)} s 가슴 사이 ${gFire.toFixed(2)} 닿는 거리 ${rFire}` : ''} · 맞음 [${hits.join(' ')}] · AI 넘어짐 ${fell} · 내기 앞 상대 넘어짐 ${pfell} · 끝 ${cg(P, E).toFixed(2)}`);
  g.world.free();
}
