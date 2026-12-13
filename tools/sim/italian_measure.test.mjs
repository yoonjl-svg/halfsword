// 이탈리아 무기 간격 — 찌르기 잣대 시험 (10/25 — 파펜하이머 들임 중 '간격 생성기가 이탈리아 무기를 못 잼' · docs/strike/italian_measure_2026-10-25.md):
//  간격 생성기(weapon_measure.mjs measureAll — 분노의 베기)는 이탈리아 자세표 무기를 깨진 값으로 잰다(대본 베기 — 기록 §2).
//  이탈리아 유파 무기는 찌르기 잣대(measureThrust — 3번 자세 탭 찌르기 · 칼날 70 % 지점 · 같은 실행 롱소드 찌르기 비율)로 잰다 — 찌르기 잣대 줄(ITALIAN_THRUST)이 그 비율인지,
//  그 줄이 손 표에 들어가는지,
//  잣대가 팔 두 판에서 같은지, 분노의 베기 잣대가 그대로 재는 한손 무기(세이버)에서 손 표와 맞는지 본다.
//  node --test tools/sim/italian_measure.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from './harness_m.mjs';
import { measureThrust, rulerOf } from './weapon_measure.mjs';
import { MEASURED, CUT_TIME_30, ITALIAN_THRUST } from '../../src/weapon_measured.js';

const { JOINTS, ARENA, THRUST } = CONFIG;
const withSets = (L, fn) => {
  const old = L.map(([o, k]) => o[k]);
  L.forEach(([o, k, v]) => (o[k] = v));
  try {
    return fn();
  } finally {
    L.forEach(([o, k], i) => (o[k] = old[i]));
  }
};
// 생성기 실행과 같은 조건 (with_config ARENA.startHold=0) · 줄을 잰 10/25 판의 과녁 몸 AI 반응(AI_REACT.face) 게임 0.2 s —
//  표준 시간(10/25 22:3x) 뒤 그 값이 실제 0.2 s(게임 0.22)라 서 있는 과녁 몸이 도는 늦음이 달라져 롱소드 잣대가 5 mm 짧게 재진다(비율 0.35 %).
//  잰 값(ITALIAN_THRUST 줄)은 그대로 두고(docs/strike/time_standard_2026-10-25.md §2 '잰 값') 이 시험은 잰 때의 조건으로 생성기를 돌린다
//  11/12: 사람 레이피어 손 매핑 잣대(무기별 바탕 표 — docs/strike/arm_reach_audit_2026-11-12.md)는 3번 자세 탭 찌르기 70 % 지점을 0.35 % 짧게 재(1.98 → 1.973 m) 줄은 그대로
const HOLD0 = [[ARENA, 'startHold', 0], [CONFIG.AI_REACT, 'face', 0.2]];
const IT = ['rapier', 'dartagnan', 'balisarda', 'pappenheimer'];

test('잣대 고르기: 이탈리아 유파 무기(파펜하이머 포함)만 찌르기 · 나머지는 분노의 베기 · 강제 둘', () => {
  for (const id of IT) assert.equal(rulerOf(id), 'thrust', id);
  for (const id of ['longsword', 'kriegsmesser', 'hwando', 'falchion', 'qinggang', 'zweihander']) assert.equal(rulerOf(id), 'zornhau', id); // (11/19 사브르 · 에스톡 → 크릭스메서 · 환도 — 재기에 estoc · sabre 를 쓰지 않음)
  assert.equal(rulerOf('rapier', 'zornhau'), 'zornhau');
  assert.equal(rulerOf('hwando', 'thrust'), 'thrust');
});

test('손 표: 이탈리아 넷은 찌르기 잣대 줄 (사장님 10/25 22:1x \'전부 새 값으로\')', () => {
  for (const id of IT) {
    assert.deepEqual(MEASURED[id], ITALIAN_THRUST.MEASURED[id], id);
    assert.equal(CUT_TIME_30[id], ITALIAN_THRUST.CUT_TIME_30[id]);
  }
});


// 12/13 다시 못박음(새 몸 기준 — 기록 docs/strike/physics2_notes/r55_goals.md §15-53 ③): 레이피어 한 무기 · 선 0.02 m 는 여유가 3 mm 뿐이었다(옛 몸 0.0172 → 새 몸 0.0203).
//  이탈리아 넷(IT)을 모두 재어 평균은 0.02 m 그대로(잰 0.0140 · 옛 몸 0.0199), 무기 하나는 0.025 m(잰 0.0203 · 0.0218 · 0.0081 · 0.0059 — 가장 큰 값에 옛 선과 같은 3 mm 쯤 여유 · 옛 몸 가장 큰 0.0255)
//  — 한 무기에 묶지 않고 잣대 전체를 본다.
//  고장 내 본 값: 자연스러운 것을 못 찾았다 — 팔 규칙 일곱(elbowSwivel · swivelThrust · wristGuard · wristFE · kElbow · kWrist · oneTipFold)을 더 바꾼 팔 판과 견줘도 넷 평균이 0.016 을 넘지 않는다(잣대가 튼튼함).
//  선이 무는지는: 무기 하나 선을 옛 값 0.02 로 두면 레이피어(0.0203) · 다르타냥(0.0218)이 깨지고, 평균 선을 0.014 로 두면 평균(0.0140)이 깨진다.
const ARM_MEAN_MAX = 0.02; // m — 팔 두 판 차이의 이탈리아 넷 평균
const ARM_EACH_MAX = 0.025; // m — 무기 하나의 차이
const ARM_OLD = [[JOINTS, 'swivelHuman', 0], [JOINTS, 'wristPronate', 0]];
test('찌르기 잣대는 팔 두 판(사람 팔 범위 swivelHuman · 엎친 손 wristPronate 켬 · 끔)에서 0.02 m 안으로 같다 — 분노의 베기 잣대처럼 팔 규칙에 깨지지 않음', () => {
  withSets(HOLD0, () => {
    const diffs = IT.map((id) => {
      const now = measureThrust(id).raw;
      const old = withSets(ARM_OLD, () => measureThrust(id).raw);
      assert.ok(Math.abs(now - old) < ARM_EACH_MAX, `${id} 70 % 지점 지금 ${now.toFixed(3)} · 전 팔 ${old.toFixed(3)} m — 무기 하나 ${ARM_EACH_MAX} m 안`);
      return Math.abs(now - old);
    });
    const mean = diffs.reduce((a, x) => a + x, 0) / diffs.length;
    assert.ok(mean < ARM_MEAN_MAX, `이탈리아 넷 평균 ${mean.toFixed(4)} m (${diffs.map((x) => x.toFixed(4)).join(' · ')}) — ${ARM_MEAN_MAX} m 안`);
  });
});

test('맞춰 봄: 분노의 베기 잣대가 그대로 재는 청강검(11/19 세이버 → 청강검 — 재기에 sabre 를 쓰지 않음)은 찌르기 잣대로도 손 표 contact 와 0.06 m 안', () => {
  withSets(HOLD0, () => {
    // 11/19 세이버(1.427 · 표 1.39 — +0.037) 대신: 청강검 −0.013 · 팔치온 +0.026 · 환도 −0.069 · 크릭스메서 −0.112(두손) — 한손 곧은 칼 청강검으로 (동방 대표 무기)
    const k = measureThrust('qinggang').raw / measureThrust('longsword').raw;
    assert.ok(Math.abs(MEASURED.longsword[0] * k - MEASURED.qinggang[0]) < 0.06, `청강검 찌르기 잣대 ${(MEASURED.longsword[0] * k).toFixed(3)} · 손 표 ${MEASURED.qinggang[0]}`);
  });
});
