// r45 한 획 스텝 보기 (읽기만): node one45.mjs <trace json> <seed> <who> <o> [앞 스텝 수] [뒤 스텝 수]
import { readFileSync } from 'node:fs';
const [tr, seed, who, o, nb = 6, na = 80] = process.argv.slice(2);
const T = JSON.parse(readFileSync(tr, 'utf8')).strokes; const r = T.find((x) => x.seed === +seed && x.who === who && x.o === +o); if (!r) { console.log('없음'); process.exit(1); }
console.log(`tipPk ${r.tipPk.toFixed(2)} hit ${r.hit} scene ${r.scene} o ${r.o} t0 ${r.t0} iT ${r.iT} end ${r.end}`);
const f = (x, d = 2) => (x == null ? '-' : typeof x === 'number' ? x.toFixed(d) : String(x));
console.log('k sp ph tt w idle iG dAim dThDir wsD wcD sRot sTrk sArm lineAng aimLine aimSword dYaw hErr mvy req walk swing mode aph tl wE offx offy');
for (let k = r.o - r.a - +nb; k <= r.o - r.a + +na; k++) { const s = r.steps[k]; if (!s) continue;
  console.log([k - (r.o - r.a), f(s.sp), s.ph, f(s.tt, 3), f(s.w), f(s.idle), f(s.idleGoal, 0), f(s.dAim, 1), f(s.dThDir, 1), f(s.wsD, 0), f(s.wcD, 0), f(s.sRot), f(s.sTrk), f(s.sArm), f(s.lineAng, 0), f(s.aimLine, 0), f(s.aimSword, 0), f(s.dYaw, 1), f(s.hErr, 0), f(s.mvy), s.req ?? '-', s.walk ? 1 : 0, s.swing ? 1 : 0, s.mode, s.aph, f(s.tl, 3), s.wE ? s.wE.end : '-', f(s.offx), f(s.offy)].join(' ')); }
