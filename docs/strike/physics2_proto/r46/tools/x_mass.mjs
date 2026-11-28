// 엔진 실험: 질량 0 콜라이더를 몸에 달았다 떼면 몸의 질량 · 관성 · 궤적이 글자까지 같은가
import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
const ROOT = process.env.S + '/r46/cells/pierce3';
const R = (await import(pathToFileURL(join(ROOT, 'node_modules/@dimforge/rapier3d-compat/rapier.mjs')).href)).default;
await R.init();
function run(mode) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 120;
  const g = w.createRigidBody(R.RigidBodyDesc.fixed()); w.createCollider(R.ColliderDesc.cuboid(5, 0.1, 5).setCollisionGroups((1 << 16) | 0xffff), g);
  const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, 1, 0).setRotation({ x: 0.1, y: 0.2, z: 0.05, w: 0.97 }).setAngvel({ x: 1, y: 2, z: 3 }));
  w.createCollider(R.ColliderDesc.cuboid(0.15, 0.25, 0.1).setMass(30).setRotation({ x: 0, y: 0, z: 0.3826834, w: 0.9238795 }), b);
  if (mode === 'add') b.setAdditionalMassProperties(0, { x: 0, y: 0, z: 0 }, { x: 0.4, y: 0.4, z: 0.4 }, { x: 0, y: 0, z: 0, w: 1 }, true);
  const eq = new R.EventQueue(true); const rec = [];
  let bone = null;
  for (let i = 0; i < 200; i++) {
    if (i === 50 && mode !== 'none') bone = w.createCollider(R.ColliderDesc.cuboid(0.1, 0.2, 0.05).setDensity(0).setCollisionGroups((2 << 16) | 4), b);
    if (i === 80 && bone) { w.removeCollider(bone, true); bone = null; }
    if (i === 60 || i === 90) rec.push(['m', b.mass(), JSON.stringify(b.principalInertia()), JSON.stringify(b.localCom()), JSON.stringify(b.principalInertiaLocalFrame())]);
    w.step(eq);
  }
  const t = b.translation(), q = b.rotation(); rec.push(['end', t.x, t.y, t.z, q.x, q.y, q.z, q.w]);
  return rec.map((r) => r.join(' '));
}
const a = run('none'), c = run('bone');
console.log('none :', a.join(' | ')); console.log('bone :', c.join(' | ')); console.log('same end:', a.at(-1) === c.at(-1), ' same mass@60:', a[0] === c[0]);
