// (칸의 tools/sim/ 에 _diag_*.mjs 이름으로 베껴 넣고 그 칸 뿌리에서 돌림 — ./harness_m.mjs 를 그 칸 것으로 읽음)
// 폼멜 AI 몫 장면의 시간 줄 (재기만) — node tools/sim/_diag_mord_tr.mjs gap=1.1 [every=0.25]
import { newRound, DT, CONFIG, AI } from './harness_m.mjs';
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const gap0 = +(arg.gap ?? 1.1), EV = +(arg.every ?? 0.25);
const chestGap = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap: gap0, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
const P = g.player, E = g.enemy, ai = g.ai;
ai.watch = () => {}; E.canShove = true;
let push = 0;
ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
for (let i = 0; i < Math.round(0.3 / DT); i++) g.step();
push = 1; const t0 = g.t;
let last = '', fired = null, after = 0, nextT = 0;
for (let i = 0; i < Math.round(10 / DT) && after < 1.5; i++) {
  g.step();
  const t = g.t - t0, d = chestGap(P, E), b = E.barge;
  const key = `${b ? b.phase : '-'}|${E.bargeEnd}|${E.state}|${P.state}|${ai.press?.wins ?? '?'}|${!!ai.secretRun}`;
  if (key !== last || t >= nextT) {
    const v = E.bodies.pelvis.linvel(), pv = P.bodies.pelvis.linvel();
    const rec = E.aidRec ? Object.entries(E.aidRec).filter(([k, r]) => r && (r.fx || r.fz || r.tx || r.ty || r.tz)).map(([k, r]) => `${k}:${Math.hypot(r.fx || 0, r.fz || 0).toFixed(0)}`).join(',') : '';
    console.log(`${t.toFixed(3)} d ${d.toFixed(3)} barge ${b ? b.phase : '-'} end ${E.bargeEnd} E ${E.state} P ${P.state} wins ${ai.press?.wins ?? '?'} run ${ai.secretRun?.stage ?? '-'} Ev ${Math.hypot(v.x, v.z).toFixed(2)} Pv ${Math.hypot(pv.x, pv.z).toFixed(2)} stam ${E.stamina?.value?.toFixed(0)} ${E.stamina?.exhausted ? 'EXH' : ''} walk ${E.gait?.walking ? 1 : 0} req ${E.gait?.req ? 1 : 0} ${key !== last ? '*' : ''} ${rec}`);
    if (t >= nextT) nextT += EV; last = key;
  }
  if (fired == null && ai.secretRun?.stage === 'mord') { fired = t; push = 0; }
  if (fired != null) after += DT;
}
g.world.free();
