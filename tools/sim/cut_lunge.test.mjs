// 베며 내딛기 (물리 3.0 3 바퀴 · SKILL.lungeGo): 가까운 상대에게 새로 휘두르면 몸이 칼과 함께 나간다.  node --test tools/sim/cut_lunge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, newRound, DT } from './harness_m.mjs';
import { strokeRun } from './thrust_motion.mjs';

const { SKILL, GAIT } = CONFIG;

test('선 자리에서 벤 칼이 이탈리아 · 이베리아 · 동방 모두 지금까지보다 먼 자리의 상대에게 닿는다', () => {
  for (const [school, weapon, gap] of [['italian', 'rapier', 2.1], ['iberian', 'zweihander', 1.9], ['chinese', 'hwando', 1.9]]) assert.notEqual(strokeRun({ school, weapon, kind: 'cut', seed: 1, gap }).tTouch, null, `${school} ${gap} m`);
});

test('조종 속도가 곧바로 오르는 것은 베며 내딛는 동안 앞으로 갈 때만 — 걷기 · 물러나는 스틱 · 멈추기는 걷기의 한도 그대로', () => {
  // 한 스텝에 조종 속도가 바뀐 크기(m/s). lunge = 베며 내딛기가 남은 시간 · y = 스틱 앞뒤
  const jump = (lunge, y, v0 = 0) => { const G = newRound({ walls: false, seed: 1, weapon: 'rapier', weapon2: 'longsword', gap: 2.2 }); for (let i = 0; i < 120; i++) G.step(); const f = G.player, c = f.cmdVel, w = f.forward(c.clone()); c.copy(w).multiplyScalar(v0); const a = c.clone(); f.skill.lunge = lunge; f.move.set(0, y); f.driveBalance(DT); const d = f.cmdVel.distanceTo(a); G.world.free(); return d; };
  const walk = GAIT.goAccel * DT + 1e-9;
  assert.ok(jump(0.2, 0.9) > 0.5); // 내딛는 동안 앞으로
  assert.ok(jump(0, 0.9) <= walk); // 그냥 걷기
  assert.ok(jump(0.2, -0.5) <= walk); // 물러나는 스틱
  assert.ok(jump(0.2, 0.2, 0.8) <= GAIT.stopDecel * DT + 1e-9); // 느려지는 쪽
  const on = SKILL.lungeGo; SKILL.lungeGo = 0; assert.ok(jump(0.2, 0.9) <= walk); SKILL.lungeGo = on;
});

test('AI 는 공격 · 비기일 때만 몸이 칼과 함께 나간다 — 막거나 지켜보며 손을 빨리 옮긴 것은 걷기의 한도 그대로', () => {
  const jump = (mode) => { const G = newRound({ walls: false, seed: 1, weapon: 'rapier', weapon2: 'longsword', gap: 2.2 }); for (let i = 0; i < 120; i++) G.step(); const f = G.enemy; f.cmdVel.set(0, 0, 0); f.aiCtl.mode = mode; f.skill.lunge = 0.2; f.move.set(0, 0.9); f.driveBalance(DT); const d = f.cmdVel.length(); G.world.free(); return d; };
  for (const m of ['attack', 'secret']) assert.ok(jump(m) > 0.5, m);
  for (const m of ['defend', 'withdraw', 'watch']) assert.ok(jump(m) <= GAIT.goAccel * DT + 1e-9, m);
});
