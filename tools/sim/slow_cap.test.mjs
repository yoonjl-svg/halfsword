// 느려짐 배율이 걷는 한도 뒤에도 듣는다 (N-057 · 12/16 사장님 '권하는 대로 진행하마.' · 수 '지침 0.8, 크게 지침 0.5로 해. 나머지는 그대로 둬.')
//  지침 · 판금 배율은 '가려는 속도'에만 곱해지고 그 뒤에 다리 한도(GAIT.legVmax 1.1 m/s)로 잘려, 성한 앞걸음과 같은 빠르기로 걸었다(gait.js capTick 앞).
//  실제 몸으로 서 있다가 스틱을 다 민 채 걷게 하고 3 ~ 5 s 의 평균 빠르기를 성한 앞걸음과 견준다 — 고치기 앞에는 두 줄 모두 깨진다(지침 0.98 · 판금 0.99 배).
//  뒷걸음 배율 0.7 은 여기서 안 봄: 한도 뒤에 곱한 꼴은 제풀에 넘어짐이 늘어 뺐다(12/29 사장님 '그래' · gait.js capTick). 이탈리아 뒷걸음의 시험(it_back_cap)은 아는 깨짐으로 남음.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAMINA, ARMOR, GAIT } from '../../src/config.js';
import { newRound, AI } from './harness_m.mjs';

function walk({ sp = 1, plate = false } = {}) {
  const G = newRound({ walls: false, seed: 1, weapon: 'longsword', weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } });
  G.ai.update = () => {};
  const P = G.player, T0 = 2.5;
  if (sp !== 1) Object.defineProperty(P.stamina, 'speed', { get: () => sp, configurable: true });
  if (plate) P.wearsPlate = () => true;
  G.before = () => { const on = G.t >= T0; P.move.set(0, on ? 1 : 0); P.stickX = 0; P.stickY = on ? 1 : 0; };
  let p3 = null, u = null, d = null;
  while (G.t < T0 + 5) {
    G.step();
    assert.equal(P.state, 'stand', `넘어짐 t ${G.t.toFixed(2)}`);
    if (G.t < T0 + 3) continue;
    const c = P.bodies.pelvis.translation();
    if (!p3) { p3 = { x: c.x, z: c.z }; const f = P.forward(); u = { x: f.x, z: f.z }; }
    d = (c.x - p3.x) * u.x + (c.z - p3.z) * u.z;
  }
  G.world.free();
  return d / 2;
}

test('지친 몸 · 판금은 성한 앞걸음보다 그 배율만큼 실제로 느리게 걷는다 (긴칼 · 3 ~ 5 s 평균)', () => {
  const v0 = walk();
  assert.ok(v0 > 0.95 * GAIT.legVmax && v0 < 1.1 * GAIT.legVmax, `성한 앞걸음 ${v0.toFixed(2)} m/s (다리 한도 ${GAIT.legVmax})`);
  const near = (v, k, name) => assert.ok(v / v0 > k - 0.1 && v / v0 < k + 0.1, `${name}: ${v.toFixed(2)} / ${v0.toFixed(2)} = ${(v / v0).toFixed(2)} (배율 ${k})`);
  near(walk({ sp: STAMINA.moveTired }), STAMINA.moveTired, '지침');
  near(walk({ sp: STAMINA.moveSevere }), STAMINA.moveSevere, '크게 지침');
  near(walk({ plate: true }), ARMOR.moveMul, '판금');
});
