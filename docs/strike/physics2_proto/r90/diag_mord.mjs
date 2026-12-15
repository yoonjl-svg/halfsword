// (칸의 tools/sim/ 에 _diag_*.mjs 이름으로 베껴 넣고 그 칸 뿌리에서 돌림 — ./harness_m.mjs 를 그 칸 것으로 읽음)
// 폼멜 AI 몫 장면(mordschlag.test.mjs · secret_sfx.test.mjs ⑧)을 세우는 가슴 사이마다 돌려 무엇이 일어나는지 적음 (재기만)
//  쓰기: node tools/sim/_diag_mord.mjs [hold=0|6] [gaps=1.0,1.05,…] [seed=7] [still=0.3]
import { newRound, DT, CONFIG, AI } from './harness_m.mjs';
import { mordHeadReach } from '../../src/mordschlag.js';
const { SECRET } = CONFIG;
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const HOLD = +(arg.hold ?? 0), SEED = +(arg.seed ?? 7), STILL = +(arg.still ?? 0.3), WAIT = +(arg.wait ?? 10);
const GAPS = (arg.gaps ?? '0.95,1.0,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4').split(',').map(Number);
const chestGap = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
for (const gap0 of GAPS) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap: gap0, seed: SEED, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  const P = g.player, E = g.enemy, ai = g.ai, PR = ai.press;
  ai.watch = () => {}; E.canShove = true;
  let push = 0;
  ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
  for (let i = 0; i < Math.round(STILL / DT); i++) g.step();
  const stillGap = chestGap(P, E);
  const hits = [];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === E && E.skill.sec) hits.push(`${r.zone}/${pr.w.part}`); };
  push = 1;
  const t0 = g.t;
  const free0 = ai.secretFree; let held = 0; if (HOLD > 0) ai.secretFree = function () { return false; };
  let fired = null, fell = false, pressedT = null, openedT = null, fireGap = null, fireReach = null, after = 0, minGap = 9, pressEndT = null, endGap = null, wins = 0, gapAtOpen = null, reachAtOpen = null;
  let aidPre = 0, aidPost = 0, walkStartPlain = 0, wasWalk = false, presses = 0, wasPress = false;
  for (let i = 0; i < Math.round(WAIT / DT) && after < 1.5; i++) {
    g.step();
    { const r = E.aidRec; let a = 0; if (r) for (const k of ['firstStep', 'stopBrake']) if (r[k]) a += Math.hypot(r[k].fx || 0, r[k].fz || 0); if (fired == null) aidPre += a * DT; else aidPost += a * DT; }
    { const w = !!E.gait?.walking; if (w && !wasWalk && !E.barge && !E.gait.req) walkStartPlain++; wasWalk = w; const pr = E.barge?.phase === 'press'; if (pr && !wasPress) presses++; wasPress = pr; }
    const d = chestGap(P, E); minGap = Math.min(minGap, d);
    if (E.barge?.phase === 'press' && pressedT == null) pressedT = g.t - t0;
    if (pressedT != null && pressEndT == null && E.barge?.phase !== 'press') pressEndT = g.t - t0;
    if (openedT == null && PR?.wins > 0) { openedT = g.t - t0; gapAtOpen = d; reachAtOpen = mordHeadReach(E); }
    if (HOLD > 0 && openedT != null && ai.secretFree !== free0 && ++held > HOLD) ai.secretFree = free0;
    if (fired == null && ai.secretRun?.stage === 'mord') { fired = g.t - t0; fireGap = d; fireReach = mordHeadReach(E); push = 0; }
    if (fired != null) after += DT;
    if (fired != null && E.state !== 'stand') fell = true;
    endGap = d; wins = PR?.wins ?? ai.press?.wins ?? wins;
  }
  const f = (x, n = 3) => (x == null ? 'null' : typeof x === 'number' ? x.toFixed(n) : String(x));
  console.log(`gap ${gap0.toFixed(2)} still ${f(stillGap)} | press ${f(pressedT, 2)}~${f(pressEndT, 2)} | open ${f(openedT, 2)} (gap ${f(gapAtOpen)} reach ${reachAtOpen}) | fire ${f(fired, 2)} gap ${f(fireGap)} reach ${fireReach} | min ${f(minGap)} end ${f(endGap)} | fell ${fell} Estate ${E.state} Pstate ${P.state} | hits ${hits.join(',') || '-'} | 도움 힘×초 앞 ${aidPre.toFixed(1)} 뒤 ${aidPost.toFixed(1)} · 맨 걷기 시작 ${walkStartPlain} · 누르기 ${presses}`);
  g.world.free();
}
