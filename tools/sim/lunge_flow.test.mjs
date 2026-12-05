// 옆 · 뒤로 흐르는 몸이 받은 '앞으로 내딛는 런지 부탁' (찌르기 런지 · 밀치기 걸음 · 손잡이 찍기 걸음 — gait.js update ③ 의 떼기 앞 물음)
//  뜻: 런지 발을 떼면 새 받침이 몸을 못 받는 몸은 ① 넘어지지 않아야 하고 ② 그 값으로 찌르기가 오래 머물거나 ③ 밀치기 걸음이 미뤄져 버려져서는 안 된다
//  도구는 다른 시험의 것 그대로: harness_m.mjs · thrust_drive_check.mjs 의 makeWatch (장면은 그 파일 sceneRun 의 'side' 와 같은 차림 — 탭 뒤를 더 길게 봄)
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, CONFIG, DT, THREE } from './harness_m.mjs';
import { makeWatch } from './thrust_drive_check.mjs';
import { allNodeIds, kitFromNodes } from '../../src/skill_tree_data.js';

const K = CONFIG.TIME.k;

/** 옆으로 걷던 몸(스틱 옆 0.7 · walk 초)이 탭 찌르기를 냄 — 탭 뒤 after 초를 스틱 그대로 본다 */
function sideTap({ school = 'iberian', weapon = 'zweihander', walk = 0.8, after = 2.0 } = {}) {
  const hold = CONFIG.ARENA.startHold;
  CONFIG.ARENA.startHold = 0;
  try {
    const kit = kitFromNodes(school, allNodeIds(school));
    const G0 = newRound({ weapon, weapon2: 'longsword', seed: 1, kit });
    const gap = G0.player.swordArt.measure.reach + 0.4;
    G0.world.free();
    const G = newRound({ weapon, weapon2: 'longsword', seed: 1, gap, walls: false, kit, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
    const P = G.player, E = G.enemy;
    G.ai.update = () => E.move.set(0, 0);
    P.skill.corr = CONFIG.SKILL.corr; P.skill.autoGuard = true;
    const Wt = makeWatch(P, G, THREE, K, DT);
    for (let t = 0; t < 1.0 * K; t += DT) { P.move.set(0, 0); E.handOffset.set(0, -0.5); G.step(); }
    for (let t = 0; t < walk * K; t += DT) { P.move.set(0.7, 0); E.handOffset.set(0, -0.5); G.step(); }
    const t0 = G.t;
    P.skill.thrust();
    let fellAt = null;
    for (let i = 0; i < (after * K) / DT; i++) {
      P.move.set(0.7, 0); E.handOffset.set(0, -0.5);
      G.step();
      Wt.step();
      if (fellAt == null && P.state !== 'stand') fellAt = +((G.t - t0) / K).toFixed(3);
    }
    const tap = Wt.done()[0];
    G.world.free();
    return { fellAt, freeze: tap.freeze, reqFwd: tap.reqFwd, reqs: Wt.reqs.length };
  } finally {
    CONFIG.ARENA.startHold = hold;
  }
}

/** 0.85 m 에서 상대 쪽으로 밂 — 밀치기가 난 때 · 누르기에 든 때 · 그때까지 난 밀치기 수 · 버려진 걸음 */
function shoveStep({ dur = 1.5 } = {}) {
  const G = newRound({ weapon: 'longsword', seed: 4, gap: 0.85, kit: kitFromNodes('german', allNodeIds('german')), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  try {
    G.ai.update = () => {};
    const P = G.player;
    P.canShove = true;
    for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) G.step();
    let tShove = null, tPress = null, shovesAtPress = null, dropped = 0, end0 = P.bargeEnd;
    for (let t = 0; t <= dur * K + 1e-9 && tPress == null; t += CONFIG.PHYSICS.timestep) {
      P.move.set(0, 0.9); P.stickX = 0; P.stickY = 0.9;
      G.step();
      if (tShove == null && P.barge) tShove = t / K;
      if (P.bargeEnd !== end0) { if (P.bargeEnd === 'dropped') dropped++; end0 = P.bargeEnd; }
      if (P.barge?.phase === 'press') { tPress = t / K; shovesAtPress = P.shoves; }
    }
    return { tShove, tPress, shovesAtPress, dropped, fell: P.state !== 'stand' };
  } finally {
    G.world.free();
  }
}

const side = new Map();
const sideOnce = (walk = 0.8) => { if (!side.has(walk)) side.set(walk, sideTap({ walk })); return side.get(walk); };

test('옆으로 흐르는 몸의 런지 부탁: 옆으로 걷다 낸 탭 찌르기 뒤 2 s 동안 서 있음 (런지 발이 못 받는 흐름은 받을 수 있는 발이 딛는다)', () => {
  for (const walk of [0.5, 0.6, 0.7, 0.8]) { // 한 장면에 묶지 않는다: 탭이 옆걸음의 어느 때에 들어도 서 있어야 한다
    const r = sideOnce(walk);
    assert.equal(r.reqs, 1, `옆걸음 ${walk} s: 탭 하나에 걸음 부탁 하나`);
    assert.equal(r.fellAt, null, `옆걸음 ${walk} s: 탭 뒤 ${r.fellAt} s 에 넘어짐`);
  }
});

test('그 값으로 찌르기가 머물지 않음: 옆걸음 뒤 탭은 런지 걸음이 뜨기까지 0.3 s 안 (thrust_stuck 의 선과 같은 값)', () => {
  const r = sideOnce();
  assert.ok(r.freeze < 0.3, `머묾 ${r.freeze} s`);
});

test('밀치기 걸음이 미뤄져 버려지지 않음: 밀치기가 난 뒤 0.6 s 안에 누르기 · 그때까지 밀치기 한 번 (11/14 차례 밀치기 → 누르기)', () => {
  const r = shoveStep();
  assert.ok(r.tShove != null, '밀치기가 남');
  assert.ok(r.tPress != null && r.tPress - r.tShove <= 0.6, `밀치기 ${r.tShove} s → 누르기 ${r.tPress} s`);
  assert.equal(r.shovesAtPress, 1, '누르기까지 밀치기 한 번');
  assert.equal(r.dropped, 0, '버려진 밀치기 걸음 없음');
});
