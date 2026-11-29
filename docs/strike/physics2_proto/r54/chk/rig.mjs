// 실험 틀: 관절 하나에 큰 토크를 요구하고, 자식의 각운동량 변화로 전달 토크를 잰다 (게임 코드 안 씀)
import url from 'node:url'; import path from 'node:path';
const pkg = process.argv[2]; const R = (await import(url.pathToFileURL(path.join(pkg, 'rapier.mjs')).href)).default; await R.init();
const AX = [3, 4, 5];
function run({ kind, L, dir, steps = 240, perStepMotor = true, perAxis }) {
  const w = new R.World({ x: 0, y: 0, z: 0 }); w.timestep = 1 / 120;
  const base = w.createRigidBody(R.RigidBodyDesc.fixed());
  const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(0).setAngularDamping(0));
  w.createCollider(R.ColliderDesc.cuboid(0.05, 0.15, 0.05).setDensity(1000).setCollisionGroups(0), b); // 아래팔꼴 1.2 kg 남짓
  const o = { x: 0, y: 0, z: 0 };
  const jd = kind === 'hinge' ? R.JointData.revolute(o, o, { x: 0, y: 0, z: 1 }) : R.JointData.spherical(o, o);
  const j = w.createImpulseJoint(jd, base, b, true); const raw = w.impulseJoints.raw;
  const axes = kind === 'hinge' ? [3] : AX;
  for (const a of axes) raw.jointConfigureMotorModel(j.handle, a, 1);
  const F = perAxis ?? (kind === 'hinge' ? L : L / Math.sqrt(3));
  if (L != null) for (const a of axes) raw.jointConfigureMotorMaxForce(j.handle, a, F);
  const k = 4000, d = 40; let peak = 0, sum = 0, n = 0, over = 0;
  const cfg = () => axes.forEach((a, i) => raw.jointConfigureMotor(j.handle, a, (kind === 'hinge' ? 1 : dir[i]) * 3, 0, k, d));
  cfg();
  for (let s = 0; s < steps; s++) {
    if (perStepMotor) cfg(); // 게임의 driveJoints 처럼 스텝마다 모터를 다시 건다
    const I = b.principalInertia(); const q = b.rotation(); const w0 = b.angvel();
    w.step();
    const w1 = b.angvel();
    // 몸 틀 관성으로 τ = (I_world)(ω1−ω0)/dt (자이로 몫은 작음 · 아래 Lw 차로 셈)
    const toLocal = (v) => rot(conj(q), v), toWorld = (v) => rot(q, v);
    const Lw = (wv) => toWorld(mulI(I, toLocal(wv)));
    const L0 = Lw(w0), L1 = Lw(w1); // 같은 q 로 근사 (자이로 무시: 아래 dq 작음)
    const tau = [(L1.x - L0.x) * 120, (L1.y - L0.y) * 120, (L1.z - L0.z) * 120];
    const m = Math.hypot(...tau); if (s > 0) { peak = Math.max(peak, m); sum += m; n++; if (L != null && m > 1.05 * L) over++; }
  }
  const out = { peak: +peak.toFixed(2), mean: +(sum / n).toFixed(2), over105: over, rotDeg: +(2 * Math.acos(Math.min(1, Math.abs(b.rotation().w))) * 57.3).toFixed(1) };
  w.free(); return out;
}
function conj(q) { return { x: -q.x, y: -q.y, z: -q.z, w: q.w }; }
function rot(q, v) { const c = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }); const t = c(q, v); t.x *= 2; t.y *= 2; t.z *= 2; const u = c(q, t); return { x: v.x + q.w * t.x + u.x, y: v.y + q.w * t.y + u.y, z: v.z + q.w * t.z + u.z }; }
function mulI(I, v) { return { x: I.x * v.x, y: I.y * v.y, z: I.z * v.z }; }
const D = Math.SQRT1_2;
const cases = [
  ['경첩 상한 없음', { kind: 'hinge', L: null }], ['경첩 L=80', { kind: 'hinge', L: 80 }], ['경첩 L=40 (0.5배)', { kind: 'hinge', L: 40 }], ['경첩 L=160 (2배)', { kind: 'hinge', L: 160 }],
  ['경첩 L=80 · 모터 한 번만', { kind: 'hinge', L: 80, perStepMotor: false }],
  ['구 상한 없음 (1,1,1)', { kind: 'ball', L: null, dir: [1, 1, 1] }],
  ['구 L/√3 (1,1,1)', { kind: 'ball', L: 100, dir: [1, 1, 1] }], ['구 L/√3 (1,0,0)', { kind: 'ball', L: 100, dir: [1, 0, 0] }], ['구 L/√3 (1,1,0)', { kind: 'ball', L: 100, dir: [1, 1, 0] }],
  ['구 0.5배 (1,1,1)', { kind: 'ball', L: 50, dir: [1, 1, 1] }], ['구 2배 (1,1,1)', { kind: 'ball', L: 200, dir: [1, 1, 1] }],
  ['구 축마다 L=100 (1,1,1) — 대조', { kind: 'ball', L: 100, dir: [1, 1, 1], perAxis: 100 }],
];
for (const [name, c] of cases) console.log(name.padEnd(30), JSON.stringify(run({ dir: [1, 1, 1], ...c })));
