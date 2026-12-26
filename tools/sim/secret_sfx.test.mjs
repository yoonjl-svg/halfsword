// 비기 소리 시험 (10/25 사장님 '샛별이 비기 소리 보낸 거 입혀' — 샛별 저장소 2fa0b2ae · docs/import/secret_audio_import_2026-10-25.md · 확인표 2542 ~ 2545):
//  사람 비기 다섯(고노센 · 안다레 리솔루토 · 격살 · 싱지르 · 모르트슐라크)과 AI 비기 셋(고노센 · 싱지르 · 모르트슐라크 — 동방은 AI 에게 닫힘 SECRET.aiOpenSchools · 11/14 이탈리아 리솔루토는 AI 에게도 열림 — 사람과 같은 실행부)을
//  머리 없는 판(harness_m)에서 실제 실행부로 내고, 물리 스텝마다 src/secret_sfx.js SecretSfxWatch.tick → src/sound.js Sound.secretSfx(소리 카드 없는 가짜)로 간 소리 요청을 센다:
//  한 비기 = 정확히 한 번 · 낸 사람 유파의 파일 · 준비(창 · 고노센 / 싱지르 준비 · 누르기 창) · 못 냄 · 실행 실패 = 0 · 재생 빠르기 1 · 쇳소리 묶음 · 음량 SOUND.secretSfxGain
//  node --test tools/sim/secret_sfx.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { newRound, DT, CONFIG, AI } from './harness_m.mjs';
import { SecretSfxWatch, secretSfxFile, secretFizzled } from '../../src/secret_sfx.js';
// 준비까지 (11/14 사장님 '2초 후에 납도 시작' — 일본 준비는 iaiArmTime 뒤 납도 SECRET.iaiSheathe 가 끝나야 · 帯刀 끄면 납도 없음 · secret.js IaiArm.extra)
const ARM = () => CONFIG.SECRET.iaiArmTime + (CONFIG.SECRET.iaiSheathe > 0 ? CONFIG.SECRET.iaiSheathe : 0);
// 11/11 이베리아 자리 바꿈 (사장님 '싱지르와 알티바슈 포르트의 위치와 역할을 바꾸자' — SECRET.iberianSecret 'altib' 기본): 이 파일은 싱지르 비기 소리 장면(무장 창 · 비기 터뜨림 — 사람 · AI)이라
//  그 판('spin')으로 묶는다(이 파일 안에서만). 새 판(비기 알티바슈 포르트 · 특수 공격 싱지르 한 걸음)은 tools/sim/ib_swap.test.mjs

const { Sound } = await import('../../src/sound.js');
const { TRADITIONS, playerSecretDef } = await import('../../src/schools.js');
const { PlayerSecretWatch } = await import('../../src/secret.js');
const { CHARACTERS_BY_ID } = await import('../../src/characters.js');
const { SOUND, SECRET, SKILL } = CONFIG;
const root = (p) => new URL(`../../${p}`, import.meta.url);
const G1 = 'secret/g1-clank';
const G2 = 'secret/g2-dry';

/** 소리 카드 없이 Sound.secretSfx 만 돌리는 가짜 — 어떤 녹음을 어느 묶음 · 음량 · 빠르기로 냈나만 적는다 */
function fakeSound() {
  const s = Object.create(Sound.prototype);
  const played = [];
  Object.assign(s, { _on: true, ctx: { currentTime: 0 }, useSamples: true, master: 'master', fleshBus: 'flesh', metalBus: 'metal', voices: [] });
  s.samples = { [`secret:${G1}`]: [{ name: G1 }], [`secret:${G2}`]: [{ name: G2 }] };
  s.event = (o) => {
    const ev = { ...o, srcs: [], end: s.ctx.currentTime };
    ev.out = { gain: { setTargetAtTime: (v) => (ev.stopped = v === 0) } };
    return ev;
  };
  s.layer = (ev, buf, o) => {
    ev.end = s.ctx.currentTime + 0.34;
    played.push({ file: buf.name, bus: ev.bus, gain: ev.gain, layer: o.gain, rate: o.rate, prio: ev.prio });
  };
  return { s, played };
}

/** 판 하나의 걸쇠: 사람(player.skill) · AI(ai) 수를 따로 — main.js newRound 와 같은 짝 */
function watchRound(g, s) {
  const reqs = [];
  const W = new SecretSfxWatch(
    [
      { who: 'player', fighter: g.player, count: () => g.player.skill.secretBursts, run: () => g.player.skill.sec },
      { who: 'ai', fighter: g.enemy, count: () => g.ai.secretBursts, run: () => g.ai.secretRun },
    ],
    (file, who, school) => {
      const n = s.played.length;
      s.s.secretSfx(file);
      reqs.push({ file, who, school, t: g.t, sounded: s.played.length - n });
    },
  );
  return { W, reqs };
}

/** 사람 비기 다섯 (secret_trail_probe.mjs 와 같은 판: 무기 · 유파 · 사이 · 창 사건) */
const CASES = {
  gonosen: { weapon: 'uchigatana', tr: 'japanese', gap: 1.9, ctx: {}, file: G1 },
  riso: { weapon: 'rapier', tr: 'italian', gap: 1.6, ctx: { ev: 'risoluto', path: 'hold', held: 0.6 }, file: G1 },
  gyeoksal: { weapon: 'qinggang', tr: 'chinese', gap: 1.35, ctx: { ev: 'gyeoksal', slot: 'geojeong', stance: 'geojeong' }, file: G1 },
  mord: { weapon: 'longsword', tr: 'german', gap: 0.75, ctx: { ev: 'press' }, file: G2 },
};

function playerRound(C) {
  const g = newRound({ weapon: C.weapon, weapon2: 'longsword', gap: C.gap, seed: 3, walls: false });
  g.ai.update = () => {}; // 상대는 멈춤 (사람 비기만 본다)
  Object.assign(g.player.skill, { corr: SKILL.corr, autoGuard: true });
  g.player.canShove = true;
  return g;
}

/** 사람 비기 하나를 내고 비기가 끝난 뒤 1 s 까지 스텝마다 tick — 소리 요청 목록 */
function firePlayer(key) {
  const C = CASES[key];
  const g = playerRound(C);
  const s = fakeSound();
  const { W, reqs } = watchRound(g, s);
  try {
    for (let i = 0; i < Math.round(1.6 / DT); i++) { g.step(); W.tick(); }
    assert.equal(reqs.length, 0, `${key}: 내기 전 0`);
    const S = playerSecretDef(C.tr) ?? TRADITIONS[C.tr].secret;
    assert.ok(g.player.skill.secret({ S, ctx: C.ctx }), `${key}: 비기를 냄`);
    let end = null;
    for (let i = 0; i < Math.round(5 / DT) && (end == null || g.t - end < 1); i++) {
      g.step();
      W.tick();
      if (end == null && !g.player.skill.sec) end = g.t;
    }
    assert.ok(end != null, `${key}: 비기가 끝남`);
    return { reqs, played: s.played, g };
  } finally {
    g.world.free();
  }
}

for (const [key, C] of Object.entries(CASES)) {
  test(`사람 ${key} (${C.tr}): 낸 순간 한 번 · ${C.file} · 쇳소리 묶음 · 음량 1 · 파일 크기 맞춤 · 빠르기 1 · 비기가 끝날 때까지 더 없음`, () => {
    const { reqs, played } = firePlayer(key);
    assert.equal(reqs.length, 1, JSON.stringify(reqs));
    assert.deepEqual([reqs[0].who, reqs[0].school, reqs[0].file, reqs[0].sounded], ['player', C.tr, C.file, 1]);
    assert.equal(played.length, 1);
    assert.deepEqual(played[0], { file: C.file, bus: 'metal', gain: 1, layer: 10 ** (SOUND.secretSfxTrimDb[C.file] / 20), rate: 1, prio: 2.5 });
  });
}

test('여러 수 비기(서보 연환 — 수마다 칼 길을 다시 엶 · run.burst 걸쇠): 두 수에 한 번', () => {
  const { reqs } = firePlayer('gyeoksal');
  assert.equal(reqs.length, 1, JSON.stringify(reqs));
  assert.equal(reqs[0].file, G1);
});

test('못 냄 · 실행 실패는 0: 탈진 · 서 있지 않음(secret() false) · 낸 스텝에 칼을 놓친 발도(instantResult.ok false)', () => {
  const C = CASES.gonosen;
  const g = playerRound(C);
  const s = fakeSound();
  const { W, reqs } = watchRound(g, s);
  const P = g.player;
  const S = playerSecretDef(C.tr);
  try {
    for (let i = 0; i < Math.round(1.6 / DT); i++) { g.step(); W.tick(); }
    const ex = Object.getOwnPropertyDescriptor(P.stamina, 'exhausted');
    Object.defineProperty(P.stamina, 'exhausted', { value: true, configurable: true });
    assert.equal(P.skill.secret({ S, ctx: {} }), false);
    if (ex) Object.defineProperty(P.stamina, 'exhausted', ex);
    else delete P.stamina.exhausted;
    const st = P.state;
    P.state = 'kneel';
    assert.equal(P.skill.secret({ S, ctx: {} }), false);
    P.state = st;
    g.step(); W.tick();
    assert.equal(reqs.length, 0);
    // 낸 뒤 그 스텝 끝 실행 전에 칼을 놓침 → 수는 올랐으나(화면 늦춤은 그대로) 비기는 못 걸림
    const n0 = P.skill.secretBursts;
    assert.ok(P.skill.secret({ S, ctx: {} }));
    assert.equal(P.skill.secretBursts, n0 + 1);
    P.armed = false;
    g.step();
    assert.equal(P.instantResult?.ok, false);
    assert.equal(secretFizzled(P, P.skill.sec), true);
    W.tick();
    P.armed = true;
    for (let i = 0; i < Math.round(1 / DT); i++) { g.step(); W.tick(); }
    assert.equal(reqs.length, 0, JSON.stringify(reqs));
    // 묵은 실패 결과 + 다른 칸의 비기(준비 · 베기 길)는 소리 냄
    assert.equal(secretFizzled({ instantResult: { ok: false } }, { stage: 'strike' }), false);
    assert.equal(secretFizzled({ instantResult: { ok: false } }, { stage: 'instant' }), true);
    assert.equal(secretFizzled({ instantResult: { ok: true } }, null), false);
  } finally {
    g.world.free();
  }
});

test('AI 고노센 (일본 숙련도 5 · AI 실행부 secretGo): 한 번 · g1 · 못 내면 0', () => {
  const g = newRound({ walls: false, weapon: 'longsword', weapon2: 'uchigatana', seed: 1, persona: { proficiency: 5 } });
  const s = fakeSound();
  const { W, reqs } = watchRound(g, s);
  const A = g.ai, E = g.enemy;
  try {
    assert.equal(A.secret?.do?.instant, true);
    let fired = 0;
    let failTried = false;
    g.before = () => g.player.move.set(0, g.t > 2 && E.foeDistance() > A.M.reach ? 0.6 : 0); // 사람 자리: 2 s 부터 AI 칼끝 거리까지 걸어 들어감 (저절로 낸 고노센도 센다)
    for (let i = 0; i < 120 * 12 && !fired; i++) {
      g.step();
      W.tick();
      const near = g.t > 2.6 && E.state === 'stand' && g.player.state === 'stand' && E.foeDistance() < A.M.reach + 0.3 && A.secretFree() && !A.secretRun;
      if (!near) continue;
      if (!failTried) {
        failTried = true;
        const keep = A.staminaRest;
        A.staminaRest = true; // 쉬는 중(기력) → secretGo false
        assert.equal(A.secretGo(A.secret, {}), false);
        A.staminaRest = keep;
      }
      if (A.secretGo(A.secret, {})) fired++;
    }
    g.before = null;
    g.step(); // 발도는 다음 afterStep 에 시작해 그때 소리를 부른다 (10/25 22:3x 부터 천천히 걸어 듦 창이 꺼져 저절로 낸 고노센이 앞서 소리를 내 두지 않음)
    W.tick();
    const before = reqs.length;
    for (let i = 0; i < 120 * 3; i++) { g.step(); W.tick(); }
    const firedAll = Object.values(A.stats.secrets ?? {}).reduce((n, x) => n + x.fired, 0);
    assert.ok(fired === 1 && firedAll >= 1, `낸 수 ${fired} / ${firedAll}`);
    assert.equal(reqs.length, firedAll, JSON.stringify(reqs)); // 저절로 낸 것(secretScan)이 있으면 그것도 한 번씩
    assert.ok(before >= 1);
    assert.ok(reqs.every((r) => r.who === 'ai' && r.school === 'japanese' && r.file === G1 && r.sounded === 1));
  } finally {
    g.world.free();
  }
});

// ⑧ 의 장면 (12/15 · 12/13 폼멜 AI 몫 시험 mordschlag.test.mjs MORD_AI_GAPS 와 같은 장면): 겹치지 않게 세우고 AI 가 앞으로 밀어 게임이 스스로 누르기를 건다
//  (발을 묶지 않음 · 누르기를 손으로 걸지 않음 · 내기 시작하면 미는 것을 멈춤). 옛 장면(0.7 m 에 세우고 발을 묶은 채 E.barge 를 손으로 걺)은 새 몸에서 칼 · 팔이 겹쳐
//  판 시작 정지 동안 벌어져 창은 열려도 붙은 거리 밖이라 내지 못했다(냄 null) — 장면 탓. 소리 줄(창 동안 0 · 낸 순간 한 번 · g2)은 그대로
//  SFX_MORD_GAPS 세우는 가슴 사이(m — 폼멜 AI 몫의 잰 띠 1.05 ~ 1.2 의 가운데 두 칸) · SFX_MORD_STILL 밀기 앞에 가만히 두는 시간(s) · SFX_MORD_WAIT 내기를 기다리는 한도(s) · SFX_MORD_GAP_TOL 가만히 둔 뒤 벌어짐 허용(m)
//  SFX_MORD_HOLD 창이 열린 뒤 내기를 붙들어 두는 스텝 수 — 이 장면은 창이 열린 스텝에 곧장 내므로(창 동안 0 스텝), 붙들지 않으면 '창 동안 소리 없음'이 아무것도 못 본다
//   (12/15 흔들어 봄: 창이 열릴 때 소리를 내게 고쳐도 통과했음). 붙드는 법 = 다른 비기와 같은 문(ai.secretFree)을 그 스텝 동안만 닫음 · 창 시간(SECRET.playerWindow)보다 짧게
// 12/15 (감사 서른여섯째 2 — 시험만 · 소리 줄은 그대로 · 장면을 고르는 법만 바뀜): 세우는 가슴 사이를 두 칸에 못박지 않고 mordschlag.test.mjs MORD_AI_GAPS 와 같은 열두 칸을 차례로 돌린다.
//  까닭[잰 12/15 · 그때는 열두 칸]: 누르기가 1.5 s 를 채워 창이 열리는지는 AI 가 밀고 들어가 처음 닿는 꼴에 달려 있어, 걷기 시작이 0.1 s 만 달라져도 창이 열리는 칸이 옮겨 간다(전의 두 칸 가운데 1.1 은
//   걷기의 시작 · 멈춤 도움을 켠 후보에서 누르기가 끊겨 창 null). 열두 칸 가운데 장면 전제(누르기 · 창 · 냄 · 끝 · 붙은 거리 안 · 창이 열린 채 SFX_MORD_HOLD 스텝)가 서는 칸은 본판 10 · 후보 11.
//  칸을 늘 모두 돈다. 칸마다: 낸 칸은(전제가 다 서지 않아도) 소리 줄을 모두 본다(하나라도 어기면 깨짐 · 낸 뒤 끝나지 않는 것도 깨짐) · 끝까지 못 낸 칸은 '못 냄 = 소리 0' 을 본다 ·
//   장면 전제(누르기 · 창 · 냄 · 끝 · 붙은 거리 안 · 창이 열린 채 SFX_MORD_HOLD 스텝)가 다 선 칸이 SFX_MORD_NEED 에 못 미치면 깨짐('창 동안 소리 없음'을 제대로 본 칸이 모자람 — AI 가 아예 안 내도 여기서 깨진다)
// 12/26 (감사 예순여섯째 4 — 시험만 · 줄은 그대로 · 장면 수와 문턱만 바뀜): 열두 칸 · 문턱 4 → 고르게 편 스무 칸(0.86 ~ 1.43 m · 0.03 씩) · 문턱 7. 까닭: 같은 장면을 120 칸으로 훑으면 전제가 다 서는 몫은 75/120 —
//   열둘 가운데 넷에 못 미칠 몫이 0.95 % 로 1 % 에 걸려 있었다(본판의 열두 칸 값도 10 → 8). 스물 가운데 일곱에 못 미칠 몫 = Σ(i<7) C(20,i) p^i (1−p)^(20−i) = 0.32 % · 몫이 절반으로 줄면 56 % 로 깨진다
//   (120 칸을 스무 칸씩 여섯 갈래로 나눈 가장 적은 수 9 · physics-2 가지의 docs/strike/physics2_proto/r99/gate_values.txt)
//  SFX_MORD_NEED 전제가 다 서야 하는 칸 수 · SFX_MORD_AFTER 낸 뒤 끝나기를 더 기다리는 한도(s — 기다리는 한도 끝에 낸 칸도 끝을 보게)
const SFX_MORD_GAPS = Array.from({ length: 20 }, (_, i) => +(0.86 + 0.03 * i).toFixed(3)), SFX_MORD_NEED = 7, SFX_MORD_AFTER = 3, SFX_MORD_STILL = 0.3, SFX_MORD_WAIT = 10, SFX_MORD_GAP_TOL = 0.05, SFX_MORD_HOLD = 6;
const sfxChestGap = (a, b) => Math.hypot(a.bodies.chest.translation().x - b.bodies.chest.translation().x, a.bodies.chest.translation().z - b.bodies.chest.translation().z);
test('AI 모르트슐라크 (독일 숙련도 5 · mordTick → mordGo): 누르기 · 창 동안 0 · 낸 순간 한 번 · g2', () => {
  const seen = [], noScene = [];
  for (const gap0 of SFX_MORD_GAPS) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', gap: gap0, seed: 7, walls: false, AIClass: AI, persona: { proficiency: { german: 5 }, planOff: true } }); // 3 단계(11/14): 비기 셈을 보는 장면 — 독일 플랜 전 판(planOff · 인물 칸 없는 밀치기 몸 아님)
  const s = fakeSound();
  const { W, reqs } = watchRound(g, s);
  const P = g.player, E = g.enemy, ai = g.ai;
  try {
    assert.equal(ai.secret?.name, 'mordschlag');
    const S = ai.secret, PR = ai.press; // 판당 1 번 (10/29 19:5x — 다 쓰면 ai.secret · ai.press 를 비움 · dropSecret)
    ai.watch = () => {};
    E.canShove = true; // 싸우는 몸은 밀칠 수 있다 (main.js 가 판마다 두는 것)
    let push = 0;
    ai.moveFeet = function () { this.me.move.set(0, push); this.me.stickX = 0; this.me.stickY = push; };
    for (let i = 0; i < Math.round(SFX_MORD_STILL / DT); i++) { g.step(); W.tick(); }
    assert.ok(Math.abs(sfxChestGap(P, E) - gap0) <= SFX_MORD_GAP_TOL, `${gap0}: 겹치지 않게 세움 — 가만히 둔 뒤 가슴 사이 ${sfxChestGap(P, E).toFixed(3)} m (장면 전제)`);
    assert.equal(E.barge, null, `${gap0}: 누르기를 손으로 걸지 않음 (장면 전제)`);
    push = 1; // 실제 누르기처럼 앞으로 민다 — 밀치기 걸음 · 누르기는 게임이 건다 · 내기 시작하면 미는 것을 멈춘다
    let pressed = false, opened = null, fired = null, ended = null, quietBeforeFire = true, fireGap = null;
    const free0 = ai.secretFree; let held = 0; ai.secretFree = function () { return false; }; // 창이 열릴 때까지 · 열린 뒤 SFX_MORD_HOLD 스텝 동안 내기를 붙듦 (위 머리말)
    for (let i = 0; (i < Math.round(SFX_MORD_WAIT / DT) || (fired != null && g.t - fired < SFX_MORD_AFTER)) && ended == null; i++) { // 기다리는 한도 끝에 낸 칸은 SFX_MORD_AFTER s 더 — 끝을 보게
      g.step();
      W.tick();
      if (E.barge?.phase === 'press') pressed = true;
      if (opened == null && PR.wins > 0) opened = g.t;
      if (opened != null && ai.secretFree !== free0 && ++held > SFX_MORD_HOLD) ai.secretFree = free0;
      if (fired == null && ai.secretRun?.stage === 'mord') { fired = g.t; fireGap = sfxChestGap(P, E); push = 0; }
      if (fired == null && reqs.length) quietBeforeFire = false;
      if (fired != null && ended == null && !ai.secretRun) ended = g.t;
    }
    for (let i = 0; i < 120; i++) { g.step(); W.tick(); }
    if (fired == null) { // 끝까지 못 낸 칸: 소리 0 (누르기 · 창만으로는 소리 없음) — 소리 줄을 볼 것이 없으니 적어 두고 다음 칸으로
      assert.equal(reqs.length, 0, `${gap0}: 끝까지 못 낸 판은 소리 0 ${JSON.stringify(reqs)}`);
      noScene.push(`${gap0}: 누르기 ${pressed} · 창 ${opened} · 냄 null`);
      continue;
    }
    // 낸 칸: 소리 줄은 장면 전제가 다 서지 않아도 모두 본다 (줄은 전과 같음)
    assert.ok(ended != null, `${gap0}: 낸 뒤 끝남 — 냄 ${fired} · 끝 ${ended}`);
    assert.ok(quietBeforeFire, `${gap0}: 누르기 · 창 동안 소리 없음`);
    assert.equal(ai.secretStat(S).fired, 1, `${gap0}`);
    assert.equal(reqs.length, 1, JSON.stringify(reqs));
    assert.deepEqual([reqs[0].who, reqs[0].school, reqs[0].file, reqs[0].sounded], ['ai', 'german', G2, 1]);
    assert.ok(Math.abs(reqs[0].t - fired) <= 2 * DT);
    try { // 장면 전제 (줄은 전과 같음) — 다 서야 '창 동안 소리 없음'을 제대로 본 칸으로 센다
      assert.ok(pressed, `${gap0}: 게임이 누르기를 검 (장면 전제)`);
      assert.ok(opened != null && fired != null && ended != null, `${gap0}: 창 ${opened} · 냄 ${fired} · 끝 ${ended}`);
      assert.ok(fireGap <= CONFIG.SECRET.mordCloseN, `${gap0}: 낼 때 가슴 사이 ${fireGap?.toFixed(3)} m — 붙은 거리 안 (장면 전제)`);
      assert.ok(fired - opened >= SFX_MORD_HOLD * DT - 1e-9, `${gap0}: 창이 열린 채 ${SFX_MORD_HOLD} 스텝 넘게 지난 뒤 냄 — 창 ${opened?.toFixed(4)} · 냄 ${fired?.toFixed(4)} (장면 전제 — '창 동안'을 실제로 봄)`);
      seen.push(gap0);
    } catch (e) {
      if (!(e instanceof assert.AssertionError)) throw e;
      noScene.push(e.message);
    }
  } finally {
    g.world.free();
  }
  }
  assert.ok(seen.length >= SFX_MORD_NEED, `장면 전제가 서 소리 줄을 본 칸 ${seen.length} (${seen.join(' · ') || '없음'}) — ${SFX_MORD_NEED} 칸은 봐야 한다 · 전제가 안 선 칸: ${noScene.join(' / ')}`);
});

test('걸쇠 셈: 새 판 바탕(묵은 수는 안 터짐) · 같은 화면 둘이 내면 각자 유파로 한 번씩 · 수가 둘 올라도 한 번 · 잔상(instantArc)만 바뀌면 0 · 표에 없는 유파 0', () => {
  const P = { swordArt: { tradition: 'german' }, skill: { secretBursts: 7 }, instantArc: { id: 3 } };
  const E = { swordArt: { tradition: 'japanese' } };
  const A = { secretBursts: 4 };
  const got = [];
  const W = new SecretSfxWatch(
    [
      { who: 'player', fighter: P, count: () => P.skill.secretBursts, run: () => null },
      { who: 'ai', fighter: E, count: () => A.secretBursts, run: () => null },
    ],
    (file, who) => got.push([who, file]),
  );
  assert.deepEqual(W.tick(), []); // 지난 판 수 7 · 4 는 바탕
  P.instantArc = { id: 4, kind: 'art' }; // 고유 동작 잔상
  assert.deepEqual(W.tick(), []);
  P.skill.secretBursts++;
  A.secretBursts++;
  W.tick();
  assert.deepEqual(got, [['player', G2], ['ai', G1]]);
  A.secretBursts += 2;
  W.tick();
  assert.equal(got.length, 3);
  P.swordArt.tradition = 'none';
  P.skill.secretBursts++;
  assert.deepEqual(W.tick(), [{ who: 'player', school: 'none', file: null }]);
  assert.equal(got.length, 3);
  // 수가 줄면(새 몸 · 되돌림) 소리 없이 바탕만 옮김
  A.secretBursts = 0;
  assert.deepEqual(W.tick(), []);
});

test('연결표 = 사장님 10/25 결정 · 소리 끔 · 녹음 없음 · 녹음 받기', async () => {
  assert.deepEqual(SOUND.secretSfxFiles, { japanese: G1, italian: G1, chinese: G1, iberian: G2, german: G2 });
  assert.deepEqual(['japanese', 'italian', 'chinese', 'iberian', 'german', 'none', null].map((k) => secretSfxFile(k)), [G1, G1, G1, G2, G2, null, null]);
  assert.equal(SOUND.secretSfxGain, 1); // 사장님 10/25 18:4x '음량 1.0으로'
  const a = fakeSound();
  a.s._on = false; // 음소거
  assert.equal(a.s.secretSfx(G1), null);
  a.s._on = true;
  delete a.s.samples[`secret:${G2}`]; // 아직 안 읽힘 → 합성으로 대신하지 않음
  assert.equal(a.s.secretSfx(G2), null);
  // 녹음 받기: 두 파일 (fetch 대신 decodeSample 을 바꿔 낌)
  const b = Object.create(Sound.prototype);
  const asked = [];
  Object.assign(b, { samples: {}, decodeSample: async (f) => (asked.push(f), { name: f }) });
  await b.loadSamples();
  assert.ok(asked.includes(`${G1}`) && asked.includes(`${G2}`));
  assert.ok(b.samples[`secret:${G1}`]);
});

test('g1 · g2 크기 맞춤 (사장님 10/25 18:4x \'g1과 g2 소리 크기 맞춰\'): 받은 MP3 바이트 그대로 · 녹음 한 겹 음량만 · 맞춘 뒤 순간 크기 차 0.1 dB 안 · 키운 최고도 리미터(−6 dB) 아래', () => {
  // 순간 크기(EBU R128 · BS.1770 K 가중 · 400 ms 창 최고 — LUFS)는 받은 MP3 를 48 kHz 로 풀어 잰 값 (docs/import/secret_audio_import_2026-10-25.md §5)
  const LOUD = { [G1]: -20.53, [G2]: -23.79 };
  const T = SOUND.secretSfxTrimDb;
  assert.deepEqual(T, { [G1]: 0, [G2]: 3.3 });
  assert.ok(Math.abs(LOUD[G1] + T[G1] - (LOUD[G2] + T[G2])) < 0.1, '맞춘 뒤 크기 차');
  // 최고(받은 measurements 의 4 배 오버샘플 최고 dBTP) + 맞춤 + 이벤트 음량 + 전체 음량 → 리미터(sound.js build — 문턱 −6 dB) 아래
  const M = JSON.parse(fs.readFileSync(root('docs/import/secret_audio_20261025/measurements.json'), 'utf8'));
  const db = (x) => 20 * Math.log10(x);
  for (const [name, f] of [['g1-clank', G1], ['g2-dry', G2]]) {
    const peak = Math.max(M[name].files.mp3.truePeak4xDbFS, M[name].pcmPeakDbFS) + T[f] + db(SOUND.secretSfxGain) + db(SOUND.volume);
    assert.ok(peak < -6.5, `${name} 최고 ${peak.toFixed(2)} dBTP`);
  }
  // 소리 카드 가짜: 파일마다 녹음 한 겹 음량
  const a = fakeSound();
  a.s.secretSfx(G1);
  a.s.secretSfx(G2);
  assert.deepEqual(a.played.map((p) => [p.file, p.gain, +p.layer.toFixed(4)]), [[G1, 1, 1], [G2, 1, +(10 ** (3.3 / 20)).toFixed(4)]]);
});

test('일시정지 · 새 판: 울리던 비기 소리를 줄여 끔 (다른 싸움 소리는 그대로)', () => {
  const a = fakeSound();
  const stopped = [];
  a.s.secretSfx(G1);
  const ev = a.s._secretEv;
  ev.srcs.push({ stop: (t) => stopped.push(t) });
  a.s.setPaused(true);
  assert.equal(ev.stopped, true);
  assert.equal(stopped.length, 1);
  assert.equal(a.s._secretEv, null);
  a.s.setPaused(true); // 다시 불려도 아무 일 없음
  assert.equal(stopped.length, 1);
  a.s.secretSfx(G2);
  const ev2 = a.s._secretEv;
  a.s.ctx.currentTime = 1; // 이미 끝난 소리는 건드리지 않음
  a.s.stopSecretSfx();
  assert.equal(ev2.stopped, undefined);
});

test('녹음 파일: 받은 그대로(샛별 저장소 2fa0b2ae measurements 해시) · MPEG-1 48 kHz 모노 · 출처 · CC0 기록', () => {
  const M = JSON.parse(fs.readFileSync(root('docs/import/secret_audio_20261025/measurements.json'), 'utf8'));
  for (const [name, f] of [['g1-clank', G1], ['g2-dry', G2]]) {
    const b = fs.readFileSync(root(`public/sfx/${f}.mp3`));
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), M[name].files.mp3.sha256, name);
    let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
    while (!(b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0)) i++;
    assert.deepEqual([(b[i + 1] >> 3) & 3, (b[i + 1] >> 1) & 3, (b[i + 2] >> 2) & 3, (b[i + 3] >> 6) & 3], [3, 1, 1, 3], name); // MPEG-1 · Layer III · 48 kHz · 모노
    const wav = fs.readFileSync(root(`docs/import/secret_audio_20261025/masters/${name}.wav`));
    assert.equal(crypto.createHash('sha256').update(wav).digest('hex'), M[name].files.wav.sha256);
  }
  const lic = fs.readFileSync(root('public/sfx/secret/LICENSE.txt'), 'utf8');
  assert.ok(lic.includes('CC0 1.0') && lic.includes('581594') && lic.includes('772113') && lic.includes('seax-unsheathe-02.wav'));
  assert.ok(fs.readFileSync(root('public/sfx/LICENSE.txt'), 'utf8').includes('secret/LICENSE.txt'));
});
