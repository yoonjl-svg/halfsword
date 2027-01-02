// 덜 넘어지는 몸 (물리 3.0 1 바퀴 · 사장님 01/01): ① 모든 몸의 다리 관절 힘 한도 = 처음 값(11/26)의 1.6 배 ② 일본 걸음 · 이탈리아 걸음(2 바퀴 01/02)은 달아남 제동을 0.1 m 벗어난 때부터.  node --test tools/sim/less_fall.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, newRound } from './harness_m.mjs';

const { LEGS, AID, GAIT } = CONFIG;
const round = (weapon) => { const G = newRound({ walls: true, seed: 1, weapon, weapon2: weapon }); for (let i = 0; i < 360; i++) G.step(); return G; };

test('다리 힘: 아홉 칸 모두 처음 값의 1.6 배이고 걸음이 읽는 엉덩이의 버팀도 그만큼', () => {
  const first = { hipFlex: 250, hipAbd: 150, hipRot: 70, kneeExt: 250, kneeFlex: 130, anklePlantar: 250, ankleDorsi: 60, ankleInv: 50, ankleRot: 40 };
  assert.deepEqual(Object.keys(LEGS.limit).sort(), Object.keys(first).sort());
  for (const [k, v] of Object.entries(first)) assert.ok(Math.abs(LEGS.limit[k] - v * 1.6) < 1e-9, `${k} ${LEGS.limit[k]}`);
  const f = round('longsword').player, D = f.legDrive, L = D.legs.F, up = f.totalMass + (f.armed && f.sword ? f.sword.mass() : 0) - f.bodies[L.thighN].mass() - f.bodies[L.shinN].mass() - f.bodies[L.footN].mass();
  assert.ok(Math.abs(D.hipReach('F') / D.strengthOf('F') - 400 / (up * 9.81)) < 1e-3);
});

test('달아남 제동: 일본 · 이탈리아 걸음은 실제 0.1 m 부터 · 다른 유파는 0.35 m 부터 · 상한 0.2 배와 세게 맞으면 꺼짐은 그대로', () => {
  // 몸이 실제로 m 만큼 벗어났다고 두고 제동 한 스텝 → 건 힘(체중의 배). 골반은 다리 목표와 다르게 움직이는 중
  const brake = (G, m, off = 0) => { const f = G.player; f.state = 'stand'; f.sitTime = 0; f.aidFleeOff = off; f.aidFleeCv = null; f.offBalance = m * f.swayScale; f.bodies.pelvis.setLinvel({ x: 2, y: 0, z: 0 }, true); assert.equal(f.openHold, false); f.driveAid(1 / 240); const e = f.aidRec.fleeBrake; return e?.on ? Math.hypot(e.fx, e.fz) / f.aidMg : 0; };
  const J = round('uchigatana'), I = round('rapier'), D = round('longsword');
  for (const f of [J, I]) { assert.equal(brake(f, 0.09), 0); assert.ok(brake(f, 0.11) > 0.05); }
  assert.equal(brake(D, 0.11), 0); assert.equal(brake(D, GAIT.hurryFrom - 0.01), 0); assert.ok(brake(D, GAIT.hurryFrom + 0.01) > 0.05);
  for (const m of [0.11, 0.3, 0.8]) for (const f of [J, I]) assert.ok(brake(f, m) <= 0.2 + 1e-6);
  assert.equal(AID.fleeMax, 0.2);
  assert.equal(brake(J, 0.3, 0.5), 0, '세게 맞은 뒤 꺼져 있는 동안');
});
