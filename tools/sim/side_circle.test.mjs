// 상대 가까이(유파 걸음 follow 가 켜지는 자리)를 옆으로 돌아도 넘어지지 않는다 (12/30 — gait.js sideGo)
//  follow(앞발 먼저 · 뒷발 따라붙임)가 '옆으로 갈 땐 가는 쪽 발 먼저'를 가려, 우치가타나로 가만히 선 상대 곁을 왼쪽으로 돌면 뒷발만 되풀이해 옮기다 쓰러졌다.
//  칼질 없이 옆 스틱만 5 s. 세운 거리 넷 × 좌우. 고치기 앞(본판 e68509ea)의 값: 우치가타나 왼쪽 네 판이 모두 2.1 ~ 2.5 s 에 넘어짐(오른쪽 네 판과 레이피어 · 청강검은 0 — 그 둘은 고친 뒤에도 서는지 지킴).
//  이 시험이 못 보는 것: 고침의 두 몫(발 고르기 · 디딜 자리) 가운데 하나만 되돌리면 통과한다 — 둘 다 되돌려야 깨진다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRound, CONFIG, DT } from './harness_m.mjs';
import { allNodeIds, kitFromNodes } from '../../src/skill_tree_data.js';

const K = CONFIG.TIME.k;
function circle(weapon, school, x, gap) {
  const hold = CONFIG.ARENA.startHold;
  CONFIG.ARENA.startHold = 0;
  const G = newRound({ weapon, weapon2: 'longsword', seed: 1, gap, walls: false, kit: kitFromNodes(school, allNodeIds(school)), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  try {
    const P = G.player;
    G.ai.update = () => G.enemy.move.set(0, 0);
    const run = (s, mx) => { for (let t = 0; t < s * K; t += DT) { P.move.set(mx, 0); P.stickX = mx; P.stickY = 0; G.step(); if (P.state !== 'stand') return +(t / K).toFixed(2); } return null; };
    const a = P.bodies.pelvis.translation(), p0 = { x: a.x, z: a.z };
    const fell = run(1, 0) ?? run(5, x);
    const b = P.bodies.pelvis.translation();
    return { fell, moved: Math.hypot(b.x - p0.x, b.z - p0.z) };
  } finally {
    G.world.free();
    CONFIG.ARENA.startHold = hold;
  }
}

for (const [weapon, school, gaps] of [['uchigatana', 'japanese', [1.6, 2.0, 2.4, 2.8]], ['rapier', 'italian', [2.0]], ['qinggang', 'chinese', [2.0]]]) {
  test(`가까운 상대 곁을 옆으로 5 s 돌아도 서 있음 — ${weapon} · 세운 거리 ${gaps.length} × 좌우`, () => {
    for (const gap of gaps) for (const x of [1, -1]) {
      const r = circle(weapon, school, x, gap);
      assert.equal(r.fell, null, `${gap} m · 옆 ${x}: ${r.fell} s 에 넘어짐`);
      assert.ok(r.moved > 0.8, `${gap} m · 옆 ${x}: ${r.moved.toFixed(2)} m 밖에 못 감(걷지 않은 판은 못 본 판)`);
    }
  });
}
