// generic 관절 손잡이를 선언된 PrismaticImpulseJoint 로 감싸 LinX 모터를 부른 것이 안쪽 부름과 같은가
import R from '/home/user/halfsword/node_modules/@dimforge/rapier3d-compat/rapier.mjs';
await R.init();
const run = (mode) => { const w = new R.World({ x: 0, y: 0, z: 0 }); const T = w.createRigidBody(R.RigidBodyDesc.fixed());
  const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0.1, 0.02, 0)); w.createCollider(R.ColliderDesc.cuboid(0.4, 0.01, 0.01).setMass(1.2), b);
  const j = w.createImpulseJoint(R.JointData.generic({ x: 0.1, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 0), T, b, true);
  const J = mode === 'wrap' ? new R.PrismaticImpulseJoint(w.impulseJoints.raw, w.bodies, j.handle) : null;
  for (let i = 0; i < 120; i++) { const c = 137 / Math.max(Math.abs(b.linvel().x), 0.001);
    if (mode === 'wrap') { J.configureMotorModel(R.MotorModel.ForceBased); J.configureMotorVelocity(0, c); } else { w.impulseJoints.raw.jointConfigureMotorModel(j.handle, 0, 1); w.impulseJoints.raw.jointConfigureMotorVelocity(j.handle, 0, 0, c); }
    b.applyImpulse({ x: 0.8 * 137 / 60, y: 0.3, z: 0 }, true); w.step(); }
  const t = b.translation(); return [t.x, t.y, t.z]; };
const a = run('raw'), c = run('wrap'); console.log(JSON.stringify({ raw: a, wrap: c, same: a.every((v, i) => v === c[i]), ForceBased: R.MotorModel.ForceBased }));
