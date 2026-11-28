// 다시 든 장부의 상처 이어 받기 확인 (읽기만): 싸움에서 장부가 넘긴 strike · 그 결과(null 여부) · deepenWound 부름을 적음
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { Combat } = await imp('src/combat.js');
let C = null; const os = Combat.prototype.strike;
Combat.prototype.strike = function (pr, point, passing, pre) { const r = os.call(this, pr, point, passing, pre); if (pre) console.log(`k ${this.stepNo} pierce-strike ${pr.w.fighter.index}->${pr.v.part} ${r ? 'wound sev ' + r.severity : 'null'}`); return r; };
const seeds = String(args.seeds ?? '1-6').split('-').map(Number);
for (let s = seeds[0]; s <= (seeds[1] ?? seeds[0]); s++) {
  const W = String(args.w ?? 'rapier'); const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI });
  for (const f of [G.player, G.enemy]) { const od = f.deepenWound.bind(f); f.deepenWound = (h, w, d, e) => { console.log(`k ${G.combat.stepNo} deepen ${f.index} ${h.part} sev ${w.severity}+${d}`); return od(h, w, d, e); }; }
  console.log(`== seed ${s}`); for (let i = 0; i < Math.round(30 / H.DT); i++) G.step();
}
