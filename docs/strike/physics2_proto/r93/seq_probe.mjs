// seq_probe.mjs — (재기만 · 12/16) 스틱을 정한 차례로 누르는 탐침: 서 있다가 '뒤로 1.0 s → 앞으로 2.0 s' 같은 차례를 돌리고 넘어진 판을 셈.
//  node seq_probe.mjs --root=<칸> --weapon=<무기> [--variants=576-639] [--seq="0,-0.6,1.0;0,0.8,2.0"] [--human=0|1] [--aid=goMax:0] [--trace=<흔듦>]
//   seq = '스틱 x,스틱 y,길이 s' 를 ; 로 이음 (y + = 앞). human=1 이면 사람 입력 몸(P.humanInput) · 0 이면 AI 표시 몸(P.aiControlled — tools/sim/iai_obi.mjs 동작 대본의 몸과 같이)
//   끝에 JSON 한 줄: falls · fallsAt(흔듦@단계+그 단계의 s) · 단계마다 넘어진 수 · 기울기 최고 평균. --trace 는 그 흔듦을 0.1 s 마다 한 줄.
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT;
if (args.aid) for (const kv of String(args.aid).split(',')) { const [k, x] = kv.split(/[:=]/); if (!(k in H.CONFIG.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } H.CONFIG.AID[k] = +x; }
const weapon = String(args.weapon ?? 'uchigatana'), human = String(args.human ?? '0') === '1';
const seq = String(args.seq ?? '0,-0.6,1.0;0,0.8,2.0').split(';').map((s) => s.split(',').map(Number));
const [v0, v1] = String(args.variants ?? '576-639').split('-').map(Number);
const trV = args.trace != null ? +args.trace : null;
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const r3 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(3));
const rows = [], per = seq.map(() => 0);
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, weapon2: 'longsword', seed: 100 + v, AIClass: Dummy, gap: 7 });
  const P = G.player, E = G.enemy;
  for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); }
  if (human) { P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = H.CONFIG.SKILL.corr; } else P.aiControlled = true;
  let cur = [0, 0];
  G.before = () => { P.move.set(cur[0], cur[1]); P.stickX = cur[0]; P.stickY = cur[1]; if (human) { P.runReach = 0; P.handHeld = false; P.inputActive = false; P.handGrip = false; } };
  for (let i = 0; i < Math.round((2.0 + 0.011 * (v % 100)) / DT); i++) G.step();
  const R = { v, fell: 0, kFall: null, tFall: null, tiltMax: 0 };
  let lowFor = 0, tiltFor = 0;
  for (let k = 0; k < seq.length && !R.fell; k++) {
    cur = [seq[k][0], seq[k][1]];
    for (let i = 0; i < Math.round(seq[k][2] / DT); i++) {
      G.step();
      const pp = P.bodies.pelvis.translation(), tilt = P.tiltDeg();
      R.tiltMax = Math.max(R.tiltMax, tilt);
      if (trV === v && i % 12 === 0) { const fw = P.forward(), pv = P.bodies.pelvis.linvel(), w = P.legIntent?.want, rec = P.aidRec ?? {}; const f = (n) => (rec[n]?.on ? Math.round(rec[n].fx * fw.x + rec[n].fz * fw.z) : 0);
        console.log([k, r3(i * DT), 'v', r3(pv.x * fw.x + pv.z * fw.z), 'want', r3(w ? w.x * fw.x + w.z * fw.z : null), 'go', f('firstStep'), 'br', f('stopBrake'), (P.gait.legs.F.stance ? 'F' : '-') + (P.gait.legs.B.stance ? 'B' : '-'), 'tilt', r3(tilt), 'y', r3(pp.y), P.state, P.gait.fastK > 1 ? 'kick' : ''].join(' ')); }
      lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = tilt > 60 ? tiltFor + DT : 0;
      if (!R.fell && (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25)) { R.fell = 1; R.kFall = k; R.tFall = r3(i * DT); per[k]++; break; }
    }
  }
  rows.push(R); G.world.free?.();
}
console.log(JSON.stringify({ weapon, human, seq: String(args.seq ?? '0,-0.6,1.0;0,0.8,2.0'), aid: args.aid ?? '', n: rows.length, falls: rows.filter((r) => r.fell).length, perStage: per, tiltMaxMean: r3(rows.reduce((a, r) => a + r.tiltMax, 0) / rows.length), fallsAt: rows.filter((r) => r.fell).map((r) => `${r.v}@${r.kFall}+${r.tFall}`).join(' ') }));
