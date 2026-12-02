// trace4.mjs — probe4 와 같은 판(걷다 찌르기 탭) 하나의 자취: node trace4.mjs --root=<칸> --weapon=rapier --variant=8 [--from=1.0] [--to=3.0] [--every=6]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, weapon = String(args.weapon ?? 'rapier'), v = +(args.variant ?? 8), period = +(args.period ?? 1.6), from = +(args.from ?? 1), to = +(args.to ?? 3.2), every = +(args.every ?? 6);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
const P = G.player, R = rng(1000 + v * 7919);
for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 60, y: t.y, z: t.z }, true); }
P.humanInput = true;
const settle = Math.round((2.0 + 0.11 * v) / DT);
for (let i = 0; i < settle; i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
if (P.stamina) P.stamina.value = 100;
const ph = 1.2 + 0.6 * R(); let k = -1;
console.log('ph', ph.toFixed(2), 'legV', P.gait.legV().toFixed(2));
console.log('   t    시킨앞  몸앞  골반y 기울 | F B (디딤 · 꼴) | req(fwd,push) fastK lungeBrake | 캡처점−앞발(앞)');
for (let i = 0; i < Math.round(to / DT); i++) {
  const t = i * DT;
  P.move.set(0, 1); P.stickX = 0; P.stickY = 1; P.runReach = 0;
  if (t >= ph && Math.floor((t - ph) / period) > k) { k = Math.floor((t - ph) / period); const r = P.skill.thrust(); console.log(`  --- t ${t.toFixed(2)} thrust() → ${!!r}`); }
  G.step();
  const g = P.gait, fw = P.forward(), w = P.legIntent?.want, cv = P.comVel, pp = P.bodies.pelvis.translation();
  if (t >= from && i % every === 0) {
    const L = g.legs, q = (l) => `${l.stance ? 'S' : '-'}${(l.kind ?? '').padEnd(6)}`;
    const front = ((L.F.plant.x - L.B.plant.x) * fw.x + (L.F.plant.z - L.B.plant.z) * fw.z) >= 0 ? L.F : L.B;
    const w0 = P.legDrive?.w0 || 3.3, capx = P.com.x + cv.x / w0, capz = P.com.z + cv.z / w0;
    const d = (capx - front.plant.x) * fw.x + (capz - front.plant.z) * fw.z;
    console.log(`${t.toFixed(2)}  ${(w ? w.x * fw.x + w.z * fw.z : 0).toFixed(2)}  ${(cv.x * fw.x + cv.z * fw.z).toFixed(2)}  ${pp.y.toFixed(2)}  ${P.tiltDeg().toFixed(0).padStart(3)} | ${q(L.F)} ${q(L.B)} | ${g.req ? `${g.req.kind}(${g.req.fwd},${g.req.push ?? 1})` : '-'} ${g.fastK.toFixed(2)} ${g.lungeBrake ? (g.lungeBrake.on ? 'on' : 'after') : '-'} | ${d.toFixed(2)} ${P.state}`);
  }
  if (P.state !== 'stand') { console.log('  *** state', P.state, 't', t.toFixed(2)); break; }
}
