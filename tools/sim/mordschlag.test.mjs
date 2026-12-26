// 독일 비기 죽음의 일격 (모르트슐라크 · 10/22 사장님 '독일은 죽음의 일격으로 하자' · '1.5로 해' · 사람 먼저 — src/mordschlag.js · docs/strike/german_mordschlag_2026-10-22.md).
// 조건(밀치기 누르기 이어짐 → 창) · 사람 몫만(AI 비기 그대로) · 칼날 거꾸로 쥐기(손목 관절 · 원래 쥠으로) · 비기 흐름(준비 → 베기 → 다시 세우기 → 굳음)을 실제 물리 몸에서 본다.
// 손맛 · 맞힘 수는 tools/sim/mordschlag_duel.mjs · 동작 자취는 tools/sim/mordschlag_probe.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, DT, CONFIG, AI, THREE } from './harness_m.mjs';
import { TRADITIONS } from '../../src/schools.js';
import { PlayerSecretWatch, playerSecretOf } from '../../src/secret.js';
import { mordMode, mordHitMul, mordKinOf, mordHeadReach } from '../../src/mordschlag.js';
import { FINISH } from '../../src/finish.js';
const { SECRET } = CONFIG;

class Still {
  constructor(me) { this.me = me; }
  update() { this.me.move.set(0, 0); }
}
/** SECRET.mord 칸을 잠깐 바꿔 fn 을 돌리고 되돌림 (10/31 14:xx 폼멜 찍기 기본 뒤 거꾸로 쥔 판 시험을 pommel 0 으로 묶음) */
const withMord = (set, fn) => { const keep = { ...SECRET.mord }; Object.assign(SECRET.mord, set); try { return fn(); } finally { Object.assign(SECRET.mord, keep); } };
function fixture(weapon = 'longsword', gap = 0.75) {
  const g = newRound({ weapon, weapon2: 'longsword', gap, seed: 7, walls: false, AIClass: Still });
  const P = g.player, E = g.enemy;
  P.skill.corr = CONFIG.SKILL.corr; P.skill.autoGuard = true; P.canShove = true;
  P.foe = E; E.foe = P;
  return { g, P, E };
}
const q = (r) => new THREE.Quaternion(r.x, r.y, r.z, r.w);
// '폼멜 찍기 기본' 시험의 장면 전제 (12/10): 세운 뒤 기다림(s) · 낼 때 실제 가슴 사이가 세운 값에서 벗어나도 되는 폭(m)
const MORD_SCENE_WAIT = 0.1, MORD_GAP_TOL = 0.05;
const chestGap = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
const anc = (P) => { const a = P.gripJoint.anchor2(); return [+a.x.toFixed(6), +a.y.toFixed(6), +a.z.toFixed(6)]; };
const wristGap = (P) => {
  const fa = P.bodies.farmS, sw = P.sword;
  const w = new THREE.Vector3(0.13, 0, 0).applyQuaternion(q(fa.rotation())).add(fa.translation());
  const gp = new THREE.Vector3(0, 0, 0).applyQuaternion(q(sw.rotation())).add(sw.translation());
  return w.distanceTo(gp);
};

const KIN0 = SECRET.mord.kin; // 판 값 (11/11 0.35 — 시험이 바꾼 뒤 이 값으로 되돌림 · 전 0.3 을 적어 되돌렸음)

test('값: 사람 독일 비기 = 죽음의 일격 (사장님 결정 1.5 s — 11/11 · 전 2 s 10/25 23:1x · 끊김 너그러움 0.4 s — 10/27 21:4x · 창 0.6 s · 굳음 0.4 s) · 사람 비기 열림에 독일 · AI 도 독일 (10/24)', () => {
  assert.equal(SECRET.mordPress, CONFIG.realS(1.5)); // 11/11 사장님 '1.5초로 해.' (전 2 — 10/25 23:1x 사장님 '1초 말고 2초로 하고, 대신 리솔루토처럼 0.2초 안에 다시 붙으면 이어서 세.' (전 1.5) · 표준 시간(10/25): 적힌 수는 실제 초 — 게임 값 = × 1.1
  assert.equal(SECRET.mordGrace, CONFIG.realS(0.4)); // 10/27 21:4x 사장님 '0.2초 간격을 0.4초로 늘려' (전 0.2)
  assert.equal(SECRET.playerWindow, CONFIG.realS(0.6));
  assert.equal(SECRET.stiff.german, CONFIG.realS(0.6)); // 11/14 사장님 '모든 비기 경직 0.6초로 통일' (전 0.4)
  assert.ok(SECRET.openSchools.includes('german') && SECRET.openSchools.includes('japanese'));
  assert.deepEqual(SECRET.aiOpenSchools, ['japanese', 'iberian', 'german', 'italian', 'chinese']); // 10/24 이베리아 싱지르 · 독일 모르트슐라크 AI 열림 (사장님 12:0x 'ai도 비기 쓰게 해') · 11/14 이탈리아 리솔루토 ('리솔루토도 쓰게해') · 동방 격살 ('동방도 격살 쓰게 해')
  const S = TRADITIONS.german.playerSecret;
  assert.equal(S.name, 'mordschlag');
  assert.equal(S.nameKo, '모르트슐라크');
  assert.equal(S.when, 'press');
  assert.notEqual(TRADITIONS.german.secret.name, 'mordschlag'); // 옛 판(TRADITIONS.german.secret — 받아 베기 · 감아 들기)은 그대로 · `?deMord=0` 에만
  assert.equal(TRADITIONS.german.aiSecret, S); // 10/24 AI 몫 = 사람과 같은 비기
});




test('조건 (사장님 10/29 20:0x — mordRule close 기본): 가슴 사이 ≤ 붙은 거리 n(0.8 m 모든 무기 — 사장님 10/30 00:4x)인 채 mordPress(2 s) → 창 · 밀치기 꼴 · 긋기와 상관없음 · 너그러움 0.4 s 안 떨어짐은 이어 셈 · 더 길면 0 · 상대가 서 있지 않으면 아님 · mordCloseN 숫자면 그 거리', () => {
  const { g, P, E } = fixture();
  try {
    assert.equal(SECRET.mordCloseN, 0.8);
    const n0 = SECRET.mordCloseN;
    let d = 0.6;
    P.foeDistance = () => d;
    const steps = (sec) => Math.round(sec / DT);
    const N = steps(SECRET.mordPress);
    const w = new PlayerSecretWatch(P, E);
    const run = (n, dd) => { for (let i = 0; i < n; i++) { d = dd; P.barge = null; P.skill.swinging = i % 7 === 0; w.update(DT, false); } };
    run(N - 2, 0.6);
    assert.equal(w.open, null, '2 s 전');
    run(steps(SECRET.mordGrace) - 2, 1.2); // 너그러움 안 떨어짐 → 셈을 쥠
    assert.equal(w.open, null);
    run(3, 0.7);
    assert.ok(w.open, '이어 센 붙음이 2 s 넘으면 창 (밀치기 · 스틱 없음 · 긋는 중이어도)');
    assert.equal(w.open.ctx.ev, 'press');
    assert.equal(w.open.ctx.close, true);
    const w2 = new PlayerSecretWatch(P, E);
    for (let i = 0; i < N - 2; i++) { d = 0.6; w2.update(DT, false); }
    for (let i = 0; i < steps(SECRET.mordGrace) + 2; i++) { d = 1.2; w2.update(DT, false); }
    assert.equal(w2.pressT, 0, '너그러움보다 길게 떨어지면 셈 0');
    const st = E.state;
    E.state = 'kneel';
    const w3 = new PlayerSecretWatch(P, E);
    for (let i = 0; i < N + 2; i++) { d = 0.5; w3.update(DT, false); }
    assert.equal(w3.open, null, '상대가 서 있지 않으면 아님');
    E.state = st;
    SECRET.mordCloseN = 0.5;
    try {
      const w4 = new PlayerSecretWatch(P, E);
      for (let i = 0; i < N + 2; i++) { d = 0.6; w4.update(DT, false); }
      assert.equal(w4.open, null, 'n 0.5 이면 0.6 m 는 붙음 아님');
    } finally { SECRET.mordCloseN = n0; }
    SECRET.mordCloseN = null; // 옛 판 — 롱소드 CLOSE.reach 0.77: 0.78 m 는 붙음 아님 · 기본 0.8 이면 붙음
    try {
      assert.ok(Math.abs(CONFIG.CLOSE.reach(P.weapon) - 0.77) < 0.02, `롱소드 닿는 거리 ${CONFIG.CLOSE.reach(P.weapon)}`);
      const w5 = new PlayerSecretWatch(P, E);
      for (let i = 0; i < N + 2; i++) { d = 0.78; w5.update(DT, false); }
      assert.equal(w5.open, null, 'CLOSE.reach 0.77 이면 0.78 m 는 붙음 아님');
    } finally { SECRET.mordCloseN = n0; }
    const w6 = new PlayerSecretWatch(P, E);
    for (let i = 0; i < N + 2; i++) { d = 0.78; w6.update(DT, false); }
    assert.ok(w6.open, '기본 0.8 m 면 0.78 m 는 붙음');
  } finally { delete P.foeDistance; P.skill.swinging = false; g.world.free(); }
});

test('폼멜 찍기 기본 (10/31 14:xx 사장님 \'폼멜 찍기로 바꿔서 본판에 올려.\' — SECRET.mord.pommel 1 · noSelfClip 1): 사람 — 가슴 사이 0.45 · 0.6 · 0.75 m 에서 내면 쥠 그대로 폼멜로 머리 · 두 손이 늘 내 머리 앞 · 넘어지지 않음 · 굳음까지 끝', () => {
  assert.equal(SECRET.mord.clipStep, 0.3); // 팔이 안 닿으면 앞 반걸음 끝
  for (const gap of [0.45, 0.6, 0.75]) {
    const { g, P, E } = fixture('longsword', gap);
    try {
      // 장면 전제 (12/10): 새 다리에서는 이렇게 가까이 세운 두 몸이 겨눈 칼 · 팔에 밀려 2.4 s 사이에 1.3 ~ 1.5 m 로 벌어진다(옛 몸 0.54 ~ 0.80) — 벌어지기 앞에 내고, 낼 때 실제 가슴 사이가 그 값임을 먼저 본다
      for (let i = 0; i < Math.round(MORD_SCENE_WAIT / DT); i++) g.step();
      const real = chestGap(P, E);
      assert.ok(Math.abs(real - gap) <= MORD_GAP_TOL, `${gap}: 낼 때 실제 가슴 사이 ${real.toFixed(3)} m (장면 전제)`);
      const hits = [];
      g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === P) hits.push({ zone: r.zone, part: pr.w.part, E: r.energy }); };
      assert.equal(P.skill.secret({ S: TRADITIONS.german.playerSecret, ctx: { ev: 'press' } }), true);
      assert.equal(mordMode(P), 'hilt');
      let front = Infinity, fell = false, stiff = false;
      for (let i = 0; i < Math.round(3 / DT) && P.skill.sec; i++) {
        g.step();
        if (P.state !== 'stand') fell = true;
        if (P.skill.sec?.stage === 'stiff') stiff = true;
        const I = P.iai;
        if (!I?.mord) continue;
        const hd = new THREE.Vector3().copy(P.bodies.head.translation()), yi = I.yaw.clone().invert();
        const wS = new THREE.Vector3(0.13, 0, 0).applyQuaternion(q(P.bodies.farmS.rotation())).add(P.bodies.farmS.translation());
        const wO = new THREE.Vector3(0, -0.13, 0).applyQuaternion(q(P.bodies.farmO.rotation())).add(P.bodies.farmO.translation());
        front = Math.min(front, wS.sub(hd).applyQuaternion(yi).x, wO.sub(hd).applyQuaternion(yi).x);
      }
      assert.ok(hits.some((h) => h.zone === 'head' && h.part === 'hilt'), `${gap}: 폼멜로 머리 ${JSON.stringify(hits)}`);
      assert.ok(front > 0.05, `${gap}: 두 손이 내 머리 앞 ${front.toFixed(2)} m`);
      assert.ok(!fell, `${gap}: 서 있음`);
      assert.ok(stiff && P.skill.sec === null, `${gap}: 굳음까지 끝`);
      assert.ok(P.instantResult?.mord && P.instantResult.clip, JSON.stringify(P.instantResult?.clip));
    } finally { g.world.free(); }
  }
});

// AI 몫의 장면 (12/13 총괄 · 감사 N-051 ②): 겹치지 않게 세우고(가슴 사이 MORD_AI_GAP — 겨눈 칼 · 팔이 상대 몸에 안 닿는 거리) AI 가 실제 누르기처럼 앞으로 밀어 붙는다
//  (발을 묶지 않음 · 누르기는 게임이 스스로 건다). 전에는 0.7 m 에 바로 세워 칼 · 팔이 처음부터 상대 몸에 겹쳐 있었고(그 겹침이 미는 힘) 발을 묶은 채 누르기를 손으로 걸어,
//  새 다리에서는 누르는 사이 1.09 m 로 벌어져 AI 가 내지 못했다 — 장면 탓(실제 싸움에서 붙은 동안 옆으로 밀리는 거리는 옛 몸보다 크지 않음 · 12/11 물리 2.0 잰 값)
//  잰 띠(긴칼 AI): 세운 가슴 사이 1.05 ~ 1.2 m 에서 아래 줄이 모두 선다 — 1.0 은 낼 때 0.86 m(붙은 거리 밖) · 1.25 는 안 냄 · 1.3 은 빗나가고 넘어짐. 그 띠의 가운데 두 칸을 돈다(양쪽 0.05 m 여유)
//  MORD_AI_GAPS 세우는 가슴 사이(m) · MORD_AI_STILL 밀기 앞에 가만히 두는 시간(s — 겹쳐 세웠으면 이 사이 밀려 벌어진다) · MORD_AI_WAIT 내기를 기다리는 한도(s) · MORD_AI_AFTER 낸 뒤 더 보는 시간(s)
// 12/15 (감사 서른여섯째 2 — 시험만 · 줄은 그대로 · 장면을 고르는 법만 바뀜): 세우는 가슴 사이를 두 칸에 못박지 않고, 후보 칸을 차례로 돌려 MORD_AI_NEED 칸에서 아래 줄이 모두 서야 한다.
//  까닭[잰 12/15 · 본판 d79f9847 과 걷기의 시작 · 멈춤 도움을 켠 후보(physics2_proto/r89/aid_narrow.patch)]: 이 장면은 AI 가 밀고 들어가 처음 닿는 꼴에 따라 누르기가 1.5 s 를 채우기도 끊기기도 하고
//   낸 뒤 서 있기도 넘어지기도 한다 — 그때의 열두 칸 가운데 모든 줄이 서는 칸이 본판 8 · 후보 6 ~ 7 이고(씨앗 3 · 7 · 11), 걷기 시작이 0.1 s 만 달라져도 서는 칸이 옮겨 간다
//   (전의 두 칸 1.1 · 1.15 가운데 1.1 이 후보에서 누르기가 끊김 · 그 대신 본판에서 안 서던 1.3 이 섬). 값은 docs/strike/physics2_proto/r90/scene_values.txt.
//   두 갈래를 섞었다: 붙은 거리(CLOSE.startAI 1.0 m) 안에 세운 칸(0.88 ~ 0.98 — 그 가운데 0.96 · 0.98 은 첫 움직임이 곧 밀치기 걸음이라 다가가는 걷기가 없어, 두 판의 값이 글자까지 같다) · 걸어 들어가 붙는 칸(1.05 ~ 1.4).
//   서는 칸이 어디로 옮겨 가도 '게임이 건 누르기 → 창 → AI 가 냄 → 폼멜로 머리 · AI 서 있음' 이 MORD_AI_NEED 칸에서 서는지를 본다. 칸을 늘 모두 돈다(먼저 선 칸에서 멈추지 않음 —
//   본판의 1.1 처럼 둘째 누르기에서 창이 열리는 칸도 늘 돈다). AI 가 창에서 안 내거나 폼멜이 머리에 안 가거나 낸 뒤 넘어지는 칸이 늘어 선 칸이 MORD_AI_NEED 밑으로 내려가면 깨진다.
// 12/26 (감사 예순여섯째 4 — 시험만 · 줄은 그대로 · 장면 수와 문턱만 바뀜): 열두 칸 · 문턱 4 → 고르게 편 마흔 칸(0.86 ~ 1.445 m · 0.015 씩) · 문턱 7.
//  까닭: 문턱 4 는 '본판 8 의 절반쯤'이었으나 그 8 이 운이었다 — 같은 장면을 120 칸(0.005 씩)으로 훑으면 모든 줄이 서는 칸은 12/15 부터 12/18 까지의 본판 여섯에서 모두 40 ~ 43(셋에 하나)인데
//   열두 칸에서는 8 · 7 · 7 · 7 · 6 · 5 로 내려왔다. 성공 몫이 셋에 하나면 열둘 가운데 넷에 못 미칠 몫이 0.37 — 상관없는 고침에도 깨졌다.
//  MORD_AI_NEED 모든 줄이 서야 하는 칸 수: 성공 몫 41/120 일 때 마흔 가운데 일곱에 못 미칠 몫 = Σ(i<7) C(40,i) p^i (1−p)^(40−i) = 0.59 %(칸끼리 따로라고 본 셈 — 고르게 편 칸이라 잰 흩어짐은 이보다 좁다:
//   본판 여섯과 후보 넷을 세 갈래로 나눈 서른 묶음의 가장 적은 수 10). 무엇을 잡나: 안 냄 · 창 밖에서 냄 · 누르는 중에 냄이면 늘 깨지고, 성공 몫이 지금의 절반(0.17)으로 줄면 46 % · 넷의 하나(0.085)면 95 % 로 깨진다. 못 잡나(옛 열두 칸도 같음 · 일부러 깨 봄): 닿는지 안 보고 냄 · 첫 걸음의 너그러움을 없앰 · 낸 뒤에도 밂. 값 · 대본은 physics-2 가지의 docs/strike/physics2_proto/r99/gate_values.txt · pom_scan.mjs
//  낸 칸마다(선 칸이 아니어도) 따로 보는 줄 하나: 낸 때 누르기 창이 이미 열려 있었음(ai.press.wins > 0) — 'AI 가 창 안에서 냄' 의 '창 안'을 실제로 본다(전에는 냈는지만 봤음 · 12/15 반박 일꾼이 짚음)
const MORD_AI_GAPS = Array.from({ length: 40 }, (_, i) => +(0.86 + 0.015 * i).toFixed(3)), MORD_AI_NEED = 7, MORD_AI_STILL = 0.3, MORD_AI_WAIT = 10, MORD_AI_AFTER = 1.5;
test('폼멜 찍기 기본 — AI 몫 (10/31 사장님 \'폼멜 찍기로 바꿔서 본판에 올려.\' · 사람과 같은 실행부): 누르기 창 안에서 내 폼멜로 상대 머리', () => {
  // AI (같은 실행부): 누르기 창 → 머리가 닿는 거리(팔 + 폼멜 + 앞 반걸음)면 냄 → 폼멜로 머리
  const stood = [], notStood = [];
  for (const gap0 of MORD_AI_GAPS) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap: gap0, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } }); // 3 단계(11/14): 비기 셈을 보는 장면 — 독일 플랜 전 판(planOff · 인물 칸 없는 밀치기 몸 아님)
  const P = g.player, E = g.enemy, ai = g.ai;
  try {
    ai.watch = () => {};
    E.canShove = true; // 싸우는 몸은 밀칠 수 있다 (main.js 가 판마다 두는 것 — 사람 몫 fixture 와 같게)
    let push = 0;
    ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
    // 장면 전제 ①: 겹치지 않게 세움 — 밀지 않고 둔 동안 가슴 사이가 세운 값 그대로
    for (let i = 0; i < Math.round(MORD_AI_STILL / DT); i++) g.step();
    assert.ok(Math.abs(chestGap(P, E) - gap0) <= MORD_GAP_TOL, `${gap0}: 겹치지 않게 세움 — 가만히 둔 뒤 가슴 사이 ${chestGap(P, E).toFixed(3)} m (장면 전제)`);
    assert.equal(E.barge, null, `${gap0}: 누르기를 손으로 걸지 않음 (장면 전제)`);
    const hits = [];
    g.combat.hooks.onWound = (att, vic, r, pt, pr) => { if (att === E && E.skill.sec) hits.push({ zone: r.zone, part: pr.w.part }); };
    push = 1; // 실제 누르기처럼 앞으로 민다 — 밀치기 걸음 · 누르기는 게임이 건다 · 내기 시작하면 미는 것을 멈춘다
    let fired = false, fell = false, pressed = false, fireGap = null, fireReach = null, fireWins = null, after = 0;
    for (let i = 0; i < Math.round(MORD_AI_WAIT / DT) && after < MORD_AI_AFTER; i++) {
      g.step();
      if (E.barge?.phase === 'press') pressed = true;
      if (!fired && ai.secretRun?.stage === 'mord') { fired = true; fireGap = chestGap(P, E); fireReach = mordHeadReach(E); fireWins = ai.press?.wins ?? 0; push = 0; }
      if (fired) after += DT;
      if (fired && E.state !== 'stand') fell = true;
    }
    if (fired) assert.ok(fireWins > 0, `${gap0}: 낸 때 누르기 창이 이미 열려 있었음 (창이 열린 수 ${fireWins}) — 창 없이 냄`);
    try { // 이 칸에서 아래 줄이 모두 서는가 (줄은 전과 같음) — 안 서면 어느 줄인지 적어 두고 다음 칸으로
      assert.ok(pressed, `${gap0}: 게임이 누르기를 검 (장면 전제 ②)`);
      assert.ok(fired, 'AI 가 창 안에서 냄');
      assert.ok(fireReach === true && fireGap <= SECRET.mordCloseN, `${gap0}: 낼 때 가슴 사이 ${fireGap?.toFixed(3)} m — 붙은 거리 안 · 폼멜이 닿는 거리 (장면 전제 ③)`);
      assert.ok(!fell, 'AI 서 있음');
      assert.ok(hits.some((h) => h.zone === 'head' && h.part === 'hilt'), `AI 폼멜로 머리 ${JSON.stringify(hits)}`);
      stood.push(gap0);
    } catch (e) {
      if (!(e instanceof assert.AssertionError)) throw e;
      notStood.push(`${gap0} m — ${e.message}`);
    }
  } finally { g.world.free(); }
  }
  assert.ok(stood.length >= MORD_AI_NEED, `모든 줄이 선 칸 ${stood.length} (${stood.join(' · ') || '없음'}) — ${MORD_AI_NEED} 칸에서 서야 한다 · 안 선 칸: ${notStood.join(' / ')}`);
});

// AI 가 누르기 창에서 내는 규칙 셋을 곧바로 봄 (12/26 감사 N-063): 위 'AI 몫'은 세운 장면의 성공 수를 세므로 — 닿는지 안 보고 냄 · 첫 걸음의 너그러움을 없앰 · 낸 뒤에도 붙이기가 남음 — 이 셋을 일부러 깨도 통과했다.
//  여기는 싸움을 돌리지 않고 AI 의 누르기 셈(ai.js mordTick)만 부른다. 몸은 실제 판의 몸(거리만 다르게 세움) · 닿는지는 게임이 쓰는 그 식(mordHeadReach) · 밀치기 걸음은 '딛는 중' 표시만 붙임
//  MORD_FAR 머리가 안 닿는 가슴 사이(m) · MORD_NEAR 닿는 자리를 찾을 가슴 사이(m — 앞에서부터 처음 닿는 곳을 씀)
const MORD_FAR = 2.5, MORD_NEAR = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7];
function mordAiRound(gap) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } });
  for (let i = 0; i < 6; i++) g.step(); // 몸 · AI 의 값(거리 · 겨눔)이 한 번 차게
  return g;
}
test('폼멜 찍기 — AI 의 누르기 창 규칙: 창이 열려도 머리가 안 닿으면 안 냄 · 닿으면 곧장 냄 · 낸 뒤에는 붙이기가 끝남 · 다시 시작한 밀치기의 첫 걸음 동안 너그러움 시계가 멈춤', () => {
  { // ① 창이 열려 있고 다른 문은 모두 열려 있는데 머리가 안 닿으면 내지 않는다
    const g = mordAiRound(MORD_FAR), E = g.enemy, ai = g.ai;
    try {
      ai.press.win = SECRET.playerWindow;
      assert.ok(ai.secretFree() && !ai.secretRun && E.state === 'stand' && E.armed && g.player.alive && g.player.state === 'stand', '닿는지 말고는 막는 것이 없음 (장면 전제)');
      assert.equal(mordHeadReach(E), false, `${MORD_FAR} m: 머리가 안 닿음 (장면 전제)`);
      assert.equal(ai.mordTick(DT, false), false, '안 닿으면 안 냄');
      assert.equal(ai.secretRun, null, '비기가 안 돎');
      assert.ok(ai.press.win > 0, '창은 그대로 열려 있음 (닫혀서 안 낸 것이 아님)');
    } finally { g.world.free(); }
  }
  { // ② 같은 창에서 머리가 닿으면 곧장 내고, 낸 뒤에는 붙이기(밀며 붙는 뜻)가 끝난다
    let done = false;
    for (const gap of MORD_NEAR) {
      const g = mordAiRound(gap), E = g.enemy, ai = g.ai, P = ai.press;
      try {
        if (!mordHeadReach(E) || !ai.secretFree() || ai.secretRun) continue;
        P.win = SECRET.playerWindow;
        P.go = P.goBarge = true; // 밀며 붙던 중
        E.barge = { phase: 'press' }; // 누르는 중 표시만 (셈이 붙이기를 스스로 끝내지 않게 — 끝내는 것은 내는 쪽이어야 한다)
        assert.equal(ai.mordTick(DT, false), true, `${gap} m: 닿으면 곧장 냄`);
        assert.equal(ai.secretRun?.stage, 'mord', '폼멜 찍기가 돎');
        assert.equal(P.go, false, '낸 뒤에는 붙이기가 끝남');
        assert.equal(P.goBarge, false, '낸 뒤에는 밀치기로 붙던 표시도 끝남');
        assert.equal(P.win, 0, '창 하나에 한 번');
        done = true;
      } finally { g.world.free(); }
      if (done) break;
    }
    assert.ok(done, `머리가 닿는 자리를 찾음 — ${MORD_NEAR.join(' · ')} m (장면 전제)`);
  }
  { // ③ 끊긴 누르기 뒤 다시 시작한 밀치기의 첫 걸음('step')이 딛는 동안은 너그러움 시계가 멈춰 셈이 남고, 걸음이 없으면 너그러움(SECRET.mordGrace) 뒤에 셈이 풀린다
    const hold = SECRET.mordPress / 2, n = Math.ceil(SECRET.mordGrace / DT) + 12;
    for (const step of [true, false]) {
      const g = mordAiRound(MORD_FAR), E = g.enemy, ai = g.ai, P = ai.press;
      try {
        P.pressT = P.pressHeld = hold; // 창까지의 절반을 누르다 끊김
        E.barge = step ? { phase: 'step' } : null;
        for (let i = 0; i < n; i++) ai.mordTick(DT, false);
        if (step) assert.ok(P.pressHeld === hold && P.pressT === hold, `첫 걸음 동안 셈이 남음 — ${P.pressHeld} · ${P.pressT} (끊기기 앞 ${hold})`);
        else assert.equal(P.pressHeld, 0, '걸음이 없으면 너그러움 뒤에 셈이 풀림 (맞대어 봄)');
      } finally { g.world.free(); }
    }
  }
});
