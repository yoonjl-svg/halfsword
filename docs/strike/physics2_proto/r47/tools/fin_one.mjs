// r47 — 마무리 한 판의 strike 줄을 찍음 (읽기만 · 씨앗 4002 · 장검)
import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
const ROOT = process.cwd();
const { Combat } = await import(pathToFileURL(join(ROOT, 'src/combat.js')).href);
const oS = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre) { const r = oS.call(this, pr, point, passing, pre); if (r && pr.v.fighter !== pr.w.fighter && pr.w.part === 'blade') console.log('strike', this.stepNo, pr.v.part, 'pre', !!pre, r.type, (r.severity ?? 0).toFixed(2), 'E', (r.energy ?? 0).toFixed(1), 'fin', r.finishPower ?? '-', 'thr', r.thr, 'eff', r.eff && r.eff.toFixed(0)); return r; };
const oD = (await import(pathToFileURL(join(ROOT, 'src/fighter.js')).href)).Fighter.prototype.deepenWound;
const { finishTrial } = await import(pathToFileURL(join(ROOT, 'tools/sim/finish_thrust.mjs')).href);
const r = finishTrial({ guard: '쟁기', dist: 1.1, fall: 'toward', seed: 4002, weapon: 'longsword' });
console.log('kill', r.kill, r.cause, r.tDeath);
