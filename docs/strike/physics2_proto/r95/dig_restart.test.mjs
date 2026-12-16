// 서 있다 다시 미는 파고들기(독일 박찬 걸음)에서 몸이 넘어지지 않음 (12/16 · 물리 2.0 덩이 2 + 3 — 감사 마흔넷째 3 ㉢ · 시험 파일만)
//  멈춤 제동(config AID.brakeMax)과 박참 밀기(AID.kickMax)는 한 벌이다: 제동을 켜고 박참 밀기를 끄면 긴칼 파고들기 탐침의 넘어짐이 0 → 38 / 256
//  (docs/strike/physics2_proto/r95/dig_values.txt — 제동으로 일찍 선 몸에서 나가는 박찬 걸음에 골반이 못 따라감).
//  씨앗 하나에 못박지 않고 여러 판의 셈으로 본다: 앞으로 걷다가 놓고, 몸이 서면 다시 밀기를 판마다 세 번 · 24 판(서 있는 길이 · 처음 놓는 때를 판마다 달리).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, DT } from './harness_m.mjs';

class Still { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } } // 가만히 선 과녁

function stick(P, my) {
  const feet = P.alive && !P.stamina.exhausted && !P.autoPick && P.skill.secretPhase !== 'stiff', emv = P.emoMods?.move ?? 1;
  P.move.set(0, feet ? my * emv : 0); P.stickX = 0; P.stickY = feet ? my : 0; P.runReach = 0;
  P.handHeld = false; P.inputActive = false; P.handGrip = false;
}

/** 한 판: 앞으로 걷다가 놓고(몸이 설 때까지 · 길어야 1.5 s) 다시 밀기를 presses 번. 돌려줌: { fell 넘어졌나 · digs 난 파고들기 수 } */
export function digAgain(k, { presses = 3, period = 3.2, weapon = 'longsword' } = {}) {
  const G = newRound({ walls: false, weapon, seed: 100 + k, AIClass: Still, gap: 3 });
  try {
    const P = G.player, g = P.gait;
    for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); } // 과녁은 멀리 — 걸음만 본다
    P.humanInput = true; P.canShove = true;
    for (let i = 0; i < Math.round((2.0 + 0.11 * (k % 16)) / DT); i++) { stick(P, 0); G.step(); }
    const d0 = g.digs, first = 1.2 + 0.6 * ((k * 0.618) % 1), n = Math.round((first + presses * period) / DT);
    let fell = false, low = 0, tilt = 0, ph = 'walk', t0 = 0, asked = 0;
    for (let i = 0; i < n && !fell; i++) {
      const t = i * DT;
      if (ph === 'walk' && asked < presses && t >= first + asked * period) { ph = 'stop'; t0 = t; asked++; }
      if (ph === 'stop' && ((Math.hypot(g.vf.x, g.vf.z) < 0.25 && !g.walking) || t - t0 > 1.5)) ph = 'walk';
      stick(P, ph === 'walk' ? 1 : 0);
      G.step();
      low = P.bodies.pelvis.translation().y < 0.5 ? low + DT : 0;
      tilt = P.tiltDeg() > 60 ? tilt + DT : 0;
      if (P.state !== 'stand' || low > 0.25 || tilt > 0.25) fell = true;
    }
    return { fell, digs: g.digs - d0 };
  } finally {
    G.world.free();
  }
}

test('긴칼로 걷다가 놓고 몸이 선 뒤 다시 밀기(파고들기) 24 판 × 세 번: 넘어진 판이 한 판을 넘지 않음 — 멈춤 제동과 박참 밀기는 한 벌(제동만 켜면 깨짐)', () => {
  const N = 24;
  let falls = 0, digs = 0;
  const who = [];
  for (let k = 0; k < N; k++) { const r = digAgain(k); digs += r.digs; if (r.fell) { falls++; who.push(k); } }
  assert.ok(digs >= 2 * N, `파고들기가 판마다 두 번은 나야 이 시험이 뜻을 가진다 (난 수 ${digs} · ${N} 판)`);
  assert.ok(falls <= 1, `넘어진 판 ${falls} / ${N} (판 번호 ${who.join(' ')}) — 제동으로 일찍 선 몸에서 나가는 박찬 걸음에 골반이 못 따라가는지 볼 것`);
});
