// 사람 고유 공격 · 특수 공격 · 비기 길 시험 (11/18 — 사장님 11/17 '물리가 변하면서 고유공격, 특수공격, 비기 길이나 빠르기 같은 게 좀 달라진 거 같아' ·
//  기록 docs/strike/motion_regress_2026-11-18.md · 도구 tools/sim/motion_regress.mjs)
//  ① 이베리아 B7 이어 돌리기 칸 글: 11/17 스위치 걷기(801e1a75)가 IB_LINK.on 칸을 지우고도 글이 그 칸을 읽어 늘 옛 풍차 베기 글이던 것 — 기본 판(이어 돌리기) 글로 묶음.
//  ② 허공(상대 3.2 m · 멈춤) 수마다 걸린 시간 · 칼끝 길 · 칼끝 최고 빠르기 = 11/16 끝(54299e65)에서 잰 값 ± 5 % · 낸 이름 같음 — 스위치 걷기가 기본 판을 바꾸지 않았음을 묶음.
//  ③ 맞는 긋기(걸어 들어가 곁눈 베기)는 C 물리(79808850 — 사장님 11/17 결정)로 달라짐 — 한 번 그으면 곁눈 베기 하나만 · C 두 수가 칼끝 길을 늘림 (12/16: 'C 두 수를 빼면 11/16 값 그대로' 줄은 뺌 — 새 다리로 전제가 낡음).
//  node --test tools/sim/motion_regress.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER_UNIQUE } from '../../src/unique_assist.js';
import { STRIKE } from '../../src/config.js';
import { MOVES } from './motion_regress.mjs';

test('B7 이어 돌리기 칸 글 = 기본 판(이어 돌리기) 글 — 지운 IB_LINK.on 을 읽지 않음 (11/16 브라우저 기본 판 값)', () => {
  const e = PLAYER_UNIQUE.iberian.find((x) => x.name === 'cingir');
  assert.equal(e.hint, '이어 그으면 칼이 머리 위로 돌아 다음 칼 시작 자리로 넘어간다');
  assert.equal(e.nameKo, '이어 돌리기 (싱지르)');
  // 표 칸에 config 를 읽는 getter 가 남지 않음 (칸을 지우면 소리 없이 다른 판 글이 됨 — 교훈 §9-6)
  for (const L of Object.values(PLAYER_UNIQUE)) for (const x of L) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(x))) assert.equal(typeof d.get, 'undefined', `${x.name}.${k} getter`);
});

// 11/16 끝 (54299e65) 에서 같은 도구로 잰 값 — [dur 게임 s, path m, vmax m/s, 낸 이름] (리솔루토 path 만 11/19 — 그 줄 주석)
// 12/09 다시 못박음 (감사 N-050 · 물리 2.0 의견 12/09 r73 · 본판 커밋마다 잰 표): schielhau · imbroccata · inquartata · talhoRodeado · altib · chebuYaoji · mordschlag 일곱은
//  11/26 ~ 11/28 사장님이 넣으신 물리(새 다리 da419d10 · 다리 힘 한도 bfe67f22 · 58a9f93d · 팔 근육 안정 181d3ae8 · 손목 25 fd9809cf)로만 바뀌었고 수가 살아 있는 시간 · 낸 이름은 그대로(알티바슈 · 임브로카타의 act 만 늚).
//  '걸린 시간'은 칼끝이 잦아들 때까지라 수 뒤의 되돌림이 섞인다 — 바뀐 몫은 주로 그 구간. 옛 값(11/16)은 바로 아래 줄 주석 · 임브로카타는 다 뻗는 때가 0.60 → 0.82 s 로 늦음(따로 적음 — 런지 걸음을 기다림으로 짐작).
//  kote · risoluto 는 되살릴 과녁(얕게 침 0.58 → 0.42 m · 런지가 덜 나감 0.62 → 0.47 m)이라 옛 값 그대로 둠 — tools/sim/known_failing.tsv
//  11/16 값: schielhau 0.6/4.164/16.97 · imbroccata 0.9/1.669/8.56 · inquartata 0.308/0.927/11.91 · talhoRodeado 1.425/8.541/14.08 · altib 0.333/4.464/13.66 · chebuYaoji 1.217/5.785/12.34 · mordschlag 0.75/6.546/62.15
const PIN = {
  schielhau: [0.642, 4.283, 16.52, ['schielhau']],
  imbroccata: [0.817, 0.838, 3.23, ['imbroccata']],
  inquartata: [0.308, 1.14, 12.06, ['inquartata']],
  talhoRodeado: [1.4, 7.806, 12.82, ['talhoRodeado']], // 01/01 다시 못박음 (다리 힘 처음 값의 1.6 배 — 사장님 01/01 '모든 몸의 다리 힘을 처음에 1.6배로 해' · '너무 빡빡하게 굴지 말고 넣어'): 걸린 시간 1.575 → 1.4(−11 %) · 칼끝 길 8.065 → 7.806(−3.2 %) · 칼끝 최고 12.81 → 12.82. 수가 살아 있는 시간 0.383 s 는 그대로 — 줄어든 몫은 수가 끝난 뒤 칼끝이 잦아드는 구간. // 12/16 다시 못박음 (사장님 12/16 '권하는 대로 진행하마.' — 감사가 여쭌 묶음 1 번): 멈춤 제동(config AID.brakeMax 0.2)이 켜지며 걸린 시간 1.483 → 1.575(+6.2 %) · 칼끝 길 7.881 → 8.065(+2.3 %). 수가 살아 있는 시간 0.383 s · 칼끝 최고 12.81 m/s · 낸 이름은 그대로 — 늘어난 몫은 수가 끝난 뒤 칼끝이 잦아드는 구간(docs/strike/physics2_proto/r93/pin_values.txt)
  cingir: [1.917, 14.335, 18.05, ['cingir×1']],
  altib: [0.425, 5.757, 13.85, []],
  // kote vmax 3.69 → 3.48 (−5.7 % · dur · path 그대로) · chebuYaoji path 6.096 → 5.785 (−5.1 % · dur · vmax 그대로) — 11/26 팔 고침(fighter.js elbowSwivel 이 어깨 밧줄 밖 팔꿈치 돌림을 고르지 않음):
  //  치는 구간은 같고, 되돌림 · 친 뒤 따라가는 길에서 몸이 못 가던(밧줄 밖) 자리를 더는 시키지 않아 달라진 몫 (사람 수가 바뀐 것이 아님 — physics-2 가지 기록 docs/strike/physics2_round7_2026-11-26.md §3 · §6)
  kote: [0.842, 1.566, 3.48, ['kote']],
  tsubameGaeshi: [0.467, 2.207, 16.62, ['tsubameGaeshi']],
  gonosen: [0.15, 4.879, 69.08, ['goNoSen']],
  chebuYaoji: [1.317, 6.261, 12.84, ['chebuYaoji']], // 12/16 다시 못박음 (감사 마흔다섯째 6 — 사장님 12/16 '권하는 대로 진행하마.' 의 '같은 꼴은 감사가 가름'): 첫걸음 밀기(config AID.goMax 0.2)가 켜지며 칼끝 최고 12.11 → 12.84(+6.0 %) · 칼끝 길 6.215 → 6.261(+0.7 %) · 걸린 시간 · 살아 있는 시간 0.35 s · 낸 이름은 그대로(같은 수). 칼끝 최고는 첫걸음 크기에 따라 오르내린다 — 0(제동만) −1.6 % · 0.1 +3.3 · 0.15 +2.6 · 0.2 +6.0 · 0.25 +1.2 · 0.3 +1.8 · 0.4 +0.2 (docs/strike/physics2_proto/r93/pin_values.txt): AID.goMax 를 바꾸면 이 값도 다시 잴 것
  lianchi: [0.383, 3.19, 17.27, ['lianchi']],
  gyeoksal: [0.217, 2.325, 11.8, ['gyeoksal']],
  mordschlag: [0.758, 6.265, 53.43, ['mordschlag']],
  // 리솔루토 path 1.252 → 1.328 (+6 % · dur · vmax 그대로 — 11/19 보정 v2 묶음 A6 · 기록 human_ai_parity §10): 멈춘 상대(AI 두손 롱소드)가 사람과 같은 두손 칼 빈팔 닿는 곳 규칙(fighter.js twoHandReach)으로
  //  칼을 쥐어 상대 칼 자리가 바뀜 → 런지 칼끝이 지나는 길이 늚. 묶음 전(f000cce0)에서 상대를 사람 손가락 몸(autoGuard)으로 두면 1.323 — 같은 몸 규칙 몫(사람 수 길이 바뀐 것이 아님)
  risoluto: [0.708, 1.328, 24.8, ['andareRisoluto']],
};
const near = (a, b) => Math.abs(a - b) <= 0.05 * Math.abs(b) + 1e-9;

for (const [k, [dur, path, vmax, fired]] of Object.entries(PIN)) {
  test(`허공 ${k}: 걸린 시간 · 칼끝 길 · 칼끝 최고 = 11/16 ± 5 % · 같은 수가 남`, () => {
    const r = MOVES[k]();
    assert.ok(!r.err, r.err);
    assert.deepEqual(r.fired, fired);
    if (k === 'altib') assert.equal(r.bursts, 1, '알티바슈 포르트 비기 한 번');
    assert.ok(near(r.dur, dur), `dur ${r.dur} (11/16 ${dur})`);
    assert.ok(near(r.path, path), `path ${r.path} (11/16 ${path})`);
    assert.ok(near(r.vmax, vmax), `vmax ${r.vmax} (11/16 ${vmax})`);
  });
}

// 12/16 (사장님 '권하는 대로 진행하마.' — 감사가 여쭌 묶음 4 번 · 감사 마흔둘째 2): 'C 두 수를 빼면 11/16 값 그대로(path 2.332 · dur 0.492)' 줄을 뺌 — 그 전제(다른 까닭이 섞이지 않음)는 새 다리로 낡았음.
//  남긴 줄: 한 번 그으면 곁눈 베기 하나만 남(지금은 듀플리렌이 덧나 깨짐 — 아는 깨짐 · 되살릴 과녁) · C 두 수가 칼끝 길을 늘림.
test('맞는 긋기(걸어 들어가 곁눈 베기): 한 번 그으면 곁눈 베기 하나만 남 · C 물리 두 수(걸음 운동량 · 칼날 자리 무게)가 칼끝 길을 늘림', () => {
  const keep = { stepMass: STRIKE.stepMass, bladeW0: STRIKE.bladeW0 };
  let off;
  try {
    STRIKE.stepMass = 0;
    STRIKE.bladeW0 = 1;
    off = MOVES.schielhauNear();
  } finally {
    Object.assign(STRIKE, keep);
  }
  assert.deepEqual(off.fired, ['schielhau']);
  const on = MOVES.schielhauNear();
  assert.deepEqual(on.fired, ['schielhau']);
  assert.ok(on.path > off.path * 1.05, `C 판 path ${on.path} — 들어가며 친 칼이 몸을 더 가르고 지나감 (ae_port §4-1)`);
});
