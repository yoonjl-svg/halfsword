// 밀쳐내기 짝 힘 (12/15 N-055 · 감사 서른둘째 2): Fighter.shove() 가 물리 스텝 바로 앞에 두 가슴에 같은 크기 · 반대 방향의 힘을 남기는지 — 두 스텝 차례 모두.
//  흠(저장소 첫 판부터 · 시험 없이 살아 있었음): 먼저 스텝하는 몸이 '상대 가슴'에 건 힘이 상대의 스텝 머리(resetForces)에서 지워져, 민 몸의 반작용만 남았다
//   — 사람(먼저 스텝)이 밀면 자기만 밀려나고 상대는 안 밀림.
//  고침(fighter.js shove 머리말)의 전제 = 한 몸은 한 틱(world.step 한 번)에 한 번만 스텝한다. ③ ④ 가 그 전제를 지킨다:
//   ③ 재는 틀 · 여럿 싸움 고리를 돌려 몸마다 스텝 수 = 물리 스텝 수 인지 셈 ④ 브라우저 고리(src/main.js)는 Node 에서 못 돌리므로 글로 봄(부르는 곳 · 차례).
//  ④ 가 깨지면: 새 .step( 부름이 Fighter 의 것인지 보고, 아니면 아래 KNOWN 에 더하고, 맞으면 '한 틱에 한 번'이 지켜지는지와 shove 의 짝 힘을 다시 볼 것.
//  node --test tools/sim/shove_pair.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newRound, DT } from './harness_m.mjs';
import { newMatch } from './jelly_harness.mjs';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src');
class Idle { constructor() {} update() {} }

/** 가슴 사이 0.66 m 에 마주 세우고(닿음 몫 0 — 뒤로 당김 몫만) 한 틱: who 가 뒤로 당김 · 스텝 차례 order. world.step 바로 앞 두 가슴의 밖 힘을 P → E 줄에 비춘 값(N). */
function pairForce(order, who) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66, AIClass: Idle });
  const { player: P, enemy: E } = g;
  try {
    let out = null;
    for (let i = 0; i < 2; i++) { // 둘째 틱까지 — 첫 틱만 맞고 다음 틱에 어긋나는 꼴(틱 세기)을 잡음
      P.foe = E; E.foe = P;
      P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
      P.move.set(0, who.includes('P') ? -1 : 0); E.move.set(0, who.includes('E') ? -1 : 0);
      if (order === 'PE') { P.step(DT); E.step(DT); } else { E.step(DT); P.step(DT); }
      P.cacheState(); E.cacheState();
      const a = P.bodies.chest.translation(), b = E.bodies.chest.translation();
      const n = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / n, uz = (b.z - a.z) / n;
      const fp = P.bodies.chest.userForce(), fe = E.bodies.chest.userForce();
      out = { d: P.foeDistance(), P: fp.x * ux + fp.z * uz, E: fe.x * ux + fe.z * uz, side: Math.abs(-fp.x * uz + fp.z * ux) + Math.abs(-fe.x * uz + fe.z * ux), up: Math.abs(fp.y) + Math.abs(fe.y) };
      g.world.step(g.eventQueue, g.combat.physicsHooks); g.combat.afterStep(g.world, g.eventQueue);
      assert.ok(out.d < 0.75 && out.d > 0.55, `재는 자리: 가슴 사이 ${out.d.toFixed(3)} m 가 0.55 ~ 0.75 안이어야 함(틱 ${i})`);
      const tag = `차례 ${order} · 뒤로 당김 ${who} · 틱 ${i}`;
      assert.ok(out.P < -50, `${tag}: 민 쪽 반작용이 P 가슴에 있어야 함 — ${out.P.toFixed(1)} N`);
      assert.ok(out.E > 50, `${tag}: E 가슴이 밀려야 함 — ${out.E.toFixed(1)} N (P 가슴 ${out.P.toFixed(1)} N)`);
      assert.ok(Math.abs(out.P + out.E) < 0.5, `${tag}: 두 가슴의 힘 합이 0 이어야 함 — P ${out.P.toFixed(1)} · E ${out.E.toFixed(1)} N`);
      assert.ok(out.side < 0.5 && out.up < 0.5, `${tag}: 가슴에는 P → E 줄의 힘만 있어야 함 — 옆 ${out.side.toFixed(2)} · 위 ${out.up.toFixed(2)} N`);
    }
    return out;
  } finally { g.world.free(); }
}

test('① 차례 P → E(게임의 차례 — 사람이 먼저): 누가 밀든 두 가슴에 같은 크기 · 반대 방향', () => {
  for (const who of ['P', 'E', 'PE']) pairForce('PE', who);
});

test('② 차례 E → P: 같은 값 — 스텝 차례와 무관', () => {
  for (const who of ['P', 'E', 'PE']) {
    const a = pairForce('PE', who), b = pairForce('EP', who);
    assert.ok(Math.abs(a.P - b.P) < 0.5 && Math.abs(a.E - b.E) < 0.5, `뒤로 당김 ${who}: 차례에 따라 힘이 달라짐 — P→E ${a.P.toFixed(1)} / ${a.E.toFixed(1)} · E→P ${b.P.toFixed(1)} / ${b.E.toFixed(1)} N`);
  }
});

/** 몸마다 step 부름 수와 world.step 부름 수를 셈(그 판의 몸 · 세계에만 덧씌움). */
function countSteps(g, fighters, ticks) {
  const n = new Map(fighters.map((f) => [f, 0]));
  let w = 0;
  let worst = 0; // 한 틱 안에서 한 몸이 스텝한 가장 큰 수
  const inTick = new Map(fighters.map((f) => [f, 0]));
  for (const f of fighters) { const s = f.step; f.step = function (...a) { n.set(f, n.get(f) + 1); inTick.set(f, inTick.get(f) + 1); return s.apply(this, a); }; }
  const ws = g.world.step;
  g.world.step = function (...a) { w++; for (const f of fighters) { worst = Math.max(worst, inTick.get(f)); inTick.set(f, 0); } return ws.apply(this, a); };
  for (let i = 0; i < ticks; i++) g.step();
  return { w, n: fighters.map((f) => n.get(f)), worst };
}

test('③ 고리는 몸을 틱마다 한 번만 스텝한다 — 재는 틀(1:1) · 여럿 싸움(match.js stepMatch)', () => {
  const g = newRound({ weapon: 'longsword', seed: 3, gap: 1.2 });
  try {
    const r = countSteps(g, [g.player, g.enemy], 60);
    assert.equal(r.w, 60, `재는 틀: 물리 스텝 ${r.w}`);
    assert.deepEqual(r.n, [60, 60], `재는 틀: 몸마다 스텝 수 ${r.n} (물리 스텝 ${r.w})`);
    assert.equal(r.worst, 1, `재는 틀: 한 틱에 한 몸이 ${r.worst} 번 스텝함`);
  } finally { g.world.free(); }
  const m = newMatch({ count: 4, ai: 'all', seed: 3 });
  try {
    const r = countSteps(m, m.fighters, 60);
    assert.equal(r.w, 60, `여럿 싸움: 물리 스텝 ${r.w}`);
    assert.ok(r.n.every((k) => k <= 60), `여럿 싸움: 몸마다 스텝 수 ${r.n} 가 물리 스텝 ${r.w} 를 넘음`);
    assert.equal(r.worst, 1, `여럿 싸움: 한 틱에 한 몸이 ${r.worst} 번 스텝함`);
  } finally { m.world.free(); }
});

/** 주석을 뺀 소스 줄(줄 머리 // · * 과 줄 끝 // 꼬리 — 어림). */
const code = (file) => fs.readFileSync(path.join(SRC, file), 'utf8').split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l.replace(/\s\/\/.*$/, ''))).join('\n');
const count = (s, re) => (s.match(re) || []).length;

test('④ 브라우저 고리(src/main.js) · src 의 .step( 부름 — 글로 봄: 몸 스텝은 틱마다 한 번 · 물리 스텝 앞', () => {
  const main = code('main.js');
  assert.equal(count(main, /\bplayer\.step\(/g), 1, 'main.js: player.step( 부름이 하나여야 함');
  assert.equal(count(main, /\benemy\.step\(/g), 1, 'main.js: enemy.step( 부름이 하나여야 함');
  assert.equal(count(main, /\bworld\.step\(/g), 1, 'main.js: world.step( 부름이 하나여야 함');
  const ip = main.search(/\bplayer\.step\(/), ie = main.search(/\benemy\.step\(/), iw = main.search(/\bworld\.step\(/);
  assert.ok(ip < ie && ie < iw && iw - ip < 1500, 'main.js: player.step → enemy.step → world.step 이 한 고리 안에 이 차례로 있어야 함');
  const match = code('match.js');
  assert.equal(count(match, /\bf\.step\(dt\)/g), 1, 'match.js: f.step(dt) 부름이 하나여야 함');
  assert.equal(count(match, /\bM\.world\.step\(/g), 1, 'match.js: M.world.step( 부름이 하나여야 함');
  assert.ok(match.search(/\bf\.step\(dt\)/) < match.search(/\bM\.world\.step\(/), 'match.js: 몸 스텝이 물리 스텝 앞이어야 함');
  // src 어디든 새 .step( 부름이 생기면 알림 — Fighter 의 스텝인지 사람이 볼 것 (머리말)
  const KNOWN = { 'fighter.js': ['this.stamina.step(', 'this.flexWeapon?.step('], 'main.js': ['player.step(', 'enemy.step(', 'playerGuard.step(', 'playerGuard?.step(', 'world.step('], 'match.js': ['f.step(', 'M.world.step('], 'pickup.js': ['PICKUP.step('], 'self_contact.js': ['world.step('], 'skill.js': ['THRUST.step('] };
  const fresh = [];
  for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.js'))) {
    for (const m of code(file).match(/[A-Za-z_$][A-Za-z0-9_$.?]*\.step\(/g) || []) if (!(KNOWN[file] || []).includes(m)) fresh.push(`${file}: ${m}`);
  }
  assert.deepEqual([...new Set(fresh)], [], '새 .step( 부름 — Fighter 의 스텝이면 한 틱에 한 번인지 · shove 의 짝 힘을 다시 볼 것(아니면 KNOWN 에 더함)');
});
