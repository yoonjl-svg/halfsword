// 찌르기 박힘 · 무시됨 고침 시제품 · 사람 탭 찌르기 몸 싣기 시험 (사장님 11/15 '지금 찌르기가 좀 이상해. 상대 몸에 박혀서 안 뽑히기도 하고 그러다 칼을 떨어뜨리기도 함.
//  공격이 종종 무시될 때도 있어.' · '베기에 비해 동작이 너무 작고 느린 거 같아 … 모든 찌르기 동작을 강화하고 좀 빠르게 혹은 힘있게' — 기록 docs/strike/thrust_stuck_2026-11-15.md):
//   약화 배율은 상처에만 · 다 쓴 박힘 풀기 · THRUST.drive(사람 탭 찌르기 당김 · 몸 싣기 — AI 는 THRUST.driveAi 따로)
//   11/16 묶음 P(사장님 '묶음 P 넣어.') · drive 3 기본
//  node --test tools/sim/thrust_stuck.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, newRound, THREE } from './harness_m.mjs';
import { thrustDrive } from '../../src/skill.js';

const ST = CONFIG.STRIKE;
const TH = CONFIG.THRUST;

/** 지어낸 맞음 하나 (it_outbox.test.mjs '판정 자리'와 같은 꼴 — 판을 돌리지 않음): 사람 이탈리아 레이피어의 칼끝이 상대 가슴으로 칼 축 방향 v m/s · 가르는 길(passing)로 strike 한 번 */
function forged(tap, v) {
  const G = newRound({ walls: true, seed: 3, weapon: 'rapier', weapon2: 'longsword' });
  try {
    for (let i = 0; i < 3; i++) G.step();
    const P = G.player, A = G.enemy;
    P.cacheState();
    A.cacheState();
    P.skill.tap = tap;
    const s = P.cache.sword;
    s.w.set(0, 0, 0);
    const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(s.q);
    s.v.copy(ax).multiplyScalar(v);
    const pr = { w: { fighter: P, part: 'blade' }, v: { fighter: A, part: 'chest', kind: 'chest' } };
    const tip = s.p.clone().addScaledVector(ax, P.weaponCfg.hiltLength + P.weaponCfg.bladeLength);
    return G.combat.strike(pr, tip, true);
  } finally {
    G.world.free();
  }
}

test('기본값: 다 쓴 박힘 풀기 켬(사장님 11/15 결정 \'3-1과 3-2만 해\') · 몸 싣기 3 · 약화 배율 상처만 켬(사장님 11/16 결정 \'묶음 P 넣어.\') — 확인표 4440 ~ 4448 · 4570 ~', () => {
  assert.equal(TH.driveChamber, 0.3, '걸음 사다리 0.3');
  assert.equal(TH.driveStep, 0.45, '걸음 사다리 0.45');
});



test('약화 배율(비껴서며 찌르기 0.5)은 상처에만: physE = 판정 에너지 ÷ 0.5 · 판정 문턱 · 박힘은 physE 로 셈 · 보통 찌르기는 배율 없음(physE 없음)', () => {
  const K = CONFIG.IT_OUTBOX.inqMul;
  assert.equal(K, 0.5);
  // 보통 탭 찌르기: 배율 없음 (약화 배율 0.8 은 12/01 없앰) — physE 가 붙지 않고 박힘은 energy 로
  for (const v of [6, 8]) {
    const r = forged({}, v);
    assert.ok(r && r.type === 'stab' && r.itThrust === undefined && r.physE === undefined, `보통 찌르기 ${v} m/s`);
    assert.equal(r.stuck, r.energy <= r.absorb);
  }
  // 느린 맞음: 판정 에너지는 문턱 밑이지만 배율 전 에너지는 문턱 위 — 판정이 남(무시되지 않음)
  const lo = forged({ uniqTech: 'inquartata' }, 4);
  assert.ok(lo, '판정 문턱은 physE 로 — 무시되지 않음');
  assert.ok(lo.energy < ST.minEnergy && lo.physE >= ST.minEnergy, `energy ${lo.energy} physE ${lo.physE}`);
  // 빠른 맞음: 판정 에너지로는 박힐 값(≤ absorb)이지만 배율 전 에너지가 넘음 — 안 박힘
  const hi = forged({ uniqTech: 'inquartata' }, 8);
  assert.ok(hi && hi.type === 'stab' && hi.itThrust.k === K);
  assert.ok(hi.energy <= hi.absorb && hi.physE > hi.absorb, `energy ${hi.energy} physE ${hi.physE} absorb ${hi.absorb}`);
  assert.equal(hi.stuck, false, '박힘은 physE ≤ absorb');
  for (const r of [lo, hi]) assert.ok(Math.abs(r.physE - r.energy / K) < 1e-9, `physE ${r.physE} energy ${r.energy}`);
  assert.ok(Math.abs(hi.physE - forged({}, 8).energy) < 1e-9, 'physE = 같은 맞음의 배율 없는 에너지');
});


test('THRUST.drive 겹침 막기 (사장님 11/15 \'런지가 이탈리아 보법이나 런지와 겹쳐서 움직임이 이상해지는지 확인 필요\'): 이탈리아 잰 런지 · 걷던 몸은 제 걸음 그대로 · 리솔루토가 탭 런지를 덮지 않음 · 옆걸음 뒤 오래 안 머묾', async () => {
  const { sceneRun } = await import('./thrust_drive_check.mjs');
  const it0 = await sceneRun({ school: 'italian', weapon: 'rapier', scene: 'stand', drive: 0 });
  const it3 = await sceneRun({ school: 'italian', weapon: 'rapier', scene: 'stand', drive: 3 });
  assert.equal(it3.taps[0].reqFwd, it0.taps[0].reqFwd, '이탈리아는 잰 런지 그대로 (0.45 로 바꾸지 않음)');
  const de3 = await sceneRun({ school: 'german', weapon: 'longsword', scene: 'stand', drive: 3 });
  assert.equal(de3.taps[0].reqFwd, 0.45, '선 몸 보통 탭은 몸 싣기 걸음');
  assert.equal(de3.reqs.filter((e) => e.src === 'tap').length, 1, '탭 하나에 걸음 부탁 하나');
  const cn3 = await sceneRun({ school: 'chinese', weapon: 'hwando', scene: 'walk', drive: 3 });
  assert.equal(cn3.taps[0].reqPush, null, '걷던 몸은 몸 실림 없이 (걸음 길이만)');
  const riso = await sceneRun({ school: 'italian', weapon: 'rapier', scene: 'riso', drive: 3 });
  assert.equal(riso.taps[0].an.stack, false, '리솔루토 걸음이 탭 런지를 덮지 않음 (런지를 딛은 뒤 탭이 끝남)');
  const ib = await sceneRun({ school: 'iberian', weapon: 'zweihander', scene: 'side', drive: 3 });
  assert.ok(ib.taps[0].freeze < 0.3, `옆걸음 뒤 탭: 런지 발이 뜨기 전엔 안 머묾 — ${ib.taps[0].freeze} s`);
});
