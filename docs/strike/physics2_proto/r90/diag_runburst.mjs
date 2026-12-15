// (칸의 tools/sim/ 에 _diag_*.mjs 이름으로 베껴 넣고 그 칸 뿌리에서 돌림 — ./harness_m.mjs 를 그 칸 것으로 읽음)
// run_burst_foot.test.mjs 의 '뛰기 시작(판 · 레이피어)' 장면을 걷는 길이 · 씨앗마다 돌려 버틴 셈이 찬 스텝의 fastK 를 적음 (재기만)
//  쓰기: node tools/sim/_diag_runburst.mjs [walks=1.0,1.1,…] [seeds=11] [presses=2] [between=1.0]
import { CONFIG, newRound, DT } from './harness_m.mjs';
const { RUN } = CONFIG;
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const WALKS = (arg.walks ?? '1.0,1.1,1.2,1.3,1.4,1.5').split(',').map(Number), SEEDS = (arg.seeds ?? '11').split(',').map(Number), NP = +(arg.presses ?? 2), BETW = (arg.between ?? '1.0').split(',').map(Number);
const N_HOLD = Math.ceil(RUN.hold / DT - 1e-9), STEP_T = 0.45;
class Still { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
function round(weapon, seed = 11) {
  const G = newRound({ walls: false, weapon, seed, AIClass: Still, gap: 3 });
  for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); }
  const P = G.player; P.humanInput = true;
  const go = (secs, mx, my, reach = 0, each) => { const n = Math.round(secs / DT); for (let i = 0; i < n; i++) { P.move.set(mx, my); P.stickX = mx; P.stickY = my; P.runReach = reach; G.step(); if (each?.(i) === false) break; } };
  go(1.5, 0, 0);
  return { G, P, g: P.gait, go };
}
function pressUntilRun(R) {
  const { P, g } = R; const o = { n: null, kOn: null, kHold: null, first: null }; let i = 0, k = g.fastK;
  R.go(RUN.hold + 1.2, 0, 1, 1, () => { i++; const seen = k; k = g.fastK; if (i === N_HOLD) o.kHold = seen; if (i >= N_HOLD && o.first == null && !(seen > 1)) o.first = i; if (P.run?.on) { o.n = i; o.kOn = seen; return false; } });
  return o;
}
for (const seed of SEEDS) for (const w of WALKS) {
  const R = round('rapier', seed); R.go(w, 0, 1);
  const got = [];
  for (let c = 0; c < NP; c++) { got.push(pressUntilRun(R)); R.go(BETW[c % BETW.length], 0, 1, 0); }
  const fell = R.P.state !== 'stand'; R.G.world.free();
  const lines = got.map((o) => { const okOn = o.n != null && !(o.kOn > 1) && o.n === o.first && (o.n - N_HOLD) * DT <= STEP_T + 1e-9; return `[kHold ${o.kHold?.toFixed?.(2) ?? o.kHold} n-N ${o.n == null ? 'null' : o.n - N_HOLD} first-N ${o.first == null ? 'null' : o.first - N_HOLD} kOn ${o.kOn?.toFixed?.(2) ?? o.kOn} ${okOn ? 'ok' : 'BAD'}]`; });
  console.log(`seed ${seed} walk ${w.toFixed(2)} | ${lines.join(' ')} | premise(kHold>1 있음) ${got.some((o) => o.kHold > 1)} · 기다림 있음 ${got.some((o) => o.n > N_HOLD)}${fell ? ' · 넘어짐' : ''}`);
}
