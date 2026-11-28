import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
const ROOT = process.env.S + '/r44/cells/pierce2'; const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const G = H.newRound({ seed: 4001, weapon: 'rapier', weapon2: 'rapier', walls: false });
for (const p of ['chest', 'abdomen']) { const b = G.enemy.bodies[p]; console.log(p, 'colliders', b.numColliders(), 'shape', b.collider(0).shapeType(), 'mass', b.mass().toFixed(2)); }
