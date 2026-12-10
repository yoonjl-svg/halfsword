const root = process.argv[2]; const d = +(process.argv[3] ?? 0.85), a = +(process.argv[4] ?? 20);
const { newRound, CONFIG, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const run = (g, s) => { for (let i = 0; i < s / DT; i++) g.step(); };
const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 3, walls: true }); g.park();
const P = g.player; let press = false;
g.before = () => { P.move.set(0, 0); P.stickX = P.stickY = 0; P.pickupPress = press; };
run(g, 1); P.dropSword(); run(g, 2.5);
{ const p = P.bodies.pelvis.translation(), s = P.sword.translation(), F = P.forward(), R = P.right(), th = a*Math.PI/180;
  P.sword.setTranslation({ x: p.x + (F.x*Math.cos(th)+R.x*Math.sin(th))*d, y: s.y, z: p.z + (F.z*Math.cos(th)+R.z*Math.sin(th))*d }, true);
  P.sword.setLinvel({x:0,y:0,z:0},true); P.sword.setAngvel({x:0,y:0,z:0},true); }
run(g, 0.3);
const p0 = { ...P.bodies.pelvis.translation() }, s0 = { ...P.sword.translation() };
const ux = s0.x - p0.x, uz = s0.z - p0.z, un = Math.hypot(ux, uz);
const tw = (q) => (((q.x - p0.x) * ux + (q.z - p0.z) * uz) / un).toFixed(2);
press = true; const G = P.gait;
for (let i = 0; i < 1.4 / DT; i++) {
  g.step();
  if (i % 6 === 0) {
    const L = G.legs; const pel = P.bodies.pelvis.translation();
    const sw = ['F','B'].map(k => `${k}:${L[k].stance ? 'st' : (L[k].kind ?? '?')} ${tw(L[k].plant ?? L[k].pinC)}`).join(' ');
    const D = P.legDrive.dbg ?? {}, it = P.legIntent, un2 = (v) => v ? ((v.x*ux+v.z*uz)/un).toFixed(2) : "-"; console.log(`${(i*DT).toFixed(2)} want ${un2(it?.want)} aLim ${it?.aLim?.toFixed(1)} h ${it?.h?.toFixed(2)} cv ${un2(P.comVel)} F ${un2({x:D.Fx,z:D.Fz})} N ${D.N?.toFixed(0)} clip ${D.clipped?.toFixed(3)} | ph ${P.pickup?.phase ?? '-'} step ${P.pickup?.step} req ${G.req ? G.req.kind + ' ' + G.req.fwd.toFixed(2) : '-'} pel ${tw(pel)} com ${P.com ? tw(P.com) : '-'} y ${pel.y.toFixed(2)} | ${sw} | pickW ${P.pickW?.toFixed?.(2)} vf ${G.vf ? tw({x:p0.x+G.vf.x,z:p0.z+G.vf.z}) : ''}`);
  }
  if (P.armed && !P.pickup) break;
}
