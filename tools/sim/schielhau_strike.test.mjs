// 곁눈 베기(셸하우) 길 다시 그림 시험 (10/25 08:0x 사장님 '셸하우 3번 — 맞는 순간 손목이 사람 범위 안 · 손목 교정 전처럼 세게' — docs/strike/wrist_audit_2026-10-24.md §13):
//   UNIQUE_ASSIST.schielPath 1(기본): AI 곁눈 베기 = schools.js schielhau redraw(길 점 + 길 덧칸 — 칼끝 들기 · 손 뻗기 · 손 돌리기) · 0 = 10/25 전 길(옛 꼴이 다시 보여야 시험이 산다).
//   사람 쪽(10/25 18:0x 사장님 '같은 길 입혀' — UNIQUE_ASSIST.schielPlayer 1(기본)): 강화동작 곁눈 베기의 잣대 길(uniqueDef)이 다시 그린 길 · 같은 덧칸(PlayerUniqueAssist.planStep —
//    손가락이 그 길 위 어디쯤인지로 섞음) · 0 = 옛 길 잣대 · 덧칸 없음(18:0x 전 판). 덧칸 없는 기술은 techPlan 이 늘 null.
//   사람 곁눈 베기 세기 손잡이 UNIQUE_ASSIST.schielPlayerK (18:5x '50% 세기' 조건부 — 기본 1): 같은 길인 사람 곁눈 베기의 칼날 상처 심각도만 × k — 물리 · 손목 그대로 · AI 그대로.
//   사람 칼끝 들기 UNIQUE_ASSIST.schielPlayerTip (사장님 10/25 20:2x 결정 — 기본 1 = AI 와 같은 셋): 0 = 시험용 — 사람 덧칸은 손 뻗기 · 손 돌리기만.
//  node --test tools/sim/schielhau_strike.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, newRound, DT, AI } from './harness_m.mjs';
import { duelRun, duelSummary, playerRun, tsubameRun, tsubameSummary, holdLow } from './schielhau_strike.mjs';
import { TRADITIONS } from '../../src/schools.js';
import { PLAYER_UNIQUE, uniqueDef, PlayerUniqueAssist } from '../../src/unique_assist.js';

const UA = CONFIG.UNIQUE_ASSIST;
const schielOf = (ai) => ai.school.tech.find((t) => t.name === 'schielhau');

test('값 · 자료 꼴 (기본 켬 · 놓는 시간 0.2 s — 시간 사다리 · 덧칸은 [from, ...path] 점마다 셋 · from 은 0)', () => {
  assert.equal(UA.planRelease, 0.2);
  const u = TRADITIONS.german.unique.find((x) => x.name === 'schielhau');
  assert.ok(u.redraw?.path?.length && u.redraw.plan?.length);
  assert.equal(u.redraw.plan.length, u.redraw.path.length + 1);
  for (const p of u.redraw.plan) assert.equal(p.length, 3);
  assert.deepEqual(u.redraw.plan[0], [0, 0, 0]); // 베기 시작에서 덧칸이 튀지 않게
  assert.deepEqual(u.path, [[0.22, 0.36], [0.06, 0.2], [0.0, 0.03]]); // 옛 길은 그대로 남김 (스위치 0 · 사람 강화 잣대)
});

test('AI 꾸러미: 켜면 다시 그린 길 · 덧칸 · 끄면 옛 길 · 덧칸 없음 — 사람 잣대 길: 둘 다 켜면 다시 그린 길 · 덧칸 · schielPlayer 0 이나 schielPath 0 이면 옛 길 · 덧칸 없음', () => {
  const u = TRADITIONS.german.unique.find((x) => x.name === 'schielhau');
  const mk = () => {
    const G = newRound({ seed: 3, weapon: 'longsword', weapon2: 'longsword', persona: { proficiency: 4 } });
    const t = schielOf(G.ai);
    G.world.free();
    return t;
  };
  const on = mk();
  assert.deepEqual(on.path, u.redraw.path);
  assert.deepEqual(on.plan, u.redraw.plan);
  assert.deepEqual(on.from, u.from);
  const e = PLAYER_UNIQUE.german.find((x) => x.name === 'schielhau');
  const both = uniqueDef('german', e);
  assert.deepEqual(both.pts, [u.from, ...u.redraw.path]);
  assert.deepEqual(both.plan, u.redraw.plan);
});

test('사람 덧칸 셈: 손 목표를 다시 그린 길에 비춘 자리로 섞음 · 뒤로 가지 않음 · 길 끝을 지나면 끝 점 값 · 강화가 끝나면 planRelease 에 걸쳐 0 · 끄면 늘 null', () => {
  const G = newRound({ seed: 7, weapon: 'longsword', weapon2: 'longsword' });
  try {
    const P = G.player;
    const HD = Math.PI / 180;
    const uq = new PlayerUniqueAssist(P, { names: new Set(['schielhau']) });
    const e = uq.list.find((x) => x.name === 'schielhau');
    const U = e.U;
    const L = U.plan;
    const fire = () => (uq.r = { e, U, part: 1, t: 0, travel: 0, len: 0.7, stepAsked: true });
    fire();
    // 첫 토막 가운데
    P.handOffset.set((U.pts[0][0] + U.pts[1][0]) / 2, (U.pts[0][1] + U.pts[1][1]) / 2);
    uq.planStep(DT);
    assert.ok(Math.abs(P.techPlan.reach - (L[0][1] + L[1][1]) / 2) < 1e-9);
    assert.ok(Math.abs(P.techPlan.tilt - ((L[0][0] + L[1][0]) / 2) * HD) < 1e-9); // 기본: AI 와 같은 덧칸 셋
    assert.ok(Math.abs(P.techPlan.turn - ((L[0][2] + L[1][2]) / 2) * HD) < 1e-9);
    // 길 끝 너머(손가락은 분노의 베기처럼 더 긋는다) = 끝 점 값 · 손이 되돌아가도 그대로
    const z = U.pts[U.pts.length - 1];
    P.handOffset.set(z[0] - 0.3, z[1] - 0.3);
    uq.planStep(DT);
    const end = L[L.length - 1];
    assert.ok(Math.abs(P.techPlan.reach - end[1]) < 1e-9 && Math.abs(P.techPlan.turn - end[2] * HD) < 1e-9);
    P.handOffset.set(U.pts[0][0], U.pts[0][1]);
    uq.planStep(DT);
    assert.ok(Math.abs(P.techPlan.reach - end[1]) < 1e-9);
    // 강화 끝 → 놓음
    uq.r = null;
    let steps = 0;
    while (P.techPlan && steps < 1000) {
      uq.planStep(DT);
      steps++;
    }
    assert.ok(Math.abs(steps * DT - UA.planRelease) <= 2 * DT, `놓는 데 ${steps * DT} s`);
  } finally {
    G.world.free();
  }
});

test('덧칸 셈: 토막에서 손이 간 몫만큼 섞음 · 따라 베기는 끝 점 값 · 끝나면 planRelease 에 걸쳐 0 · 덧칸 없는 기술은 null', () => {
  const G = newRound({ seed: 5, weapon: 'longsword', weapon2: 'longsword', persona: { proficiency: 4 } });
  try {
    const ai = G.ai;
    const me = G.enemy;
    const t = schielOf(ai);
    const P = t.plan;
    ai.mode = 'attack';
    ai.tech = t;
    ai.feint = null;
    ai.phase = 'strike';
    ai.path.length = 0;
    for (const p of t.path) ai.path.push(p.slice());
    // from → path[0] 의 가운데
    me.handOffset.set((t.from[0] + t.path[0][0]) / 2, (t.from[1] + t.path[0][1]) / 2);
    ai.techPlanStep(DT);
    const HD = Math.PI / 180;
    assert.ok(Math.abs(me.techPlan.reach - (P[0][1] + P[1][1]) / 2) < 1e-9);
    assert.ok(Math.abs(me.techPlan.tilt - ((P[0][0] + P[1][0]) / 2) * HD) < 1e-9);
    assert.ok(Math.abs(me.techPlan.turn - ((P[0][2] + P[1][2]) / 2) * HD) < 1e-9);
    // 따라 베기 = 끝 점
    ai.phase = 'follow';
    ai.techPlanStep(DT);
    const L = P[P.length - 1];
    assert.ok(Math.abs(me.techPlan.reach - L[1]) < 1e-9 && Math.abs(me.techPlan.tilt - L[0] * HD) < 1e-9);
    // 끝남 → 놓음
    ai.mode = 'watch';
    ai.phase = 'ready';
    let steps = 0;
    while (me.techPlan && steps < 1000) {
      ai.techPlanStep(DT);
      steps++;
    }
    assert.ok(Math.abs(steps * DT - UA.planRelease) <= 2 * DT, `놓는 데 ${steps * DT} s`);
    // 덧칸 없는 기술
    ai.mode = 'attack';
    ai.phase = 'strike';
    ai.tech = ai.school.tech.find((x) => !x.plan && x.kind === 'cut');
    ai.techPlanStep(DT);
    assert.equal(me.techPlan, null);
  } finally {
    G.world.free();
  }
});



// 12/13 다시 못박음(새 몸 기준 — 기록 docs/strike/physics2_notes/r55_goals.md §15-54 ①): 낡은 것은 제비 베기가 아니라 장면의 걸음이다 —
//  새 몸의 일본 걸음은 스틱 0.45 로 걸어 들어가다 닿는 거리에 들기 앞에 넘어지는 판이 있다(세운 거리 열두 가지 가운데 2 ~ 3 · 옛 몸 0 · 이 장면은 12.4 s 에 넘어져 한 벌 0).
//  그 흠은 따로 적고(시간을 늘려 덮지 않음) 이 줄은 다가가는 스틱 0.7(열두 판 모두 듦)로 본다. 씨앗은 봇의 주사위(빠르기 · 흔들림)를 바꾼다 — 셋.
//  전제를 줄로: 첫 한 벌 앞에 넘어지지 않음. 잰 값(씨앗 1 · 2 · 3): 한 벌 5 · 4 · 4 · 제비 베기 2 · 2 · 2 · 아래 칼 닿음 0.
//  고장 내 본 값: 다가가는 스틱을 0.45 로 되돌림 → '첫 한 벌 앞에 넘어짐' 깨짐 · ghostDown 을 끔 → 아래 칼 닿음 3 ~ 4 로 깨짐.
// 12/29 '아래 칼 닿음'의 셈을 이름대로 손이 칼을 쥐고 휘두르는 동안(P.handHeld)의 닿음으로 좁힘 (사장님 12/29 '시험 고쳐 넣기' — 감사가 여쭌 '깨진 시험의 세는 구간을 고쳐서 느려짐 배율 고침과 함께 넣을까요?'의 답):
//  ghostDown 은 손가락 길이 남은 동안만 아래 칼을 지나가게 하는데, 도구의 downContacts 는 길이 끝난 뒤 0.3 s 까지 세어 거두는 칼이 스친 것도 '아래 칼'로 셌다. 일본 걸음 0.70 이 듣게 되자(gait.js capTick) 첫 칼이 7.13 → 7.74 s 로 늦어지고
//  거리와 때가 바뀌어, 씨앗 2 에서 거두는 칼이 머리를 스쳐(놓은 뒤 · 세기 0.73) 이 줄이 깨졌다. 값을 본 뒤에 고친 줄이다. 도구(schielhau_strike.mjs)의 셈은 그대로 — 그 값을 쓰는 다른 도구는 안 바뀜.
//  놓은 뒤의 닿음은 이 줄이 더는 안 본다(씨앗 1 ~ 16: 고치기 앞 몸 0 판 · 뒤 2 판). 잰 값(씨앗 1 · 2 · 3): 한 벌 5 · 4 · 4 · 제비 베기 2 · 2 · 2 · 휘두르는 동안 닿음 0. 고장 내 본 값: ghostDown 을 끔 → 휘두르는 동안 닿음 4 · 4 · 4 로 깨짐.
//  위 12/13 의 고장 가운데 '스틱 0.45'는 지금 몸에서는 안 깨진다(이 고침 앞의 본판에서도 — 0.45 로도 넘어지지 않고 듦 · 그 걸음은 아래 줄이 따로 본다).
const TSU_SEEDS = [1, 2, 3];
const TSU_APPROACH = 0.7;
test('제비 베기 견줌 판 (10/25 20:3x — 재기 도구만): 정수리 내려베기 → 곧장 위로 한 벌이 제비 베기로 강화됨 · ghostDown 이면 아래 칼 맞음 없음 · 게임 값 그대로', () => {
  for (const seed of TSU_SEEDS) {
    let first = false, fellBefore = false, strokeHits = 0, seen = null;
    const r = tsubameRun(seed, { immortal: true, dur: 14, ghostDown: true, approach: TSU_APPROACH, onStep: (G0, P, cur) => {
      if (cur) first = true; else if (!first && P.state !== 'stand') fellBefore = true;
      if (cur?.down && seen !== cur) { seen = cur; if (P.handHeld) strokeHits++; } // 벌마다 첫 닿음이 휘두르는 동안 났나
    } });
    const d = tsubameSummary([r]);
    assert.equal(fellBefore, false, `전제 — 씨앗 ${seed}: 첫 한 벌 앞에 넘어짐`);
    assert.ok(d.combos >= 2, `씨앗 ${seed}: 한 벌 ${d.combos}`);
    assert.ok(d.firedCombos >= 1, `씨앗 ${seed}: 제비 베기 ${d.firedCombos} / ${d.combos}`);
    assert.equal(strokeHits, 0, `씨앗 ${seed}: 아래 칼 닿음(휘두르는 동안)`);
  }
});

// 12/13 새 줄 — 되살릴 과녁(총괄 12/13 · 기록 docs/strike/physics2_notes/r55_goals.md §15-54 ①): 위 견줌 판의 장면이 본디 쓰던 걸음.
//  일본 걸음(우치가타나) 사람 몸이 스틱 0.45 로 가만히 선 상대(위 도구처럼 칼을 낮게 붙잡음 — 몸에 안 닿음)에게 걸어 들어가 가슴 사이 1.6 m 에 들 때까지 넘어지지 않는가.
//  옛 몸은 세운 거리 열둘 모두 듦. 새 몸(12/13 본판)은 열둘 가운데 셋(5.2 · 5.4 · 5.6 m)이 들기 앞에 넘어짐 — 스틱 0.7 · 1.0 은 열둘 모두 듦. 상대는 가만히 있어 씨앗이 판을 바꾸지 않으므로 세운 거리로 판을 가른다.
const WALK_GAPS = [5.0, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.0, 6.1]; // 세운 가슴 사이 (m)
const WALK_STICK = 0.45; // 다가가는 스틱 (위 도구의 기본 approach)
const WALK_IN = 1.6; // 든 것으로 치는 가슴 사이 (m)
const WALK_T = 16; // 판 길이 (s — 옛 몸은 가장 먼 6.1 m 도 10 s 안에 듦)
const WALK_HOLD = 1.5; // 판 시작 정지가 풀린 뒤부터 밂 (s)
function walkIn(gap) {
  const G = newRound({ walls: true, seed: 1, weapon: 'uchigatana', weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
  const P = G.player;
  const D = G.enemy;
  G.ai.update = () => {};
  D.applyWound = () => {};
  let tIn = null;
  let fell = null;
  G.before = () => {
    holdLow(D);
    const y = G.t > WALK_HOLD && tIn == null ? WALK_STICK : 0;
    P.move.set(0, y);
    P.stickX = 0;
    P.stickY = y;
  };
  try {
    while (G.t < WALK_T && tIn == null && fell == null) {
      G.step();
      if (P.foeDistance() < WALK_IN) tIn = G.t;
      else if (P.state !== 'stand') fell = G.t;
    }
    return { gap, tIn, fell };
  } finally {
    G.world.free();
  }
}
test('스틱 0.45 로 걸어 들어가다 넘어지지 않음 — 일본 걸음(우치가타나) · 가만히 선 상대 · 세운 거리 열둘 12 / 12', () => {
  const R = WALK_GAPS.map(walkIn);
  const fell = R.filter((r) => r.fell != null).map((r) => `${r.gap} m (${r.fell.toFixed(1)} s)`);
  const late = R.filter((r) => r.fell == null && r.tIn == null).map((r) => `${r.gap} m`);
  assert.deepEqual(fell, [], `들기 앞에 넘어진 판 ${fell.length} / ${R.length}`);
  assert.deepEqual(late, [], `${WALK_T} s 안에 못 든 판 ${late.length} / ${R.length}`);
});
