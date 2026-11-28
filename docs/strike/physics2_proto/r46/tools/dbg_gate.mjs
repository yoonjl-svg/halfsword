// 진단: wb_gate 씨앗 하나를 돌리며 발의 contactPairsWith 가 없는 콜라이더를 내놓는 때를 잡음 (읽기만)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const ROOT = resolve('.'); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const CM = await imp('src/combat.js'); const C = CM.Combat.prototype;
const oD = C.pierceEngDrop; C.pierceEngDrop = function (p, w) { if (p.eng) console.log('drop', this.stepNo, p.eng.kind, p.eng.h, p.pr.v.part); return oD.call(this, p, w); };
const oS = C.pierceEngSet; C.pierceEngSet = function (w, p, v, k) { const r = oS.call(this, w, p, v, k); if (p.eng && k) console.log('set', this.stepNo, k, p.eng.h, p.pr.v.part, p.pr.v.fighter.index); return r; };
const oDrop = C.pierceEngDrop; C.pierceEngDrop = function (p, w) { const h = p.eng?.h; const W = w ?? this._pw; const r = oDrop.call(this, p, w); if (h != null && W) { const foot = p.pr.v.body.collider(0); W.narrowPhase.contactPairsWith(foot.handle, (hh) => console.log('  pair of foot', hh, 'wrapper', !!W.getCollider(hh), 'eng?', hh === h)); console.log('  foot handle', foot.handle, 'n colliders on body', p.pr.v.body.numColliders()); } return r; };
const oSw = C.pierceEngSweep; C.pierceEngSweep = function (w) { for (const h of this.pierceEngTrash || []) { const col = w.getCollider(h); const ph = col?.parent()?.handle; let n = 0; w.narrowPhase.contactPairsWith(h, (hh) => { n++; console.log('  sweep: eng', h, 'pairs with', hh, 'enabled', col?.isEnabled()); }); console.log('  sweep n', n, 'step', this.stepNo); } return oSw.call(this, w); };
process.argv.push('--seeds=4030');
await imp('tools/sim/wb_gate.mjs');
