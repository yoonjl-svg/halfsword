// 서 있다 다시 미는 파고들기(독일 박찬 걸음)에서 몸이 넘어지지 않음 (12/16 · 물리 2.0 덩이 2 + 3 — 감사 마흔넷째 3 ㉢ · 시험 파일만)
//  멈춤 제동(config AID.brakeMax)과 박참 밀기(AID.kickMax)는 한 벌이다: 제동을 켜고 박참 밀기를 끄면 긴칼 파고들기 탐침의 넘어짐이 0 → 38 / 256
//  (docs/strike/physics2_proto/r95/dig_values.txt — 제동으로 일찍 선 몸에서 나가는 박찬 걸음에 골반이 못 따라감).
//  씨앗 하나에 못박지 않고 여러 판의 셈으로 본다: 앞으로 걷다가 놓고, 몸이 서면 다시 밀기를 판마다 세 번 · 48 판(서 있는 길이 · 처음 놓는 때를 판마다 달리 — 동작 탐침 r69/walk_act.mjs --act=dig 의 판 0 ~ 47 과 같은 대본).
//  잰 값(12/16 · r95/guard_values.txt): 도움을 다 끈 판 0 / 48 · 묶음(제동 0.2 + 첫걸음 0.2 + 박참 밀기 0.2) 0 / 48 · 제동만 6 / 48 · 박참 밀기만 끔 6 / 48.
//  입력은 게임의 길(붙은 거리 문 · 유파 손 읽기)로 넣는다 — 스틱 값만 바로 넣은 첫 초안은 박참 밀기를 끈 칸에서도 0 / 72 로 넘어짐을 못 잡았다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, CONFIG, DT } from './harness_m.mjs';
import { closeInputGate, closeInputApply } from '../../src/close_hold.js';

class Still { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } } // 가만히 선 과녁

const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** 사람 입력 한 프레임 — 게임의 입력 길(main.js)을 줄인 것: 손은 가만히 · 발(스틱 앞뒤)만 */
function inputFrame(P, my) {
  const sk = P.skill, exhausted = P.stamina.exhausted, autoPick = !!P.autoPick, d = { x: 0, y: 0 };
  const gate = closeInputGate(P, null);
  const secBusy = exhausted || !!sk.secretPhase || gate.lock;
  if (P.alive && (gate.lock || !secBusy)) closeInputApply(P, gate, d, 0, false, DT, false);
  sk.uniq?.feed(0, 0, DT, false, false);
  P.handHeld = false; P.inputActive = false; P.handGrip = false;
  const feet = P.alive && !exhausted && !autoPick && sk.secretPhase !== 'stiff', emv = P.emoMods?.move ?? 1;
  P.move.set(0, feet ? my * emv : 0); P.stickX = 0; P.stickY = feet ? my : 0; P.runReach = 0;
}

/** 한 판: 앞으로 걷다가 놓고(몸이 설 때까지 · 길어야 1.5 s) 다시 밀기를 presses 번. 돌려줌: { fell 넘어졌나 · digs 난 파고들기 수 } */
export function digAgain(k, { presses = 3, period = 3.2, weapon = 'longsword' } = {}) {
  const G = newRound({ walls: false, weapon, seed: 100 + k, AIClass: Still, gap: 3 });
  try {
    const P = G.player, g = P.gait;
    for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); } // 과녁은 멀리 — 걸음만 본다
    P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = CONFIG.SKILL.corr; // 사람이 모는 몸에 게임이 두는 것 (main.js newRound)
    for (let i = 0; i < Math.round((2.0 + 0.11 * k) / DT); i++) { inputFrame(P, 0); G.step(); }
    P.stamina.value = 100;
    const d0 = g.digs, first = 1.2 + 0.6 * rng(1000 + k * 7919)(), n = Math.round((first + presses * period) / DT);
    let fell = false, low = 0, tilt = 0, ph = 'walk', t0 = 0, asked = 0;
    for (let i = 0; i < n && !fell; i++) {
      const t = i * DT;
      if (ph === 'walk' && asked < presses && t >= first + asked * period) { ph = 'stop'; t0 = t; asked++; }
      const my = ph === 'walk' ? 1 : 0;
      if (ph === 'stop' && ((Math.hypot(g.vf.x, g.vf.z) < 0.25 && !g.walking) || t - t0 > 1.5)) ph = 'walk'; // (다시 미는 것은 다음 스텝부터)
      inputFrame(P, my);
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

test('긴칼로 걷다가 놓고 몸이 선 뒤 다시 밀기(파고들기) 48 판 × 세 번: 넘어진 판이 한 판을 넘지 않음 — 멈춤 제동과 박참 밀기는 한 벌(제동만 켜면 깨짐)', () => {
  const N = 48;
  let falls = 0, digs = 0;
  const who = [];
  for (let k = 0; k < N; k++) { const r = digAgain(k); digs += r.digs; if (r.fell) { falls++; who.push(k); } }
  assert.ok(digs >= 2 * N, `파고들기가 판마다 두 번은 나야 이 시험이 뜻을 가진다 (난 수 ${digs} · ${N} 판)`);
  assert.ok(falls <= 1, `넘어진 판 ${falls} / ${N} (판 번호 ${who.join(' ')}) — 제동으로 일찍 선 몸에서 나가는 박찬 걸음에 골반이 못 따라가는지 볼 것`);
});
