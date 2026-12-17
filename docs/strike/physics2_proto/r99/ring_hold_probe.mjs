// 달아남 제동을 판 시작 정지 동안만(hold) · 그 뒤에만(after) · 둘 다(both) · 끔(none) 으로 켜고 칼 씨름 장면(사이 0.8 · 0.85 m)을 봄 — 제동이 든 칸의 tools/sim/ 에 복사해 돌림: node tools/sim/ring_hold_probe.mjs both
//  (판 시작 정지를 빼는 조건이 든 꼴에서는 hold 와 both 가 none · after 와 같아짐 — 12/17 20:0x 에 잰 것은 그 조건을 넣기 앞의 꼴)
import { newRound, CONFIG } from './harness_m.mjs';
import { allNodeIds, kitFromNodes } from '../../src/skill_tree_data.js';
const K = CONFIG.TIME.k;
const mode = process.argv[2]; // hold = 제동을 시작 멈춤 동안만 · after = 그 뒤에만 · both · none
const res = [];
for (const gap of [0.8, 0.85]) for (const seed of [4, 5]) {
  CONFIG.DE_DIRTY.ring = 1; const F0 = 0.2;
  CONFIG.AID.fleeMax = mode === 'hold' || mode === 'both' ? F0 : 0;
  const G = newRound({ weapon: 'longsword', seed, gap, kit: kitFromNodes('german', allNodeIds('german')), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {};
  const P = G.player, A = G.enemy; P.canShove = true;
  for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) G.step();
  const d0 = P.foeDistance();
  CONFIG.AID.fleeMax = mode === 'after' || mode === 'both' ? F0 : 0;
  A.stamina.value = -10; let tRing = null, on = 0, tB = null, tPress = null;
  for (let t = 0; t <= 1.4 * K + 1e-9; t += CONFIG.PHYSICS.timestep) {
    P.move.set(0, 0.9); P.stickX = 0; P.stickY = 0.9; A.stamina.value = Math.min(A.stamina.value, -10);
    G.step();
    if (P.aidRec?.fleeBrake?.on || A.aidRec?.fleeBrake?.on) on++;
    if (tB == null && P.barge) tB = t / K;
    if (tPress == null && P.barge?.phase === 'press') tPress = t / K;
    if (tRing == null && A.ringHit) tRing = t / K;
  }
  res.push(`${gap}/${seed}: d0 ${d0.toFixed(2)} 밀치기 ${tB?.toFixed(2)} 누르기 ${tPress?.toFixed(2) ?? '–'} 씨름 ${tRing?.toFixed(2) ?? '–'} 제동 스텝 ${on} 끝 ${P.bargeEnd}`);
  G.world.free();
}
console.log(mode, '\n ' + res.join('\n '));
