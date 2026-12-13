// 안다레 리솔루토 11/11 (기록 docs/strike/riso_reach_2026-11-11.md · 확인표 3510 ~ 3519):
//  A [사장님 11/11 결정] '리솔루토는 지금 상태에서 오히려 더 빠르게 하고 역방향의 위력 배율을 주자. 손맛을 살리기 위해. … 리솔루토를 70%로 상향하고 파괴력을 0.5로 해.'
//   — 빠르기 몫 SECRET.risolutoShare 0.7 · 리솔루토만 비기 판정 배율 SECRET.risolutoHitMul 0.5 (다른 비기는 SECRET.hitMul 1.3 그대로 · 런지 · 탭 찌르기 둘 다 · AI 는 리솔루토를 안 씀)
//  B 거리 판단 리솔루토 스위치(기본 끔)는 11/17 스위치 정리 때 코드가 빠졌고 남은 칸 risolutoReachKeep 도 11/21 지움 — 아래 런지 거리 시험은 지금 런지 그대로 본다
//  node --test tools/sim/riso_reach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, DT, CONFIG } from './harness_m.mjs';
import { PlayerSecretWatch } from '../../src/secret.js';
import { PlayerParryGuard } from '../../src/parry_button.js';
import { playerSecretDef, TRADITIONS } from '../../src/schools.js';
import { risoHitMul, gyeoksalHitMul } from '../../src/skill.js';
import { mordHitMul } from '../../src/mordschlag.js';
import { lungeAt } from './riso_reach.mjs';

const { SECRET } = CONFIG;
const withCfg = (vals, fn) => { const old = {}; for (const k of Object.keys(vals)) (old[k] = SECRET[k]), (SECRET[k] = vals[k]); try { return fn(); } finally { Object.assign(SECRET, old); } };

/** 창을 열고 곧장 내는 몸 (멈춘 상대 · 판 시작 발 묶임 뒤) — 돌려줌: 낸 요청 · 찌르는 동안 판정 배율 */
function fireOnce({ gap = 2.2, w = 'rapier', foeW = 'longsword', seed = 9 } = {}) {
  const g = newRound({ weapon: w, weapon2: foeW, gap, seed });
  const p = g.player, e = g.enemy;
  g.ai.update = () => {}; p.foe = e; e.foe = p;
  try {
    for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.3) / DT); i++) g.step();
    p.stamina.controller = new PlayerParryGuard(p, e);
    const ps = new PlayerSecretWatch(p, e);
    ps.openWindow({ ev: 'risoluto', path: 'touch', held: 0 });
    const o = ps.fire();
    const ok = p.skill.secret(o);
    const req = p.iaiReq ? { ...p.iaiReq, moves: p.iaiReq.moves.map((m) => ({ ...m, step: { ...m.step } })) } : null;
    const hits = new Set();
    for (let i = 0; i < Math.round(1.2 / DT) && p.skill.sec; i++) {
      g.step();
      if (p.skill.sec?.stage === 'riso' && p.skill.tap) hits.add(p.secretHit);
    }
    return { ok, req, tapHits: [...hits], tap: o && !SECRET.risolutoLunge };
  } finally { g.world.free(); }
}

test("A [사장님 11/11 결정] '리솔루토를 70%로 상향하고 파괴력을 0.5로 해.': 빠르기 몫 0.7 · 리솔루토만 판정 배율 0.5 · 다른 비기 1.3 그대로 · ?risoHitMul=1.3 · null = 다른 비기와 같음", () => {
  assert.equal(SECRET.risolutoShare, 0.7);
  assert.equal(SECRET.risolutoHitMul, 0.5);
  assert.equal(SECRET.hitMul, 1.3, '다른 비기 판정 배율 그대로');
  assert.equal(risoHitMul(), 0.5);
  assert.equal(mordHitMul(), 1, '죽음의 일격 1 (11/11 사장님 \'죽음의 일격도 1.0으로 해.\' — 이 줄은 riso-reach 가지 때 1.3 이었음 · 고노센만 1.3)');
  withCfg({ risolutoHitMul: 1.3 }, () => assert.equal(risoHitMul(), 1.3)); // ?risoHitMul=1.3 = 전 판
  withCfg({ risolutoHitMul: null }, () => assert.equal(risoHitMul(), SECRET.hitMul));
  // 런지 요청 = 빠르기 0.7 · 판정 0.5
  const o = fireOnce();
  assert.equal(o.ok, true);
  assert.equal(o.req.share, 0.7);
  assert.equal(o.req.hitMul, 0.5);
});



test('A: 같은 자리 같은 런지 — 판정 배율 0.5 의 심각도 < 1.3 의 심각도 (판정 에너지 × 배율 · 몸 · 칼 움직임은 같음)', () => {
  const a = withCfg({ risolutoHitMul: 0.5 }, () => lungeAt({ gap: 2.0, seed: 9 }));
  const b = withCfg({ risolutoHitMul: 1.3 }, () => lungeAt({ gap: 2.0, seed: 9 }));
  assert.ok(a.hit && b.hit, '둘 다 맞음');
  assert.equal(a.slide, b.slide);
  assert.equal(a.tipMax, b.tipMax, '칼끝 빠르기 같음');
  assert.ok(a.sev < b.sev, `심각도 0.5: ${a.sev} · 1.3: ${b.sev}`);
  assert.ok(a.bodyE < b.bodyE, `판정 에너지 0.5: ${a.bodyE} · 1.3: ${b.bodyE}`);
});


// 11/11 사장님 "런지 거리는 0.45로 해" 뒤에도 아래는 이 기록을 쓴 때의 장면(리솔루토 미끄러짐 0.6 = 고노센 iaiStep)으로 본다 — 옛 장면 재현 (0.45 판은 gk_ghost.test.mjs)
const SLIDE06 = (fn) => withCfg({ risolutoSlide: 0.6 }, fn);

// 12/13 다시 못박음(새 몸 기준 — 기록 docs/strike/physics2_notes/r55_goals.md §15-53 ③ · §15-54 ④): 칼끝은 두 몸에서 같게 모자란다(3.2 m: −0.86 → −0.88 m).
//  새 몸은 3.2 m 에서 런지가 빗나간 뒤 몸이 더 나아가(두 몸 모두 1.7 m 쯤) 0.84 s 에 거두는 칼이 스쳐 베기 상처(51 J · 심각도 0.06)가 난다 — 옛 줄 '맞음 없음'은 그 스침까지 셌다.
//  지키는 것은 '먼 데서 낸 찌르기는 닿지 않는다': 먼 거리마다 칼끝 모자람(−0.1 아래) + 찌르기 상처(stab) 없음. 거리를 둘에서 넷으로.
//  고장 내 본 값: 미끄러짐 한도(risolutoSlide)를 1.6 으로 늘려 모자란 거리를 몸이 메우게 하면 2.8 m 에서 찌르기 상처가 나 깨짐.
const LUNGE_NEAR = [1.9, 2.2];
const LUNGE_FAR = [2.8, 3.0, 3.2, 3.5];
const stabs = (r) => r.wounds.filter((w) => w.type === 'stab');
test('런지: 가까우면 맞음 · 먼 데서 내면 칼끝이 모자라 빗나감 (자동 겨눔은 줄만 — 모자란 거리를 메우지 않음)', () => SLIDE06(() => {
  for (const gap of LUNGE_NEAR) {
    const r = lungeAt({ gap });
    assert.ok(r.hit && r.sev > 0, `${gap} m 맞음 ${JSON.stringify(r)}`);
    assert.equal(r.wounds[0]?.type, 'stab', `${gap} m 첫 상처가 찌르기 ${JSON.stringify(r.wounds)}`);
    assert.ok(r.over > 0, `${gap} m 칼끝이 겨눈 곳을 지남 ${r.over}`);
  }
  for (const gap of LUNGE_FAR) {
    const r = lungeAt({ gap });
    assert.equal(stabs(r).length, 0, `${gap} m 빗나감 — 찌르기 상처 없음 ${JSON.stringify(r.wounds)}`);
    assert.ok(r.over < -0.1, `${gap} m 칼끝 모자람 ${r.over}`);
  }
}));
