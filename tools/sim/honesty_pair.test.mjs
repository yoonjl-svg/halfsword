// 정직 심판(tools/sim/honesty.mjs)의 두 몸 사이 짝 힘 · 이름 없는 도움 줄 (12/15 — 덩이 1 재는 도구 보강의 반박이 짚은 빈 곳):
//  ① 밀쳐내기 짝 힘이 맞으면(같은 크기 · 반대쪽) 두 몸 사이 힘으로만 적고 밖 힘 몫은 0
//  ② 한쪽 힘이 스텝 앞에 지워지면 그 나머지는 '짝이 없는 몫을 받은 몸'의 장부에만 밖 힘(shoveOut)으로 — 힘을 받지 않은 몸의 몫은 0 · 지워진 힘은 '지워짐'으로 따로
//  ③ driveAid 가 걸었지만 기록(aidRec)에 안 적은 도움은 '(이름 없음 — 기록 밖)' 줄로 드러남 · 이름 합에는 안 들어가 종류 합과 어긋난 채로 보임
//  (지운 힘을 세지 않는 것 · 남은 힘을 빠짐없이 세는 것은 honesty.mjs --selftest 가 봄)
//  node --test tools/sim/honesty_pair.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAPIER } from './harness_m.mjs';
import { attach, hook, aidsReport, AID_UNNAMED } from './honesty.mjs';

const DT = 1 / 120;
const mk = () => { const w = new RAPIER.World({ x: 0, y: 0, z: 0 }); w.timestep = DT; return w; };
const box = (w, x) => { const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 1, 0)); w.createCollider(RAPIER.ColliderDesc.cuboid(0.2, 0.2, 0.2).setDensity(125), b); return b; };

/** 상자 둘(무중력) · A 가 스텝마다 두 상자에 ∓10 N 을 건다(shove 꼴) · bWipes 면 B 가 제 힘을 물리 스텝 앞에 지움 — 1 s */
function pair(bWipes) {
  const w = mk(), a = box(w, 0), b = box(w, 3);
  const fa = { bodies: { pelvis: a, chest: a }, state: 'stand', shove() { a.addForce({ x: -10, y: 0, z: 0 }, true); b.addForce({ x: 10, y: 0, z: 0 }, true); } };
  const fb = { bodies: { pelvis: b, chest: b }, state: 'stand', shove() {} };
  const La = attach(w, [['a', a]], { fighter: fa }), Lb = attach(w, [['b', b]], { fighter: fb });
  const G = { world: w, step: () => { a.resetForces(true); if (!bWipes) b.resetForces(true); fa.shove(); if (bWipes) b.resetForces(true); fb.shove(); w.step(); } };
  hook(G, [La, Lb]);
  try { for (let k = 0; k < 120; k++) G.step(); return { A: La.summary(), B: Lb.summary(), vA: a.linvel().x, vB: b.linvel().x }; } finally { w.free(); }
}

test('① 짝이 맞는 밀쳐내기: 두 몸 사이 힘으로만 · 밖 힘 0', () => {
  const { A, B, vA, vB } = pair(false);
  assert.ok(Math.abs(A.shovePair.grossNs - 20) < 1e-3, `두 몸 힘 크기 합 ${A.shovePair.grossNs} N·s (20 이어야)`);
  assert.ok(Math.abs(A.shovePair.netNs) < 1e-6 && A.shovePair.outNs === 0, `알짜 ${A.shovePair.netNs} · 밖 힘으로 센 나머지 ${A.shovePair.outNs}`);
  assert.ok(!(A.cats?.shoveOut?.Fimp > 0) && !(B.cats?.shoveOut?.Fimp > 0), '밖 힘 갈래에 안 듦');
  assert.ok(A.forceShare < 1e-9 && B.forceShare < 1e-9, `밖 힘 몫 A ${A.forceShare} · B ${B.forceShare}`);
  assert.ok(Math.abs(vA + vB) < 1e-6 && vB > 1, `두 상자 빠르기 ${vA} · ${vB} (같은 크기 · 반대쪽)`);
});

test('② 한쪽이 지워짐: 나머지는 힘을 받은 몸의 장부에만 · 받지 않은 몸의 몫 0 · 지워진 힘은 따로', () => {
  const { A, B, vB } = pair(true);
  assert.ok(Math.abs(A.cats?.shoveOut?.Fimp - 10) < 1e-3, `A 의 밖 힘(나머지) ${A.cats?.shoveOut?.Fimp} N·s (10 이어야)`);
  assert.ok(!(B.cats?.shoveOut?.Fimp > 0), `B 의 밖 힘 ${B.cats?.shoveOut?.Fimp} (없어야 — 힘을 받지 않은 몸)`);
  assert.ok(B.forceShare < 1e-9, `B 의 밖 힘 몫 ${B.forceShare} (0 이어야)`);
  assert.ok(A.forceShare > 0.99, `A 의 밖 힘 몫 ${A.forceShare} (짝 없는 힘만 받은 몸)`);
  assert.ok(Math.abs(B.wiped?.shove?.Ns - 10) < 1e-3 && B.wiped.shove.n === 120, `B 의 지워짐 ${JSON.stringify(B.wiped)}`);
  assert.ok(Math.abs(vB) < 1e-9, `B 는 안 움직임 — ${vB}`);
});

test('③ 기록에 안 적은 도움: 이름 없는 줄로 드러남 · 이름 합에는 안 듦', () => {
  const w = mk(), a = box(w, 0);
  const f = { bodies: { pelvis: a, chest: a }, state: 'stand', driveAid() { a.addTorque({ x: 0, y: 5, z: 0 }, true); this.aidRec = { riseLift: { on: true, rb: a, fx: 0, fy: 3, fz: 0, tx: 0, ty: 0, tz: 0 } }; a.addForce({ x: 0, y: 3, z: 0 }, true); } };
  const L = attach(w, [['a', a]], { fighter: f });
  const G = { world: w, step: () => { a.resetForces(true); a.resetTorques(true); f.driveAid(); w.step(); } };
  hook(G, [L]);
  try {
    for (let k = 0; k < 120; k++) G.step();
    const S = L.summary();
    assert.ok(S.aidNames[AID_UNNAMED], `이름 없는 줄이 있어야 — ${Object.keys(S.aidNames)}`);
    assert.ok(Math.abs(S.aidNames[AID_UNNAMED].yaw.avg - 5) < 1e-6, `이름 없는 yaw 평균 ${S.aidNames[AID_UNNAMED].yaw.avg} N·m (5 이어야)`);
    assert.ok(Math.abs(S.aidNames.riseLift.lift.avgN - 3) < 1e-6, `riseLift 드는 힘 ${S.aidNames.riseLift.lift.avgN} N (3 이어야)`);
    const rep = aidsReport(S, {});
    assert.ok(rep.includes(AID_UNNAMED), '--aids 표에 이름 없는 줄');
    assert.match(rep, /이름 합 ↔ 종류 합: yaw 0\.000 ↔ 5\.000/, '이름 합에는 이름 붙은 것만(종류 합과 어긋난 채로 보임)');
  } finally { w.free(); }
});
