// 손목 치기 떨굼 완화 · 떨어진 칼 줍기 시험 (사장님 11/04 '코테는 칼을 더 자주 떨어트리게 해. 단 떨어진 무기를 줍는 동작을 신설하자' —
//  config UNIQUE_ASSIST.koteDrop.ease · PICKUP · src/combat.js koteOn · koteSword · strike · src/pickup.js · 기록 docs/strike/kote_pickup_2026-11-05.md)
//  node --test tools/sim/kote_pickup.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, CONFIG, DT, THREE } from './harness_m.mjs';
import { pickupReady, canPickup, swordReachDist } from '../../src/pickup.js';
import { snapshotFighter, applyFighterSnapshot } from '../../src/fight_snapshot.js';

const K = CONFIG.UNIQUE_ASSIST.koteDrop;
const PU = CONFIG.PICKUP;
const keepKote = { ...K };
const keepPU = { ...PU };
const restore = () => { Object.assign(K, keepKote); Object.assign(PU, keepPU); };

function round(weapon = 'longsword', weapon2 = weapon, seed = 3, park = true) {
  const g = newRound({ weapon, weapon2, seed, walls: true });
  if (park) g.park();
  else g.ai.update = () => {};
  return g;
}
/** 플레이어가 칼 쪽으로 걷는 손 (봇 — 칼자루까지 0.45 m 안이면 섬) · press = 막기 단추 */
function walker(g, press = () => false) {
  const P = g.player;
  g.before = () => {
    P.move.set(0, 0);
    P.pickupPress = press(g.t);
    if (!P.armed && !P.pickup && canPickup(P)) {
      const p = P.bodies.pelvis.translation(), s = P.sword.translation();
      const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz);
      if (d > 0.45) { const F = P.forward(), R = P.right(); P.move.set(((dx * R.x + dz * R.z) / d) * 0.6, ((dx * F.x + dz * F.z) / d) * 0.6); }
    }
    P.stickX = P.move.x; P.stickY = P.move.y;
  };
}
const run = (g, s) => { for (let i = 0; i < s / DT; i++) g.step(); };
// 줍기 반걸음을 재는 선 (12/10 — 아래 '줍기 거리 0.9 · 내디딤' 시험): 내디딘 발 · 무게중심이 칼 쪽으로 옮겨진 거리 (m)
const PICKUP_FOOT_MIN = 0.2, PICKUP_COM_MIN = 0.08;

test('기본값: 손목 치기 떨굼 완화 켬(ease 1 · 2 J · 0.4 s · 1.5 m/s) · AI 손목 치기도 떨굼(ai 1) · 줍기 막기 단추(AI 도) — 사장님 11/05', () => {
  assert.deepEqual([K.easeE, K.easeAfter, K.easeVn, K.p, K.swordHalf], [2, 0.4, 1.5, 0.5, 0.5]);
  assert.deepEqual([PU.reach, PU.bend, PU.lift], [0.9, 0.4, 0.2]); // reach 0.6 → 0.9 [사장님 11/16 결정] '활성화되는 거리를 늘려.'
  assert.deepEqual([PU.step, PU.stepFrom, PU.stepWait], [0.3, 0.6, 0.2], '11/16 내디딤');
  assert.ok([0.3, 0.45, 0.6, 0.9].includes(PU.reach) && [0.3, 0.45, 0.6, 0.9].includes(PU.step) && [0.3, 0.45, 0.6, 0.9].includes(PU.stepFrom), '걸음 사다리');
  assert.ok([0.2, 0.4, 0.6].includes(+(PU.bend + PU.stepWait).toFixed(2)), '시간 사다리 (내디딘 굽힘)');
  assert.ok([0.2, 0.4, 0.6].includes(PU.bend) && [0.2, 0.4, 0.6].includes(PU.lift), '시간 사다리');
  assert.ok(CONFIG.SECRET.stance.pickup.drop > 0);
});

test('완화: 판정 문턱(6 J) 밑 아래팔 닿음도 easeE 넘으면 굴림 · 손목 치기 아닌 긋기는 아님', () => {
  const g = round('monohoshizao', 'longsword', 9, false);
  try {
    const P = g.player, E = g.enemy, C = g.combat;
    g.step();
    const pr = C.pairOf(P.bladeColliders[0].handle, E.bodies.farmS.collider(0).handle);
    assert.ok(pr && pr.v.part === 'farmS');
    const point = new THREE.Vector3().copy(E.bodies.farmS.translation());
    const hit = (E0) => { C.analyze = () => ({ energy: E0, type: 'blunt', severity: 0, absorb: 0, mFree: 0.3 }); E.hitCooldowns.clear(); return C.strike(pr, point, false); };
    K.p = 1e-9; // 굴림만 셈 (떨구지 않음)
    P.artTech = 'kote';
    assert.equal(hit(3), null, '판정은 그대로 없음 (6 J 밑)');
    assert.equal(C.koteLog?.length, 1, '3 J — 굴림');
    hit(1.5);
    assert.equal(C.koteLog.length, 1, '1.5 J (easeE 밑) — 아님');
  } finally { restore(); g.world.free(); }
});

test('완화: 손목 치기 긋기가 끝난 뒤 easeAfter(0.4 실제 s) 안 닿음도 · 다음 긋기 · 탭이 시작되면 아님 · 칼 반쪽 문턱 1.5 m/s', () => {
  const g = round('monohoshizao', 'longsword', 9, false);
  try {
    const P = g.player, E = g.enemy, C = g.combat;
    K.p = 1e-9;
    const cut = { type: 'cut', severity: 0.2 };
    P.skill.uniq = { cur: null, r: null, last: { unique: 'kote', tEnd: 1.0 }, t: 1.3, stats: { strokes: 1 } };
    C.koteCheck(P, E, 'farmS', cut);
    assert.equal(C.koteLog?.length, 1, '끝난 뒤 0.3 s');
    P.skill.uniq.last = { unique: 'kote', tEnd: 1.0 }; P.skill.uniq.t = 1.5;
    C.koteCheck(P, E, 'farmS', cut);
    assert.equal(C.koteLog.length, 1, '끝난 뒤 0.5 s — 아님');
    P.skill.uniq.t = 1.3; P.skill.uniq.cur = { unique: null }; // (0.2 s 안이면 strokeTechOf 가 그대로 손목 치기라 0.3 s 로)
    C.koteCheck(P, E, 'farmS', cut);
    assert.equal(C.koteLog.length, 1, '다음 긋기가 시작됨 — 아님');
    // 칼 반쪽: 맞부딪는 빠르기 2 m/s — 완화 켬이면 굴림 · 끔이면 아님
    P.skill.uniq = { cur: { unique: 'kote' }, last: null, t: 0, stats: { strokes: 2 } };
    const clash = (vn) => {
      const point = E.bladePoint(0.2), c = P.sword.translation();
      const nrm = new THREE.Vector3(point.x - c.x, point.y - c.y, point.z - c.z).normalize();
      const S = (v) => ({ com: point.clone(), w: new THREE.Vector3(), v });
      C.koteSword({ fighter: P }, { fighter: E }, S(nrm.clone().multiplyScalar(2)), S(new THREE.Vector3()), point, nrm, vn);
    };
    clash(1.2);
    assert.equal(C.koteLog.length, 1, '1.2 m/s — 문턱 밑');
    clash(2);
    assert.equal(C.koteLog.length, 2, '2 m/s — 굴림');
  } finally { restore(); g.world.free(); }
});

test('줍기 block: 곁에 서도 단추를 안 누르면 그대로 · 누르면 주움 · 단추 글 = pickupReady', () => {
  const g = round('zweihander');
  try {
    const P = g.player;
    let press = false;
    walker(g, () => press);
    run(g, 1); P.dropSword(); run(g, 3);
    assert.equal(P.armed, false, '안 누름');
    assert.ok(swordReachDist(P) <= PU.reach && pickupReady(P), '곁 — 단추 글 줍기');
    press = true; run(g, 1.5);
    assert.equal(P.armed, true, '누름 — 주움');
    assert.equal(pickupReady(P), false);
  } finally { restore(); g.world.free(); }
});

test('못 주움: 칼 팔 기능이 문턱 밑 · 휘는 마디 무기 · 넘어지면 그만둠(칼은 땅에 · 충돌 그대로)', () => {
  let g = round();
  try {
    const P = g.player;
    walker(g, () => true);
    run(g, 1); P.dropSword(); P.limbs.armS = CONFIG.VITALS.dropSwordArm * 0.5; run(g, 3);
    assert.equal(P.armed, false); assert.equal(canPickup(P), false);
  } finally { g.world.free(); }
  g = round('druid_whip', 'longsword');
  try {
    const P = g.player;
    if (P.flexWeapon) { walker(g, () => true); run(g, 1); P.dropSword(); run(g, 3); assert.equal(P.armed, false, '채찍은 줍지 않음'); }
  } finally { g.world.free(); }
  g = round();
  try {
    const P = g.player;
    walker(g, () => true);
    run(g, 1); P.dropSword();
    for (let i = 0; i < 5 / DT && P.pickup?.phase !== 'bend'; i++) g.step();
    assert.equal(P.pickup?.phase, 'bend');
    const groups = P.swordColliders.map((c) => c.collisionGroups());
    P.knockDown(true);
    g.step();
    assert.equal(P.pickup ?? null, null); assert.equal(P.armed, false);
    assert.equal(P.pickupLog.at(-1).ok, false); assert.equal(P.pickupLog.at(-1).why, 'down');
    assert.deepEqual(P.swordColliders.map((c) => c.collisionGroups()), groups);
  } finally { restore(); g.world.free(); }
});

test('AI 줍기: 칼을 놓친 AI 가 걸어가 주움', () => {
  const g = newRound({ weapon: 'longsword', seed: 4, walls: true });
  try {
    run(g, 3); g.enemy.dropSword(); run(g, 6);
    assert.equal(g.enemy.armed, true);
    assert.equal(g.enemy.pickupLog?.at(-1)?.ok, true);
  } finally { restore(); g.world.free(); }
});

/** 멈춘 칼을 몸 기준 (d m · 방향 a° — 0 = 앞 · + = 오른쪽) 자리로 옮겨 둠 (칼 자세 · 높이 그대로) */
function placeSword(g, d, a) {
  const P = g.player, p = P.bodies.pelvis.translation(), s = P.sword.translation(), F = P.forward(), R = P.right(), th = (a * Math.PI) / 180;
  P.sword.setTranslation({ x: p.x + (F.x * Math.cos(th) + R.x * Math.sin(th)) * d, y: s.y, z: p.z + (F.z * Math.cos(th) + R.z * Math.sin(th)) * d }, true);
  P.sword.setLinvel({ x: 0, y: 0, z: 0 }, true); P.sword.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

test('줍기 거리 0.9 · 내디딤 (사장님 11/16 \'활성화되는 거리를 늘려\'): 칼자루 0.85 m 에서 누르면 시작 · 칼 쪽으로 반걸음 0.3 · 손이 칼자루 위로 · 칼 순간이동 없음 · 0.6 판이면 시작 안 함', () => {
  for (const [reach, step] of [[0.6, 0], [PU.reach, PU.step]]) {
    const g = round();
    try {
      const P = g.player;
      Object.assign(PU, { reach, step });
      let press = false;
      g.before = () => { P.move.set(0, 0); P.stickX = P.stickY = 0; P.pickupPress = press; };
      run(g, 1); P.dropSword(); run(g, 2.5);
      placeSword(g, 0.85, 20); run(g, 0.3);
      assert.ok(Math.abs(swordReachDist(P) - 0.85) < 0.05, `칼자루 거리 ${swordReachDist(P).toFixed(2)}`);
      const p0 = { ...P.bodies.pelvis.translation() }, s0 = { ...P.sword.translation() };
      const feet0 = { F: { ...P.bodies.footF.translation() }, B: { ...P.bodies.footB.translation() } }, com0 = { ...P.com };
      press = true;
      let maxStep = 0, prev = null, fell = false;
      for (let i = 0; i < 2 / DT && !(P.armed && !P.pickup); i++) {
        g.step();
        fell ||= P.state !== 'stand';
        const s = P.sword.translation();
        if (prev && P.pickup) maxStep = Math.max(maxStep, Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z));
        prev = { ...s };
      }
      if (reach === 0.6) { assert.equal(P.armed, false, '0.6 판: 0.85 m 칼은 못 주움 (걸어가야)'); assert.equal(P.pickupLog, undefined); continue; }
      assert.equal(P.armed, true, '0.9 판: 주움');
      assert.equal(fell, false, '넘어지지 않음');
      const L = P.pickupLog[0];
      assert.equal(L.ok, true); assert.equal(L.step, PU.step, '반걸음 내디딤');
      assert.ok(L.hand <= PU.grab + 0.1, `쥘 때 손 ↔ 칼자루 ${L.hand} (웅크린 손은 땅 위 0.3 m 안팎 — 칼자루 바로 위)`);
      const motion = (L.t1 - L.t0) / CONFIG.TIME.k;
      assert.ok(motion < PU.bend + PU.stepWait + PU.lift + 0.05, `동작 ${motion.toFixed(2)} 실제 s`);
      // 반걸음이 실제로 나갔는가 (12/10 다시 못박음 — 전에는 '골반이 칼 쪽으로 0.15 m 넘게'): 새 다리에서는 내디딘 발이 칼 쪽으로 나가 몸이 그 발에 실리고,
      //  깊이 웅크린 골반은 무게중심보다 0.18 m 쯤 뒤에 앉는다(골반 −0.01 ~ −0.09 m). 옛 몸의 골반 +0.42 m 는 밖 몰기로 무게중심이 디딘 앞발을 지나 +0.53 m 까지 넘친 값이었다.
      //  → 재는 것을 반걸음 자체에 댄다: 내디딘 발이 칼 쪽으로 PICKUP_FOOT_MIN 넘게(잰 값 0.27 · 부탁 0.3) + 무게중심이 칼 쪽으로 PICKUP_COM_MIN 넘게(잰 값 0.11 ~ 0.13)
      const dirS = { x: (s0.x - p0.x) / Math.hypot(s0.x - p0.x, s0.z - p0.z), z: (s0.z - p0.z) / Math.hypot(s0.x - p0.x, s0.z - p0.z) };
      const along = (a, b) => (a.x - b.x) * dirS.x + (a.z - b.z) * dirS.z;
      const footStep = Math.max(along(P.bodies.footF.translation(), feet0.F), along(P.bodies.footB.translation(), feet0.B));
      assert.ok(footStep > PICKUP_FOOT_MIN, `내디딘 발이 칼 쪽으로 ${footStep.toFixed(2)} m`);
      const comToward = along(P.com, com0);
      assert.ok(comToward > PICKUP_COM_MIN, `무게중심이 칼 쪽으로 ${comToward.toFixed(2)} m`);
      assert.ok(maxStep < 0.12, `한 스텝 칼 옮김 ${maxStep.toFixed(3)} m`);
    } finally { restore(); g.world.free(); }
  }
});

test('몸 사본(이어하기): 칼을 놓친 채면 disarmed · 새 판도 놓친 채 시작', () => {
  const body = (over = {}) => ({ weapon: { id: 'longsword', fragile: true }, blood: 1, bleed: 0, consciousness: 1, pain: 0, limbs: { armS: 1, armO: 1, legF: 1, legB: 1 }, wounds: [], weaponBroken: false, stamina: { value: 100, max: 130 }, secretUsed: 0, armed: true, human: true, dropSword() { this.armed = false; }, ...over });
  const s = JSON.parse(JSON.stringify(snapshotFighter(body({ armed: false }))));
  assert.equal(s.disarmed, true);
  assert.equal(snapshotFighter(body()).disarmed, undefined, '쥔 몸은 칸 없음 (옛 꼴 그대로)');
  try {
    const b = body(); applyFighterSnapshot(b, s); assert.equal(b.armed, false, '줍기 — 놓친 채');
    const d = body({ aiControlled: true }); applyFighterSnapshot(d, s); assert.equal(d.armed, false);
  } finally { restore(); }
  // 실제 몸: 놓친 채 시작한 판에서 주움
  const g = round();
  try {
    applyFighterSnapshot(g.player, s);
    assert.equal(g.player.armed, false);
    walker(g, () => true); run(g, 5);
    assert.equal(g.player.armed, true);
    assert.equal(snapshotFighter(g.player).disarmed, undefined, '주운 뒤 사본은 쥔 몸');
  } finally { restore(); g.world.free(); }
});
