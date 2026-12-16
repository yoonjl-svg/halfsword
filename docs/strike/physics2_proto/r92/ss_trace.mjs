// ss_trace.mjs — (재기만 · 12/16) 서서 옆걸음을 번갈아 누를 때의 자취: 누름 0.6 s · 쉼 1.0 s · 오른 / 왼 번갈아(첫 쪽 = 흔듦 짝홀) — r69/walk_act.mjs --act=side --stick=0,0 를 줄여 본뜸(막기 손 없음).
//  node ss_trace.mjs --root=<칸> --weapon=rapier [--variants=576-583] [--presses=4] [--aid=goMax:0.4,brakeMax:0.2] [--trace=<흔듦>] [--k=2]
//  끝에 JSON 한 줄(넘어진 판 · 누름마다 간 거리). --trace 를 주면 그 흔듦의 k 째 누름부터 0.05 s 마다 한 줄:
//   t(누른 뒤 s) · 누른 쪽 골반 빠르기 · 조종 속도 · 다리 목표 · 첫걸음 밀기 N(누른 쪽 +) · 멈춤 제동 N(누른 쪽 +) · 디딘 발(F B) · 기울기° · 골반 높이 · 상태
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT;
if (args.aid) for (const kv of String(args.aid).split(',')) { const [k, x] = kv.split(/[:=]/); if (!(k in H.CONFIG.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } H.CONFIG.AID[k] = +x; }
const weapon = String(args.weapon ?? 'rapier'), presses = +(args.presses ?? 4), hold = +(args.hold ?? 0.6), rest = +(args.rest ?? 1.0), trK = +(args.k ?? 2);
const [v0, v1] = String(args.variants ?? '576-583').split('-').map(Number);
const trV = args.trace != null ? +args.trace : null;
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
function stick(P, mx, my) {
  const feet = P.alive && !P.stamina.exhausted && !P.autoPick && P.skill.secretPhase !== 'stiff', emv = P.emoMods?.move ?? 1;
  P.move.set(feet ? mx * emv : 0, feet ? my * emv : 0); P.stickX = feet ? mx : 0; P.stickY = feet ? my : 0; P.runReach = 0;
  P.handHeld = false; P.inputActive = false; P.handGrip = false;
}
const r3 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(3));
const rows = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
  const P = G.player, E = G.enemy, g = P.gait;
  for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); }
  P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = H.CONFIG.SKILL.corr;
  for (let i = 0; i < Math.round((2.0 + 0.11 * v) / DT); i++) { stick(P, 0, 0); G.step(); }
  const R = { v, fell: 0, kFall: null, tFall: null, d: [] };
  let lowFor = 0, tiltFor = 0;
  for (let k = 0; k < presses && !R.fell; k++) {
    const side = (k + v) % 2 ? -1 : 1, fw = P.forward(), dir = { x: -fw.z * side, z: fw.x * side }, p0 = P.bodies.pelvis.translation(), o = { x: p0.x, z: p0.z };
    const n = Math.round((hold + rest) / DT);
    for (let i = 0; i < n; i++) {
      const t = i * DT;
      if (t < hold) stick(P, side, 0); else stick(P, 0, 0);
      G.step();
      const pel = P.bodies.pelvis, pp = pel.translation(), pv = pel.linvel();
      if (trV === v && k >= trK && i % 6 === 0) {
        const dot = (a) => (a ? r3(a.x * dir.x + a.z * dir.z) : null), rec = P.aidRec ?? {};
        const f = (nm) => (rec[nm]?.on ? Math.round(rec[nm].fx * dir.x + rec[nm].fz * dir.z) : 0);
        console.log([k, r3(t), dot(pv), dot(P.cmdVel), dot(P.legIntent?.want), f('firstStep'), f('stopBrake'), (g.legs.F.stance ? 'F' : '-') + (g.legs.B.stance ? 'B' : '-'), r3(P.tiltDeg()), r3(pp.y), P.state].join('\t'));
      }
      lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
      if (!R.fell && (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25)) { R.fell = 1; R.kFall = k; R.tFall = r3(t); }
    }
    const pe = P.bodies.pelvis.translation(); R.d.push(r3((pe.x - o.x) * dir.x + (pe.z - o.z) * dir.z));
  }
  rows.push(R);
}
console.log(JSON.stringify({ weapon, n: rows.length, falls: rows.filter((r) => r.fell).length, fallsAt: rows.filter((r) => r.fell).map((r) => `${r.v}@k${r.kFall}+${r.tFall}`).join(' '), dMean: Array.from({ length: presses }, (_, k) => r3(rows.filter((r) => r.d[k] != null).reduce((a, r) => a + r.d[k], 0) / Math.max(1, rows.filter((r) => r.d[k] != null).length))) }));
