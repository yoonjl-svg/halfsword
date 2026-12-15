// 뛰기 시작 · 박찬 발 디딜 자리 시험 (12/03 '빠르게 걸어도 서 있는 다리' 고침 묶음 — src/run.js runStep · src/gait.js fastBegin · burstAhead · target):
//  ① 뛰기는 빠른 걸음(gait.fastK > 1)이 걸린 스텝에는 켜지지 않고 그 걸음이 끝난 스텝에 켜진다 — 빠른 걸음이 안 걸린 몸은 켜지는 스텝이 전과 같다.
//  ② 박찬 발(burstLeg)의 길: 선 채로 건 옆 박차기(이베리아)는 가는 쪽 발이면 전과 같은 옛 내다보기(burstAhead · 한도 없음) · 먼 쪽 발이면 캡처 점 디딤 ·
//     움직이는 몸에 건 옆 박차기(sideDash)는 어느 발이든 옛 내다보기이되 목표 빠르기는 다리 한도(legVRun)까지 ·
//     독일 박찬 걸음(파고들기 · 뒤 박차기)은 전과 같은 길(걸린 동안 캡처 점 디딤 · 빠른 걸음이 끝난 뒤는 한도 없는 옛 내다보기).
//  넘어진 판 수가 아니라 기제를 묻는다: 박찬 발의 target 부름마다 '옛 내다보기를 불렀나 · 그 값이 어느 식과 같은가'를 직접 본다(본판의 숫자를 박지 않음).
//  node --test tools/sim/run_burst_foot.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, newRound, DT, THREE } from './harness_m.mjs';
import { runStep } from '../../src/run.js';

const { RUN, GAIT } = CONFIG;
const N_HOLD = Math.ceil(RUN.hold / DT - 1e-9); // 끝까지 민 첫 스텝부터 세어 뛰기가 켜지는 스텝 (run.js: 버틴 셈 ≥ RUN.hold − 1e-9)
const STEP_T = 0.45; // 걸음 하나 (s) — 빠른 걸음을 기다리는 몫의 선 [확인 전 12/03]

// ── ① 뛰기 시작 (판 없이 runStep 만) ──
/** runStep 만 부르는 몸 (tools/sim/run.test.mjs 의 mock 과 같은 칸) — gait.fastK 를 시험이 정한다 */
function mock(fastK, ai = false) {
  return {
    humanInput: !ai, aiControlled: ai, // 누가 몰든 같은 길이어야 한다 (사람 / AI 가름 없음)
    alive: true, state: 'stand', feetHeld: false, heading: 0, legHealth: 1, weapon: {}, swordArt: { tradition: 'german' },
    gait: { active: true, P: GAIT, ...(fastK === undefined ? {} : { fastK }) }, skill: {}, faceTarget: { x: 10, y: 1, z: 0 },
    stamina: { value: 100, exhausted: false, attacking: false, guarding: false, infinite: false },
    bodies: { pelvis: { translation: () => ({ x: 0, y: 0.9, z: 0 }), linvel: () => ({ x: 0, y: 0, z: 0 }) } },
    move: new THREE.Vector2(), stickX: 0, stickY: 1, runReach: 0, wearsPlate: () => false,
  };
}
const press = (f) => { f.runReach = 1; f.move.set(f.stickX, f.stickY); runStep(f, DT); return f.run.on; };

test('뛰기 시작: 빠른 걸음이 걸린 스텝에는 켜지지 않고(버틴 셈은 그대로) 그 걸음이 끝난 스텝에 곧바로 켜진다 — 배율이 얼마든(1 보다 크면) · 누가 몰든', () => {
  // 배율: 이탈리아 빠른 디딤 1.78 · 독일 박찬 걸음(digV ÷ moveSpeed = 1.375) · 1 을 조금 넘는 값
  for (const k of [1.78, GAIT.digV / GAIT.moveSpeed, 1.02]) {
    for (const ai of [false, true]) {
      const f = mock(k, ai), who = `fastK ${k.toFixed(3)} · ${ai ? 'AI 가 모는 몸' : '사람 몸'}`;
      for (let i = 1; i <= N_HOLD + 30; i++) assert.equal(press(f), false, `${who}: 빠른 걸음이 걸린 스텝 ${i} (버틴 셈이 찬 스텝 = ${N_HOLD}) 에는 걷기`);
      assert.ok(f.run.hold >= RUN.hold - 1e-9, `${who}: 기다리는 동안 버틴 셈은 지워지지 않는다`);
      f.gait.fastK = 1;
      assert.equal(press(f), true, `${who}: 빠른 걸음이 끝난 첫 스텝에 켜진다`);
      assert.equal(f.run.runs, 1);
      assert.equal(f.run.hold, 0);
    }
  }
});

test('뛰기 시작: 빠른 걸음이 안 걸린 몸은 전과 같은 스텝에 켜진다 (버틴 셈이 찬 바로 그 스텝 — fastK 1 · fastK 칸이 없는 몸 · 누가 몰든)', () => {
  for (const k of [1, undefined]) {
    for (const ai of [false, true]) {
      const f = mock(k, ai);
      for (let i = 1; i < N_HOLD; i++) assert.equal(press(f), false, `스텝 ${i} 는 걷기`);
      assert.equal(press(f), true, `스텝 ${N_HOLD} 에 켜진다 (fastK ${k} · ${ai ? 'AI' : '사람'})`);
    }
  }
});

// ── 판 (사람 입력이 모는 몸 하나 · 상대는 멀리 가만히) ──
class Still { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
function round(weapon, seed = 11) {
  const G = newRound({ walls: false, weapon, seed, AIClass: Still, gap: 3 });
  for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); }
  const P = G.player;
  P.humanInput = true;
  const go = (secs, mx, my, reach = 0, each) => {
    const n = Math.round(secs / DT);
    for (let i = 0; i < n; i++) { P.move.set(mx, my); P.stickX = mx; P.stickY = my; P.runReach = reach; G.step(); if (each?.(i) === false) break; }
  };
  go(1.5, 0, 0); // 서서 자리 잡기
  return { G, P, g: P.gait, go };
}

/** 끝까지 민 채 뛰기가 켜질 때까지 → { n 켜진 스텝(누른 첫 스텝 = 1) · kOn 켜진 스텝에 runStep 이 본 fastK · kHold 버틴 셈이 찬 스텝에 본 fastK · first 버틴 셈이 찬 뒤 fastK 가 1 로 보인 첫 스텝 } */
function pressUntilRun(R) {
  const { P, g } = R;
  const o = { n: null, kOn: null, kHold: null, first: null };
  let i = 0, k = g.fastK; // 다음 스텝의 runStep 이 볼 값 = 지난 스텝 걸음 셈이 남긴 fastK (fighter.step: runStep 이 걸음 셈보다 먼저)
  R.go(RUN.hold + 1.2, 0, 1, 1, () => {
    i++;
    const seen = k;
    k = g.fastK;
    if (i === N_HOLD) o.kHold = seen;
    if (i >= N_HOLD && o.first == null && !(seen > 1)) o.first = i;
    if (P.run?.on) { o.n = i; o.kOn = seen; return false; }
  });
  return o;
}

// 12/15 (감사 서른여섯째 2 — 시험만 · 줄은 그대로 · 걷는 길이만 여럿으로): 누르기 앞에 걷는 길이를 한 값(1.2 s)에 못박지 않고 RUN_TEMPO_WALKS 다섯 값으로 판을 따로 돈다.
//  까닭[잰 12/15]: 이 시험이 보려는 것은 '버틴 셈이 빠른 디딤 가운데 차는 누름'인데, 그 누름이 생기는지는 걷기 시작부터 센 박자의 자리에 달려 있다 — 레이피어의 박자 한 바퀴 1.2 s 가운데
//   빠른 디딤은 0.4 s 쯤(본판 d79f9847: 걷는 길이 1.0 ~ 1.35 s · 2.2 ~ 2.55 s 에서 걸림). 걷기의 시작 · 멈춤 도움을 켠 후보(physics2_proto/r89/aid_narrow.patch)는 그 자리가 0.25 s 늦어
//   (1.25 ~ 1.65 s · 2.45 s ~) 1.2 s 한 값으로는 두 누름 모두 빠른 디딤 밖에 떨어져 아래 전제 줄이 깨졌다(고침을 못 보는 판). 0.25 s 씩 다섯 값은 박자 한 바퀴를 덮어
//   (값 사이 0.25 s · 한 바퀴를 돌아온 틈 0.2 s — 둘 다 빠른 디딤 0.4 s 보다 짧음) 박자의 자리가 어디로 옮겨 가도 적어도 한 누름은 빠른 디딤 가운데 찬다. 씨앗은 이 판에 닿지 않음(같은 값).
const RUN_TEMPO_WALKS = [1.0, 1.25, 1.5, 1.75, 2.0];
test('뛰기 시작 (판 · 레이피어 — 이탈리아 박자 걸음): 버틴 셈이 빠른 디딤 가운데 차면 그 디딤이 끝난 첫 스텝에 켜진다 · 기다리는 몫은 걸음 하나 안', () => {
  const got = [];
  for (const w of RUN_TEMPO_WALKS) {
    const R = round('rapier');
    R.go(w, 0, 1);
    for (let c = 0; c < 2; c++) {
      got.push(pressUntilRun(R));
      R.go(1.0, 0, 1, 0); // 걷기로 (버틴 셈 · 뛰기 지움)
    }
    R.G.world.free();
  }
  for (const [c, o] of got.entries()) {
    assert.notEqual(o.n, null, `누름 ${c}: 뛰기가 켜져야`);
    assert.ok(!(o.kOn > 1), `누름 ${c}: 뛰기가 켜진 스텝에 빠른 걸음이 걸려 있음 (fastK ${o.kOn} · 스텝 ${o.n} · 버틴 셈이 찬 스텝 ${N_HOLD})`);
    assert.equal(o.n, o.first, `누름 ${c}: 버틴 셈이 찬 뒤 빠른 걸음이 안 걸린 첫 스텝에 켜져야`);
    assert.ok((o.n - N_HOLD) * DT <= STEP_T + 1e-9, `누름 ${c}: 기다린 몫 ${((o.n - N_HOLD) * DT).toFixed(3)} s 가 걸음 하나(${STEP_T} s) 안`);
  }
  assert.ok(got.some((o) => o.kHold > 1), '이 판에는 버틴 셈이 빠른 디딤 가운데 차는 누름이 있어야 한다 (없으면 이 시험은 고침을 못 본다 — 흔듦 · 걷는 길이를 바꿀 것)');
  assert.ok(got.some((o) => o.n > N_HOLD), '그 누름은 기다렸다가 켜진다');
});

test('뛰기 시작 (판 · 긴칼 — 박자 걸음 없음): 켜지는 스텝이 전과 같다 (버틴 셈이 찬 바로 그 스텝)', () => {
  const R = round('longsword');
  R.go(1.2, 0, 1); // 걷기 시작의 파고들기(박찬 걸음 둘)는 여기서 끝난다
  const o = pressUntilRun(R);
  R.G.world.free();
  assert.ok(!(o.kHold > 1), '버틴 셈이 찬 스텝에 빠른 걸음 없음');
  assert.equal(o.n, N_HOLD);
});

// ── ② 박찬 발의 길 ──
/** 옛 내다보기 식 (gait.js burstAhead 와 같은 셈 · cap = 목표 빠르기 한도 — 없으면 Infinity). c = 부를 때의 값 */
function aheadRef(c, cap) {
  let wx = c.want.x, wz = c.want.z, k = c.k;
  if (c.fore) { const wfo = wx * c.fwd.x + wz * c.fwd.z; wx += c.fwd.x * wfo * (k - 1); wz += c.fwd.z * wfo * (k - 1); k = 1; }
  const w = Math.hypot(wx, wz);
  if (w < 1e-6) return { x: c.vx, z: c.vz, px: c.p.x + c.vx * c.remain, pz: c.p.z + c.vz * c.remain, raw: 0 };
  const ux = wx / w, uz = wz / w, raw = w * k, W = Math.min(raw, cap);
  const va = c.vx * ux + c.vz * uz, a = GAIT.maxAccel * GAIT.burstAccel, s = Math.sign(W - va);
  const tr = Math.min(c.remain, Math.abs(W - va) / a);
  const d = va * tr + 0.5 * s * a * tr * tr + W * (c.remain - tr);
  const vEnd = va + s * a * tr;
  return { x: c.vx + (vEnd - va) * ux, z: c.vz + (vEnd - va) * uz, px: c.p.x + (c.vx - va * ux) * c.remain + ux * d, pz: c.p.z + (c.vz - va * uz) * c.remain + uz * d, raw, along: vEnd, va };
}
const same = (o, r) => Math.abs(o.x - r.x) < 1e-12 && Math.abs(o.z - r.z) < 1e-12 && Math.abs(o.px - r.px) < 1e-12 && Math.abs(o.pz - r.pz) < 1e-12;

/** 박찬 발의 target 부름을 적는다 → rec[] { kick 독일 박찬 걸음이 걸렸나 · side · dash · follow · call 옛 내다보기를 불렀으면 그때의 값과 돌려준 값 · cap 캡처 점 디딤인가 · reach 골반 ~ 디딜 자리 · lv 다리 한도 ·
 *   lead 박찬 발이 가는 쪽 발인가(l.side 가 박찬 쪽) · k 그때의 fastK · dv 그 부름이 stepVel 에 넘긴 걸음 몫(캡처 점 디딤일 때) · tag 시험이 붙이는 표 } */
function watch(R) {
  const { P, g } = R;
  const rec = [];
  let call = null, dv = null;
  const ahead = g.burstAhead, target = g.target, stepVel = g.stepVel;
  rec.tag = null;
  g.stepVel = function (want, d) { dv = d; return stepVel.call(this, want, d); };
  g.burstAhead = function (p, want, remain, fwd) {
    const c = { p: { x: p.x, z: p.z }, want: { x: want.x, z: want.z }, fwd: { x: fwd.x, z: fwd.z }, remain, vx: this.vf.x, vz: this.vf.z, k: this.fastK, fore: this.fastFore };
    const o = ahead.call(this, p, want, remain, fwd);
    call = { c, o: { x: o.x, z: o.z, px: o.px, pz: o.pz } };
    return o;
  };
  g.target = function (l, want, fwd, rgt, remain) {
    const burst = l === this.burstLeg, kick = this.kickNow();
    call = null;
    dv = null;
    target.call(this, l, want, fwd, rgt, remain);
    rec.last = { want: { x: want.x, z: want.z }, fwd: { x: fwd.x, z: fwd.z }, rgt: { x: rgt.x, z: rgt.z } }; // 걸음 셈이 쓰는 방향 값 (바로 부르는 시험이 빌려 씀)
    if (!burst) return;
    const p = P.bodies.pelvis.translation();
    rec.push({ kick, side: this.fastSide, dash: this.fastDash, follow: this.follow, call, cap: l.capIdeal, reach: Math.hypot(l.p1.x - p.x, l.p1.z - p.z), lv: this.legVRun(), lead: l.side * this.fastSide > 0, k: this.fastK, dv, tag: rec.tag });
  };
  return rec;
}

const SETTLE = 0.6; // 판 시작 정지가 풀릴 때까지 더 서 있는 시간 (s) — round() 의 1.5 s 에 더함 [확인 전 12/03]

test('선 채로 건 옆 박차기 (츠바이핸더 — 이베리아) · 자리 잡고 선 몸의 한 번 박차기: 박찬 발은 가는 쪽 발이고 전과 같은 옛 내다보기(한도 없음)로 딛는다 — 곧게 옆 · 비스듬히 뒤옆', () => {
  for (const [mx, my] of [[1, 0], [-1, 0], [1, -0.7]]) {
    const R = round('zweihander');
    const rec = watch(R);
    R.go(SETTLE, 0, 0);
    R.go(0.8, mx, my);
    const st = R.P.state;
    R.G.world.free();
    const who = `스틱 ${mx},${my}`;
    assert.ok(rec.length >= 5, `${who}: 옆 박찬 발이 떠야 (target 부름 ${rec.length})`);
    for (const [i, r] of rec.entries()) {
      assert.equal(r.side, Math.sign(mx), `${who}: 옆 박차기`);
      assert.equal(r.kick, false, `${who} 부름 ${i}: 옆 박찬 발은 독일 박찬 걸음(kickStep)이 아니다 — 걷는 한도에 박찬 배율이 붙지 않는다`);
      assert.equal(r.follow, false, '이베리아는 유파 걸음 follow 가지로 가지 않는다');
      assert.ok(!r.dash, `${who}: 선 채로 건 박차기에는 움직이는 몸 표시(fastDash)가 없다`); // (본판에는 이 칸이 없다 — 이 시험은 본판에서도 통과한다: 한 번 박차기의 길은 전과 같다)
      assert.equal(r.lead, true, `${who} 부름 ${i}: 자리 잡고 선 몸의 박찬 발은 가는 쪽 발`);
      assert.notEqual(r.call, null, `${who} 부름 ${i}: 가는 쪽 박찬 발은 옛 내다보기(burstAhead)로 딛는다 — 한 번 박차기의 거리를 지키는 길`);
      assert.equal(r.cap, false);
      const ref = aheadRef(r.call.c, Infinity);
      assert.ok(same(r.call.o, ref), `${who} 부름 ${i}: 내다본 값이 전의 식(한도 없음 · 목표 ${ref.raw.toFixed(3)} m/s)과 다름`);
    }
    assert.ok(rec.some((r) => aheadRef(r.call.c, Infinity).raw > r.lv + 0.1), `${who}: 한도 없는 목표가 다리 한도를 넘는 부름이 있어야 한다 (없으면 '한도 없음'을 못 본다)`);
    assert.equal(st, 'stand');
  }
});

test('선 채로 좌우로 잇달아 건 옆 박차기 (판): 먼 쪽 발이 박찬 발이 되면 옛 내다보기를 부르지 않고 캡처 점 디딤(걸음 몫 kickDv)으로 · 가는 쪽 발이면 전과 같은 옛 내다보기', () => {
  const R = round('zweihander');
  const rec = watch(R);
  R.go(SETTLE, 0, 0);
  for (let k = 0; k < 6; k++) {
    rec.tag = k;
    R.go(0.6, k % 2 ? -1 : 1, 0);
    R.go(1.0, 0, 0);
    if (R.P.state !== 'stand') break;
  }
  const st = R.P.state;
  R.G.world.free();
  assert.equal(st, 'stand', '이 판은 넘어지지 않는다');
  let nFar = 0, nLead = 0;
  for (const [i, r] of rec.entries()) {
    assert.notEqual(r.side, 0, '옆 박차기');
    assert.equal(r.kick, false, `부름 ${i}(번 ${r.tag}): 옆 박찬 발은 가는 쪽이든 먼 쪽이든 독일 박찬 걸음(kickStep)이 아니다 — 캡처 점으로 딛는 먼 쪽 발에도 박찬 배율이 붙지 않는다`);
    assert.equal(r.follow, false);
    if (r.dash) { assert.notEqual(r.call, null, `부름 ${i}(번 ${r.tag}): 움직이는 몸에 건 박찬 발은 옛 내다보기`); continue; }
    if (r.lead) {
      nLead++;
      assert.notEqual(r.call, null, `부름 ${i}(번 ${r.tag}): 가는 쪽 박찬 발은 옛 내다보기`);
      assert.ok(same(r.call.o, aheadRef(r.call.c, Infinity)), `부름 ${i}(번 ${r.tag}): 가는 쪽 박찬 발의 내다본 값이 전의 식(한도 없음)과 다름`);
      continue;
    }
    nFar++;
    assert.equal(r.call, null, `부름 ${i}(번 ${r.tag} · fastK ${r.k}): 선 채로 건 옆 박차기의 먼 쪽 박찬 발이 옛 내다보기(burstAhead)를 불렀다`);
    assert.equal(r.cap, true, `부름 ${i}(번 ${r.tag}): 캡처 점 디딤`);
    assert.equal(r.dv, GAIT.kickDv, `부름 ${i}(번 ${r.tag}): 캡처 점으로 딛는 박찬 발의 걸음 몫은 GAIT.kickDv`);
    assert.ok(r.reach <= R.g.P.maxReach + 1e-9, `부름 ${i}: 디딜 자리가 골반에서 ${r.reach.toFixed(3)} m (다리가 닿는 거리 ${R.g.P.maxReach})`);
  }
  assert.ok(nLead >= 5 && nFar >= 5, `이 판에는 가는 쪽 박찬 발(${nLead})과 먼 쪽 박찬 발(${nFar}) 부름이 모두 있어야 한다 (없으면 이 시험은 고침을 못 본다 — 쉬는 길이 · 번 수를 바꿀 것)`);
});

// (판에서는 옆 박찬 발이 떠 있는 0.22 s 안에 스틱을 뒤집거나 놓아도 빠른 걸음이 끝나지 않는다 — 조종 속도가 천천히 바뀌므로 [잰 12/03 · 위 판을 그렇게 고쳐 돌려 0 번]. 그 길은 아래에서 target 을 바로 불러 본다)
test('박찬 발의 길 가름 (target 을 바로 부름 — 츠바이핸더 선 몸): 옛 내다보기를 부르는 것은 가는 쪽 발이거나 움직이는 몸 표시가 있을 때뿐 — 배율 · 빠른 걸음이 끝났는지와 상관없이', () => {
  const R = round('zweihander');
  const rec = watch(R);
  R.go(SETTLE, 0, 0);
  const g = R.g;
  R.go(0.3, 0, 1); // 앞으로 한 걸음 — 걸음 셈이 쓰는 방향 값을 얻는다 (rec.last)
  R.go(1.5, 0, 0); // 다시 두 발로 선다
  for (let i = 0; i < 30 && !(g.legs.F.stance && g.legs.B.stance); i++) R.go(0.1, 0, 0);
  const V = rec.last;
  assert.ok(V && g.legs.F.stance && g.legs.B.stance && R.P.state === 'stand', '두 발로 선 몸이어야');
  const out = [];
  let calls = 0, dv = null;
  const ahead = g.burstAhead, stepVel = g.stepVel;
  g.burstAhead = function (...a) { calls++; return ahead.apply(this, a); };
  g.stepVel = function (want, d) { dv = d; return stepVel.call(this, want, d); };
  const kS = GAIT.burstSideV / (GAIT.moveSpeed * GAIT.sideFactor * (g.P.sideMul || 1)); // 곧게 옆 박찬 배율 (fastBegin 과 같은 셈)
  for (const l of [g.legs.F, g.legs.B]) {
    for (const fs of [1, -1]) {
      for (const dash of [false, true]) {
        for (const k of [kS, 2.4, 1]) {
          g.burst = null; g.kickStep = false; g.burstLeg = l; g.fastSide = fs; g.fastDash = dash; g.fastK = k; g.fastFore = false;
          l.kind = 'walk';
          calls = 0; dv = null;
          const want = new THREE.Vector3(V.rgt.x * fs * 1.0, 0, V.rgt.z * fs * 1.0);
          g.target(l, want, new THREE.Vector3(V.fwd.x, 0, V.fwd.z), new THREE.Vector3(V.rgt.x, 0, V.rgt.z), GAIT.burstT);
          out.push({ leg: l.k, lead: l.side * fs > 0, dash, k, called: calls > 0, cap: l.capIdeal, dv });
        }
      }
    }
  }
  g.burstLeg = null;
  R.G.world.free();
  assert.equal(out.length, 24);
  for (const o of out) {
    const who = `발 ${o.leg} · ${o.lead ? '가는 쪽' : '먼 쪽'} · 표시 ${o.dash} · fastK ${o.k.toFixed(2)}`;
    assert.equal(o.called, o.lead || o.dash, `${who}: 옛 내다보기를 ${o.called ? '불렀다' : '안 불렀다'}`);
    if (!o.called) {
      assert.equal(o.cap, true, `${who}: 캡처 점 디딤`);
      assert.equal(o.dv, GAIT.kickDv, `${who}: 걸음 몫은 GAIT.kickDv`);
    } else assert.equal(o.cap, false, `${who}: 옛 내다보기로 딛는 발은 캡처 점 디딤이 아니다`);
  }
});

test('걷다 건 옆 박차기 (츠바이핸더 · sideDash): 박찬 발은 옛 내다보기로 딛되 내다보는 목표 빠르기가 다리 한도(legVRun)를 넘지 않는다', () => {
  const R = round('zweihander');
  const rec = watch(R);
  R.go(1.5, 0, 1); // 앞으로 걷다가
  assert.equal(rec.length, 0, '앞으로 걷는 동안에는 박찬 발 없음');
  R.go(0.8, 1, 0); // 옆을 누름
  R.G.world.free();
  assert.ok(rec.length >= 5, `옆 박찬 발이 떠야 (target 부름 ${rec.length})`);
  let over = 0;
  for (const [i, r] of rec.entries()) {
    assert.notEqual(r.side, 0, '옆 박차기');
    assert.equal(r.kick, false, '옆 박차기는 독일 박찬 걸음이 아니다 — 박찬 배율(digV ÷ moveSpeed)이 한도에 붙지 않는다');
    assert.equal(r.follow, false);
    assert.notEqual(r.call, null, `부름 ${i}: 걷다 건 옆 박차기의 박찬 발은 옛 내다보기(burstAhead)로 딛는다`);
    assert.equal(r.cap, false);
    const ref = aheadRef(r.call.c, r.lv);
    assert.ok(same(r.call.o, ref), `부름 ${i}: 내다본 값이 '목표 빠르기를 다리 한도 ${r.lv} 까지'로 센 값과 다름 (한도 없는 목표 ${ref.raw.toFixed(3)} m/s)`);
    assert.ok(ref.along <= Math.max(r.lv, ref.va) + 1e-9, `부름 ${i}: 박찬 쪽으로 내다본 빠르기 ${ref.along.toFixed(3)} 가 한도 ${r.lv} (와 지금 빠르기 ${ref.va.toFixed(3)}) 를 넘음`);
    if (ref.raw > r.lv + 0.1) over++;
    assert.equal(r.dash, true, '움직이는 몸에 건 박차기 표시(fastDash)');
  }
  assert.ok(over > 0, '이 판에는 한도 없는 목표가 다리 한도를 넘는 부름이 있어야 한다 (없으면 한도를 못 본다)');
});

test('옆 박차기 명령(sideDash)은 누가 몰든 · 몸이 느려도 움직이는 몸 표시(dash)를 단다 — 사람 / AI 가름 없음', () => {
  for (const ai of [false, true]) {
    const R = round('zweihander');
    R.go(SETTLE, 0, 0);
    R.P.humanInput = !ai;
    R.P.aiControlled = ai;
    const slow = Math.hypot(R.g.vf.x, R.g.vf.z);
    const ok = R.g.sideDash(1), B = R.g.burst;
    R.G.world.free();
    assert.ok(slow < GAIT.burstStandV, '이 판의 몸은 서 있다 (골반 빠르기가 burstStandV 아래)');
    assert.equal(ok, true, `${ai ? 'AI 가 모는 몸' : '사람 몸'}: 옆 박차기가 걸려야`);
    assert.equal(B?.dash, true, `${ai ? 'AI 가 모는 몸' : '사람 몸'}: 건 박차기에 표시가 있어야`);
    assert.equal(B.side, 1);
  }
});

/** 긴칼 판 둘(한 번만 돌림): ㉮ 선 채 앞으로 밀어 파고들기 — 처음에 fastDash 를 일부러 켜 둔다 · ㉯ 선 채 뒤로 밀어 뒤 박차기, 박찬 발이 뜬 세 스텝 뒤 스틱을 앞으로 뒤집음(빠른 걸음이 끝난 박찬 발) */
let LS = null;
function longswordRounds() {
  if (LS) return LS;
  const A = round('longsword');
  const recA = watch(A);
  A.g.fastDash = true; // 지난 박차기가 남긴 값인 것처럼
  let dashAtDig = null;
  A.go(1.2, 0, 1, 0, () => { if (dashAtDig == null && A.g.burstLeg) dashAtDig = A.g.fastDash; });
  const digs = A.g.digs;
  A.G.world.free();
  const B = round('longsword');
  const recB = watch(B);
  let flip = null;
  B.go(1.0, 0, -1, 0, (i) => { if (B.g.burstLeg) { flip = i + 3; return false; } });
  if (flip != null) { B.go(2 * DT, 0, -1); B.go(0.6, 0, 1); }
  B.G.world.free();
  return (LS = { rec: [...recA, ...recB], nDig: recA.length, digs, dashAtDig, flip });
}

test('독일 박찬 걸음 (긴칼 파고들기 · 뒤 박차기)은 전과 같은 길: 걸린 동안은 캡처 점 디딤 · 빠른 걸음이 끝난 박찬 발은 한도 없는 옛 내다보기', () => {
  const { rec, nDig, digs, flip } = longswordRounds();
  assert.ok(digs >= 1 && nDig >= 5, `파고들기 박찬 발이 떠야 (digs ${digs} · target 부름 ${nDig})`);
  assert.notEqual(flip, null, '뒤 박찬 발이 떠야');
  let kicks = 0, old = 0, over = 0;
  for (const [i, r] of rec.entries()) {
    assert.equal(r.side, 0, '독일 박찬 걸음은 옆 박차기가 아니다');
    assert.equal(r.follow, false, '독일은 유파 걸음 follow 가지로 가지 않는다');
    // 전부터의 가름 그대로: 옛 내다보기를 부르는 것은 '박찬 발이고 독일 박찬 걸음이 걸려 있지 않을 때'
    assert.equal(r.call != null, !r.kick, `부름 ${i}: 옛 내다보기를 ${r.call ? '불렀다' : '안 불렀다'} · 독일 박찬 걸음이 ${r.kick ? '걸려 있다' : '끝났다'}`);
    if (r.kick) { kicks++; assert.equal(r.cap, true, `부름 ${i}: 걸린 동안은 캡처 점 디딤`); continue; }
    old++;
    const ref = aheadRef(r.call.c, Infinity);
    assert.ok(same(r.call.o, ref), `부름 ${i}: 빠른 걸음이 끝난 독일 박찬 발의 내다본 값이 전의 식(한도 없음 · 목표 ${ref.raw.toFixed(3)} m/s)과 다름`);
    if (ref.raw > r.lv + 0.1) over++;
  }
  assert.ok(kicks >= nDig && rec.slice(0, nDig).every((r) => r.kick), '파고들기 박찬 발은 처음부터 끝까지 걸린 채');
  assert.ok(old >= 3 && over >= 1, `스틱을 뒤집은 뒤의 박찬 발 부름이 있어야 하고(${old}) 그 가운데 목표가 다리 한도를 넘는 부름이 있어야 한다(${over}) — 없으면 '한도 없음'을 못 본다`);
});

test('걷다 건 박차기 표시(fastDash)는 걸음마다 다시 정해진다 — 지난 값이 다음 박찬 발(파고들기)로 새지 않는다', () => {
  const { dashAtDig } = longswordRounds();
  assert.equal(dashAtDig, false, '파고들기 박찬 발이 뜬 때 fastDash 는 꺼져 있어야');
});

test('옛 내다보기의 한도는 움직이는 몸에 건 옆 박차기에만 걸린다 (burstAhead 를 바로 부름): 표시가 꺼지면 전의 식 · 켜지면 다리 한도(legVRun)까지 — 독일 박찬 배율은 붙지 않음 · 빠른 걸음이 끝난 뒤에도 · 뛰는 한도가 서 있으면 그 값', () => {
  const R = round('zweihander');
  const g = R.g;
  const lv = g.legVRun();
  const c = { p: { x: 0.3, z: -0.2 }, want: { x: 0.2, z: 1.2 }, fwd: { x: 1, z: 0 }, remain: GAIT.burstT, vx: 0.1, vz: 0.3, k: 1.5, fore: false };
  g.vf.x = c.vx; g.vf.z = c.vz; g.fastFore = false; g.burst = null; g.kickStep = false;
  const ask = (dash, q = c) => { g.fastDash = dash; g.fastK = q.k; const o = g.burstAhead(q.p, q.want, q.remain, q.fwd); return { x: o.x, z: o.z, px: o.px, pz: o.pz }; };
  const free = aheadRef(c, Infinity), cut = aheadRef(c, lv);
  const a0 = ask(false), a1 = ask(true);
  // 빠른 걸음이 끝난(fastK 1) 발: 가려는 속도가 한도보다 크면 그때도 한도까지
  const c1 = { ...c, want: { x: 0.3, z: 1.6 }, k: 1 };
  const free1 = aheadRef(c1, Infinity), cut1 = aheadRef(c1, lv);
  const b0 = ask(false, c1), b1 = ask(true, c1);
  // 뛰는 걸음의 한도(runV)가 서 있으면 그 값이 한도 (legVRun — update 의 자르기와 같은 값)
  g.runV = lv * 1.2;
  const lvRun = g.legVRun(), r1 = ask(true), cutRun = aheadRef(c, lvRun);
  g.runV = null;
  R.G.world.free();
  assert.ok(free.raw > lv * (GAIT.digV / GAIT.moveSpeed) + 0.1, `이 물음의 목표(${free.raw.toFixed(3)})는 다리 한도 × 박찬 배율(${(lv * GAIT.digV / GAIT.moveSpeed).toFixed(3)})보다도 커야 한다`);
  assert.ok(same(a0, free), '표시가 꺼진 박찬 발: 전의 식 그대로(한도 없음)');
  assert.ok(same(a1, cut), `표시가 켜진 박찬 발: 목표를 다리 한도 ${lv} 까지`);
  assert.ok(!same(cut, free));
  assert.ok(free1.raw > lv + 0.1 && !same(cut1, free1), '빠른 걸음이 끝난 물음도 목표가 한도를 넘어야 한다');
  assert.ok(same(b0, free1), '빠른 걸음이 끝난 발 · 표시 꺼짐: 전의 식 그대로');
  assert.ok(same(b1, cut1), '빠른 걸음이 끝난 발 · 표시 켜짐: 그때도 다리 한도까지');
  assert.equal(lvRun, lv * 1.2, '뛰는 한도가 서 있으면 legVRun 은 그 값');
  assert.ok(same(r1, cutRun) && !same(cutRun, cut), '한도는 legVRun (뛰는 한도가 서 있으면 그 값)');
});
