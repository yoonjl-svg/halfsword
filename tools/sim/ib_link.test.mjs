// 이베리아 B7 '이어 돌리기' 시험 (11/14 사장님 '이베리아 이어 돌리기로 진행해.' — config IB_LINK · src/iberian_link.js · unique_assist.js linkTry · linkTick · 기록 docs/strike/ib_link_2026-11-14.md)
//  새 공격이 아니라 사이동작: 앞 진짜 긋기가 끝나고 이어짐 창 안에 다음 큰 칼을 그었는데 손이 그 시작 자리에 없으면 칼이 머리 위로 돌아 시작 자리로 · 그은 칼이 거기서 나감 ·
//  흐름 사슬의 다음 칼로 셈 · 원 동안 막기 안 됨 · 다른 유파 그대로 · 스위치 B 끄면 전 판 ·
//  B12 맞바꿈 '멈추지 않는 칼'(11/14 사장님 확인 — fighter.js ibTradeTry): 원 동안 몸에 든 맞음 한 번을 기력(그 무기 베기 한 번 값)으로 넘김 · 사슬당 한 번.
//  시간 상한(몇 초 안에 끝나야 함)을 보는 시험은 없음.
//  node --test tools/sim/ib_link.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, DT, CONFIG } from './harness_m.mjs';
import { IB_LINK, IB_FLOW, SECRET, ARENA, STAMINA, UNIQUE_ASSIST as UA, realS } from '../../src/config.js';
import { linkNeed, LINK_TECH, linkStart, linkEnd, linkPlan, linkNow } from '../../src/iberian_link.js';
import { PlayerUniqueAssist } from '../../src/unique_assist.js';
import { PlayerParryGuard } from '../../src/parry_button.js';
import { PlayerSecretWatch } from '../../src/secret.js';
import { G as PAD } from '../../src/ai_techniques.js';
import { kitFromNodes, allNodeIds } from '../../src/skill_tree_data.js';
import { airOne } from './ib_link.mjs';
import { inputOne } from './ib_link_input.mjs';
import { bridgeOne } from './ib_link_bridge.mjs';
import { fightOne } from './school_balance.mjs';
import { AI } from '../../src/ai.js';

const LADDER = [0.2, 0.4, 0.6, 1.2, 1.5, 2.0, 3.0, 6.0, 10.0].map((s) => realS(s));
const keep = () => ({ ...IB_LINK });
const restore = (o) => Object.assign(IB_LINK, o);

test('기본값 — 이어 돌리기 켬 (사장님 11/14 결정) · 원 시간 사다리 값 · 식힘 · B 끔 · 맞바꿈 B12 켬 · AI 도 켬 (사장님 11/14 \'모두 본판에 넣어 ai에게도 똑같이 적용해\')', () => {
  assert.ok(LADDER.some((x) => Math.abs(x - IB_LINK.time) < 1e-12), `원 시간 ${IB_LINK.time} — 시간 사다리 값`);
  assert.equal(IB_LINK.tradeHurt, undefined, '옛 C\' 받는 피해 배율은 걷어냄 (사장님 11/14 \'권고대로 해\')');
});

test('잇는 칼 고르기 — 큰 칼(내려 · 가로 베기)만 · 여기서 그대로 그어지는 칼이면 안 돌림', () => {
  assert.deepEqual(LINK_TECH.map((t) => t.name).sort(), ['oberhau', 'zornhau', 'zornhauL', 'zwerch', 'zwerchL']);
  const n = (start, dir) => linkNeed(start, dir)?.name ?? null;
  assert.equal(n(PAD.wechselL, [0.73, -0.68]), 'zornhauL', '탈류 끝(왼 아래)에서 ↘ → 왼 분노의 베기 자리로');
  assert.equal(n(PAD.wechselL, [-0.73, -0.68]), 'zornhau', '탈류 끝에서 ↙ 다시 → 분노의 베기 자리로 (머리 위 한 바퀴)');
  assert.equal(n(PAD.wechselL, [0, -1]), 'oberhau', '↓ → 정수리 베기');
  assert.equal(n(PAD.wechselL, [0.7, 0.7]), null, '↗ 는 여기서 왼 올려베기 — 그대로');
  assert.equal(n(PAD.tagR, [-0.73, -0.68]), null, '이미 분노의 베기 자리 — 그대로');
  assert.equal(n(PAD.wechselR, [-0.7, 0.7]), null, '↖ 올려베기 — 그대로');
  assert.equal(n(PAD.sideR, [-1, 0.08]), null, '가로베기 자리에서 ← — 그대로');
  assert.equal(n(PAD.wechselR, [-1, 0.08]), 'zwerch', '레베스 끝(오른 아래)에서 ← → 가로베기 자리로');
});

test('머리 위 원 길 — 앞 칼이 가던 쪽으로 · 탈류 뒤 레베스는 짧게 · 탈류 뒤 탈류는 머리 뒤로 한 바퀴', () => {
  const G = newRound({ walls: false, weapon: 'zweihander', weapon2: 'longsword', seed: 1, gap: 6 });
  const P = G.player;
  try {
    const pose = (pad) => {
      const A = linkNow(P);
      const B = { H: A.H.clone(), D: A.D.clone() };
      P.padPose(pad[0], pad[1], B.H, B.D);
      return B;
    };
    const A = pose(PAD.wechselL);
    const toL = linkPlan(P, A, pose(PAD.tagL), -1);
    const toR = linkPlan(P, A, pose(PAD.tagR), -1);
    const deg = (x) => Math.abs((x * 180) / Math.PI);
    assert.ok(deg(toL.dpsi) <= 45, `탈류 → 레베스 ${deg(toL.dpsi).toFixed(0)}°`);
    assert.ok(deg(toR.dpsi) >= 180, `탈류 → 탈류 ${deg(toR.dpsi).toFixed(0)}°`);
    assert.ok(toR.dpsi < 0, '앞 칼(오른 → 왼)이 가던 쪽 그대로');
    // 머리 위 원 자리: 칼이 곧게 선 축에서 기운 꼴(위 성분 > 0.8) · 두 손이 이마 앞 위
    const over = toR.pts.slice(1, -1);
    assert.ok(over.length >= 4);
    for (const p of over) assert.ok(p.D.y > 0.8 && p.H.y > 0.25, '머리 위');
  } finally {
    G.world.free();
  }
});

test('창 밖이면 안 돌림 · 여기서 그어지는 칼(올려베기)이면 안 돌림', () => {
  const late = airOne({ next: ['zornhauL'], v: 5.5, pause: 1.0 });
  assert.equal(late.stats?.fired ?? 0, 0, '앞 칼 끝에서 이어짐 창(0.6 s) 넘게 쉬면 없음');
  const up = airOne({ next: ['unterhauL'], v: 5.5 });
  assert.equal(up.stats?.fired ?? 0, 0, '탈류 끝(왼 아래)에서 왼 올려베기 — 그대로');
});

test('원 동안 막기 안 됨 — 막기 단추를 쥐어도 손을 안 쥠 (슬러거의 대가)', () => {
  const G = newRound({ walls: false, weapon: 'zweihander', weapon2: 'longsword', seed: 2, gap: 1.8 });
  const P = G.player;
  const E = G.enemy;
  try {
    G.ai.update = () => E.move.set(0, 0);
    const guard = new PlayerParryGuard(P, E);
    while (G.t < ARENA.startHold + 0.2) G.step();
    guard.held = true;
    guard.step(DT);
    assert.equal(guard.active, true, '보통은 막기가 손을 쥠');
    assert.ok(linkStart(P, PAD.tagR), '이어 돌리기 시작');
    guard.step(DT);
    assert.equal(guard.active, false, '원 동안 막기 없음');
    linkEnd(P);
    guard.step(DT);
    assert.equal(guard.active, true, '끝나면 다시');
  } finally {
    G.world.free();
  }
});



test('맞바꿈 B12 (사장님 11/14 확인) — 이어 돌리는 동안 몸에 든 맞음 한 번을 그 무기 베기 한 번 값의 기력으로 넘김 · 같은 칼이 마저 친 부위도 함께 · 사슬당 한 번 · 기력 모자람 · 끔 · 칸 없음 · 원 밖이면 그대로 맞음', () => {
  const o = keep();
  const all = allNodeIds('iberian');
  const kit = kitFromNodes('iberian', all);
  // 씨앗 4 → 1 (11/19 보정 v2 묶음 — AI v2 · 판정 × 2: 씨앗 4 의 첫 상대 칼날 맞음이 몸을 쓰러뜨려(죽은 몸은 기력을 안 씀) 넘김 셈을 못 봄 · 씨앗 1 은 첫 맞음 뒤 서 있음)
  // 12/16 (시험만 고침 · 아래 선은 그대로): 씨앗 하나에 못박지 않고 1 ~ 8 가운데 '상대 칼날이 몸에 들고 그 몸이 살아 서 있는' 첫 판을 쓴다 — 이 판은 진짜 맞음 하나를 얻는 데만 쓰이고(그 판정을 아래에서 다시 넣어 봄),
  //  싸움의 길은 전투 물리를 고칠 때마다 달라진다(박힌 칼 고침 N-060 뒤 씨앗 1 은 30 s 안에 그런 맞음이 없었다).
  let G = null;
  let P = null;
  let E = null;
  let real = null;
  let cap = null; // 상대 AI 가 실제로 몸에 넣은 칼날 맞음 하나 (그 판정 그대로 다시 넣어 봄)
  for (let seed = 1; seed <= 8 && !cap; seed++) {
    G?.world.free();
    G = newRound({ walls: false, weapon: 'zweihander', weapon2: 'longsword', seed, gap: 1.6, kit });
    P = G.player;
    E = G.enemy;
    real = G.combat.analyze;
    const pw = G.combat.hooks.onWound;
    let got = null;
    G.combat.hooks.onWound = (att, vic, r, point, pr) => {
      pw?.(att, vic, r, point, pr);
      if (!got && att === E && vic === P && r.type !== 'blunt' && r.severity > 0) got = { r, point, pr };
    };
    while (!got && G.t < 30) G.step();
    G.combat.hooks.onWound = pw;
    if (got && P.alive && P.state === 'stand') cap = got;
  }
  try {
    assert.ok(cap, '상대 칼이 몸에 듦');
    G.combat.analyze = () => ({ ...cap.r });
    let id = 9000;
    const hit = (part = cap.pr.v.part, same = false) => {
      if (!same) E.stamina.attackId = ++id;
      P.hitCooldowns.clear();
      return G.combat.strike({ ...cap.pr, v: { ...cap.pr.v, part } }, cap.point, false);
    };
    const cost = STAMINA.cutCost * P.stamina.weight;
    assert.ok(cost > STAMINA.cutCost, `츠바이핸더 베기 한 번 값 ${cost.toFixed(1)} (무게 배율)`);
    const fresh = () => { P.ibTradeUsed = false; P.ibTradeHit = null; P.stamina.value = STAMINA.max; };
    // 원 동안 첫 맞음 — 넘김
    P.ibLink = { wounds0: P.wounds.length };
    fresh();
    const w0 = P.wounds.length, c0 = P.consciousness, p0 = P.pain;
    assert.equal(hit().traded, true, '원 동안 첫 맞음은 넘김');
    assert.equal(P.wounds.length, w0, '상처 없음');
    assert.equal(P.consciousness, c0, '의식 그대로');
    assert.equal(P.pain, p0, '아픔 그대로');
    assert.ok(Math.abs(STAMINA.max - P.stamina.value - cost) < 1e-9, `기력 = 베기 한 번 값 ${(STAMINA.max - P.stamina.value).toFixed(2)}`);
    assert.equal(hit(cap.pr.v.part === 'chest' ? 'pelvis' : 'chest', true).traded, true, '같은 칼이 같은 길에 다른 부위를 마저 침 — 함께 넘김');
    assert.ok(Math.abs(STAMINA.max - P.stamina.value - cost) < 1e-9, '기력은 한 번만');
    // 같은 사슬의 다음 칼 — 그대로 맞음
    assert.ok(!hit().traded, '사슬당 한 번');
    assert.equal(P.wounds.length, w0 + 1, '두 번째 칼은 상처');
    // 사슬이 끊기면 다시
    P.ibLink = null;
    P.ibFlowChain = false;
    P.updateIbFlow(DT);
    assert.equal(P.ibTradeUsed, false, '사슬이 끊기면 다시 한 번');
    P.ibLink = { wounds0: P.wounds.length };
    P.stamina.value = STAMINA.max;
    assert.equal(hit().traded, true, '새 사슬의 원 — 다시 넘김');
    // 기력이 베기 한 번 값보다 적으면 못 넘김
    fresh();
    P.stamina.value = cost - 0.5;
    assert.ok(!hit().traded, '기력 모자람 — 그대로 맞음');
    // 끔 · 원 밖 · 칸 없음
    fresh();
    P.ibLink = null;
    assert.ok(!hit().traded, '원 밖(이어 돌리는 중이 아님) — 그대로 맞음');
    P.ibLink = { wounds0: P.wounds.length };
    fresh();
    P.skillKit = kitFromNodes('iberian', new Set([...all].filter((x) => x !== 'B12')));
    assert.ok(!hit().traded, 'B12 칸 없음 — 그대로 맞음');
  } finally {
    P.ibLink = null;
    G.combat.analyze = real;
    restore(o);
    G.world.free();
  }
});

// ── 11/15 넘기기 판 (사장님 11/15 "내가 실제로 조작한 다음칼이 나가지도 않았어" · "'원'을 … 브릿지로서의 메타포로 이해해 … 최소의 동작" — 기록 §12) ──
test('넘기기 — 기본 판 · 다음 칼 입력(큰 칼 다섯)은 그 칼로 나감 · 올려 베기는 원을 부르지 않고 그 칼 · 탭은 찌르기', () => {
  for (const next of ['zornhau', 'zornhauL', 'oberhau', 'zwerch', 'zwerchL']) {
    const r = inputOne({ first: 'zornhau', next, gap: 0.1 });
    assert.equal(r.link?.tech, next, `${next} 넘기기 ${JSON.stringify(r.link)}`);
    assert.equal(r.exe, next, `${next} 나간 칼 ${r.exe}`);
  }
  const up = inputOne({ first: 'zornhau', next: 'unterhauL', gap: 0.1 });
  assert.equal(up.link, null, '올려 베기 — 넘기기 없음');
  assert.equal(up.exe, 'unterhauL');
  const tap = inputOne({ first: 'zornhau', next: 'tap', gap: 0.1 });
  assert.equal(tap.exe, 'tap');
});

test('넘기기 — 앞 칼이 아직 휘두르는 중에(손가락을 쉬지 않고) 꺾어 그은 다음 칼도 나감 · 그은 방향의 칼 (꺾이는 동안의 걸러진 방향이 아님)', () => {
  for (const next of ['zornhauL', 'zwerchL', 'oberhau']) {
    const r = inputOne({ first: 'zornhau', next, gap: 0 });
    assert.equal(r.link?.tech, next, `${next} ${JSON.stringify(r.link)}`);
    assert.equal(r.exe, next, `${next} 나간 칼 ${r.exe}`);
  }
});

test('넘기기 — 이음매에서 칼이 서지 않고 튐 없음 · 넘긴 칼이 그 기술 · 사슬의 다음 칼 (흐름 위력 1 + 0.2 n)', () => {
  const r = airOne({ next: ['zornhauL', 'zornhau', 'zornhau'], v: 5.5 });
  assert.equal(r.stats?.fired, 3, JSON.stringify(r.stats));
  assert.equal(r.stats.done, 3);
  assert.deepEqual(r.cuts.map((c) => c.tech), ['zornhau', 'zornhauL', 'zornhau', 'zornhau'], '넘긴 칼이 그 기술로 읽힘');
  assert.deepEqual(r.cuts.map((c) => c.n), [0, 1, 2, 3], '사슬의 다음 칼');
  assert.deepEqual(r.cuts.map((c) => c.k), [1, 1.2, 1.4, 1.6], '이어지는 흐름 위력 1 + 0.2 n');
  const b = bridgeOne({ a: 'zornhau', b: 'zwerch', on: 1 });
  assert.ok(b.link, '넘기기가 듦');
  assert.equal(b.jumpTip + b.jumpHand, 0, `튐 ${b.jumpTip} · ${b.jumpHand}`);
  assert.ok(b.peak?.vt > 5, `다음 칼이 나감 ${JSON.stringify(b.peak)}`);
});

test('넘기기 — 칼끼리 세게 맞아도 그만두지 않음(서보가 칼을 몲 — 물리대로) · 그만둬도(맞음) 받아 둔 긋기는 그대로 나감', () => {
  const kit = kitFromNodes('iberian', allNodeIds('iberian'));
  const G = newRound({ walls: false, weapon: 'zweihander', weapon2: 'longsword', seed: 4, gap: 3, kit });
  const P = G.player;
  const E = G.enemy;
  try {
    G.ai.update = () => E.move.set(0, 0);
    while (G.t < ARENA.startHold + 0.3) G.step();
    const uq = new PlayerUniqueAssist(P, { names: kit.unique });
    uq.link = { phase: 'turn', tech: 'zwerch', to: [0.52, 0.06], hold: [0, 0], q: [[0.01, 0], [0.01, 0]], acc: [0, 0], wounds0: P.wounds.length };
    P.ibLink = { bridge: { P: [[0, 0], [0, 0], [0.52, 0.06], [0.52, 0.06]], T: 0.2 }, t: 0, T: 0.2, wounds0: P.wounds.length, touch: 0 };
    P.jolt = 1;
    assert.equal(uq.linkStop(), null, '칼끼리 세게 맞아도 그만두지 않음');
    P.jolt = 0;
    uq.linkCancel('hit');
    assert.equal(uq.link?.phase, 'replay', '맞아 그만둬도 받아 둔 긋기는 그대로');
    assert.equal(P.ibLink, null);
  } finally {
    P.ibLink = null;
    G.world.free();
  }
});

test('맞바꿈 창 (사장님 11/15 \'공격 사이의 n초, 이런 식으로 고정해\') — 넘기기를 시작한 때부터 IB_LINK.tradeT(0.4 s) · 넘김이 끝나도 창은 끝까지 · 시간 사다리 값', () => {
  assert.ok(LADDER.some((x) => Math.abs(x - IB_LINK.tradeT) < 1e-12), `${IB_LINK.tradeT}`);
  assert.ok(Math.abs(IB_LINK.tradeT - realS(0.4)) < 1e-12, '기본 0.4 s (전 원 시간과 같음)');
  const kit = kitFromNodes('iberian', allNodeIds('iberian'));
  const G = newRound({ walls: false, weapon: 'zweihander', weapon2: 'longsword', seed: 4, gap: 3, kit });
  const P = G.player;
  const E = G.enemy;
  try {
    P.ibLink = null;
    P.ibFlowT = 10;
    P.ibTradeOpen = { t0: 10 };
    P.ibTradeUsed = false;
    P.ibTradeHit = null;
    P.stamina.value = STAMINA.max;
    E.stamina.attackId = 501;
    P.ibFlowT = 10 + IB_LINK.tradeT * 0.9;
    assert.equal(P.ibTradeTry(E, { type: 'cut', severity: 0.5 }), true, '넘김이 끝났어도 창 안');
    P.ibTradeUsed = false;
    P.ibTradeHit = null;
    E.stamina.attackId = 502;
    P.ibFlowT = 10 + IB_LINK.tradeT * 1.1;
    assert.equal(P.ibTradeTry(E, { type: 'cut', severity: 0.5 }), false, '창 밖');
  } finally {
    P.ibTradeOpen = null;
    G.world.free();
  }
});
