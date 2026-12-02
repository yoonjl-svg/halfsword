// probe4r.mjs — r67/probe4.mjs 에 '탭 뒤 스틱 놓기'를 더한 것 (재기만 · --release=T: 탭한 때부터 T 초 동안 스틱을 0 으로 — '런지가 나가는 동안 걷는 명령을 놓은 것처럼'의 가름). 사람 몸 · 스틱을 끝까지 민 채 걷다가 period 마다 찌르기 탭(skill.thrust — 게임이 부탁하는 런지 걸음 그대로) 또는 requestStep 부탁.
//  node probe4.mjs --root=<칸> --weapon=rapier [--variants=0-15] [--secs=10] [--period=1.6] [--stick=0,1] [--release=0.6] [--mode=thrust|req] [--req='{"kind":"lunge","fwd":0.45,"duration":0.3}'] [--ai]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, weapon = String(args.weapon ?? 'rapier'), secs = +(args.secs ?? 10), mode = String(args.mode ?? 'thrust'), period = +(args.period ?? 1.6);
const [sx, sy] = String(args.stick ?? '0,1').split(',').map(Number);
const [v0, v1] = String(args.variants ?? '0-15').split('-').map(Number);
const REL = +(args.release ?? 0);
const REQ = args.req ? JSON.parse(String(args.req)) : { kind: 'lunge', fwd: 0.45, duration: 0.3 };
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const out = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
  const P = G.player, R = rng(1000 + v * 7919);
  for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 60, y: t.y, z: t.z }, true); }
  if (args.ai) P.aiControlled = true; else P.humanInput = true;
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  for (let i = 0; i < settle; i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const ph = 1.2 + 0.6 * R(), n = Math.round(secs / DT);
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, asked = 0, ok = 0, vTop = 0, vs = 0, vn = 0, k = -1, reqSeen = 0, lastReq = null, fMax = 0, tAsk = null;
  for (let i = 0; i < n && !fell; i++) {
    const t = i * DT;
    const due = t >= ph && Math.floor((t - ph) / period) > k;
    const rel = REL > 0 && (due || (tAsk != null && t - tAsk < REL));
    const mx = rel ? 0 : sx, my = rel ? 0 : sy;
    P.move.set(mx, my); P.stickX = mx; P.stickY = my; P.runReach = 0;
    if (due) {
      k = Math.floor((t - ph) / period); asked++; tAsk = t;
      const r = mode === 'thrust' ? !!P.skill.thrust() : !!P.gait.requestStep({ ...REQ });
      if (r) ok++;
    }
    G.step();
    if (P.gait.req && P.gait.req !== lastReq) { lastReq = P.gait.req; reqSeen++; fMax = Math.max(fMax, P.gait.req.fwd ?? 0); }
    const cv = P.comVel ?? P.bodies.pelvis.linvel(), fw = P.forward(), pp = P.bodies.pelvis.translation();
    const vf = cv.x * fw.x + cv.z * fw.z; vTop = Math.max(vTop, vf); if (t > 1) { vs += vf; vn++; }
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) { fell = true; tFall = +t.toFixed(2); }
  }
  out.push({ v, fell, tFall, sinceAsk: fell && tAsk != null ? +(tFall - tAsk).toFixed(2) : null, asked, ok, reqSeen, fMax: +fMax.toFixed(2), vTop: +vTop.toFixed(2), vMean: +(vs / (vn || 1)).toFixed(2) });
  try { G.world.free(); } catch { /* */ }
}
const okr = out.filter((r) => !r.fell), avg = (q, rows = out) => (rows.length ? +(rows.reduce((a, r) => a + r[q], 0) / rows.length).toFixed(2) : null);
console.log(JSON.stringify({ mode, weapon, release: REL, stick: [sx, sy], period, req: mode === 'req' ? REQ : 'skill.thrust', ai: !!args.ai, falls: out.length - okr.length, n: out.length, asked: avg('asked'), ok: avg('ok'), reqSeen: avg('reqSeen'), fMax: avg('fMax'), vTop: avg('vTop'), vMean: avg('vMean', okr), fallsAt: out.filter((r) => r.fell).map((r) => `${r.v}@${r.tFall}(+${r.sinceAsk})`).join(' ') }));
