// 관절 모터의 힘 상한 — 쓰는 법과 한 번 재기.
// 부름: world.impulseJoints.raw.jointConfigureMotorMaxForce(joint.handle, axis, F)
//   axis: 수 (LinX=0 LinY=1 LinZ=2 AngX=3 AngY=4 AngZ=5 · 묶음의 RawJointAxis 순서)
//         회전 관절(revolute)의 모터 축은 AngX, 미끄럼 관절(prismatic)은 LinX.
//   F: 선형 축이면 힘(N), 회전 축이면 토크(N·m). 풀이는 모터 충격량을 ±F·dt 로 자른다.
// 되돌리기('상한 없음'): F = NO_LIMIT (= f32 최대값, 엔진의 기본값과 같은 수).
//   Infinity 를 넣어도 자르지 않지만 기본값과 비트가 같지는 않다.
// 실행: node use.mjs [pkg 경로]  (기본 ./pkg)
import path from "node:path";
import url from "node:url";
const here = path.dirname(url.fileURLToPath(import.meta.url));
const pkgDir = path.resolve(process.argv[2] || path.join(here, "pkg"));
const RAPIER = (await import(url.pathToFileURL(path.join(pkgDir, "rapier.mjs")).href)).default;
await RAPIER.init();

export const NO_LIMIT = 3.4028234663852886e38; // f32::MAX

function run(kind, push, F, limit = true) {
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const base = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0).setAngularDamping(0));
  world.createCollider(RAPIER.ColliderDesc.ball(0.5).setDensity(1).setCollisionGroups(0), body);
  const o = { x: 0, y: 0, z: 0 }, ax = { x: 1, y: 0, z: 0 };
  const jd = kind === "lin" ? RAPIER.JointData.prismatic(o, o, ax) : RAPIER.JointData.revolute(o, o, ax);
  const joint = world.createImpulseJoint(jd, base, body, true);
  joint.configureMotorVelocity(0, 1e6); // 빠르기 목표 0, 센 감쇠
  const axis = kind === "lin" ? 0 : 3; // LinX : AngX
  world.impulseJoints.raw.jointConfigureMotorMaxForce(joint.handle, axis, limit ? F : NO_LIMIT);
  const steps = 120; // dt = 1/60 → 2 초
  for (let i = 0; i < steps; i++) {
    body.resetForces(false); body.resetTorques(false);
    if (kind === "lin") body.addForce({ x: push, y: 0, z: 0 }, true);
    else body.addTorque({ x: push, y: 0, z: 0 }, true);
    world.step();
  }
  const v = kind === "lin" ? body.linvel().x : body.angvel().x;
  const p = kind === "lin" ? body.translation().x : null;
  const m = kind === "lin" ? body.mass() : body.principalInertia().x;
  world.free();
  return { v, p, m };
}

const F = 10;
for (const kind of ["lin", "ang"]) {
  for (const [name, k, lim] of [["0.8F", 0.8, true], ["1.2F", 1.2, true], ["1.2F 상한없음", 1.2, false]]) {
    const r = run(kind, k * F, F, lim);
    const exp = lim ? (k > 1 ? ((k - 1) * F * 2) / r.m : 0) : (k * F * 2) / r.m; // 상한 없으면 모터가 다 막아 0 이어야 함
    const e = lim ? exp : 0;
    console.log(`${kind} ${name.padEnd(12)} 2초 뒤 빠르기 ${r.v.toExponential(4)}  기대 ${e.toExponential(4)}  (질량/관성 ${r.m.toFixed(4)})`);
  }
}
