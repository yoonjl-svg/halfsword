// reach.mjs — 걷다 내는 찌르기의 때 · 닿는 거리 (재기만 · r67/probe4.mjs 와 같은 판: 사람 몸 · 스틱을 끝까지 민 채 걷다가 period 마다 skill.thrust()).
//  탭마다: 탭한 때의 골반 자리 p0 · 몸 앞 f0 를 적고, 다음 탭까지(창 = period) 찌르기가 다 뻗은 때(탭 찌르기 시간표 skill.tap.t 가 겨눔 + 뻗음(K.aim + K.extend)에 처음 닿은 스텝 — 런지 발이 디딜 때까지 겨눈 채 머무는 것까지 든다)를 찾는다.
//   때 = 그 스텝 − 탭 (s) · 닿는 거리 = (그때 칼끝 − p0) · f0 (m — 몸이 간 거리 + 팔 뻗음) · 뗌 = 탭부터 런지 발(kind 'req')이 뜰 때까지 (s · 안 뜨면 없음).
//  안 넘어진 탭만(창 안에 넘어지지 않고 창이 판 안에 다 들고 다 뻗은 탭) · 가운데값. ext = 그때 칼끝 − 그때 골반 (팔 뻗음만) · top = 뻗은 채 머무는 동안(K.hold 끝까지) 칼끝이 p0 에서 가장 멀리 간 거리.
//  node reach.mjs --root=<칸> --weapon=rapier [--variants=0-31] [--secs=10] [--period=1.6] [--stick=0,1] [--ai] [--rows]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const THREE = await import('three');
const DT = H.DT, weapon = String(args.weapon ?? 'rapier'), secs = +(args.secs ?? 10), period = +(args.period ?? 1.6);
const [sx, sy] = String(args.stick ?? '0,1').split(',').map(Number);
const [v0, v1] = String(args.variants ?? '0-31').split('-').map(Number);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? +((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(3) : null; };
const taps = [], tip = new THREE.Vector3();
let falls = 0, runs = 0;
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
  const P = G.player, R = rng(1000 + v * 7919);
  for (const { rb } of G.enemy.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 60, y: t.y, z: t.z }, true); }
  if (args.ai) P.aiControlled = true; else P.humanInput = true;
  const settle = Math.round((2.0 + 0.11 * v) / DT);
  for (let i = 0; i < settle; i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const ph = 1.2 + 0.6 * R(), n = Math.round(secs / DT);
  let fell = false, lowFor = 0, tiltFor = 0, k = -1, cur = null;
  const was = { F: true, B: true }, mine = [];
  for (let i = 0; i < n && !fell; i++) {
    const t = i * DT;
    P.move.set(sx, sy); P.stickX = sx; P.stickY = sy; P.runReach = 0;
    if (t >= ph && Math.floor((t - ph) / period) > k) {
      k = Math.floor((t - ph) / period);
      if (cur) cur.done = true;
      const pp = P.bodies.pelvis.translation(), fw = P.forward();
      cur = { v, k, t0: t, px: pp.x, pz: pp.z, fx: fw.x, fz: fw.z, ext: null, top: null, tExt: null, reach: null, lift: null, done: false, ok: !!P.skill.thrust() };
      mine.push(cur);
    }
    G.step();
    const pp = P.bodies.pelvis.translation(), L = P.gait.legs;
    if (cur) {
      P.bladePoint(1, tip);
      const e = (tip.x - pp.x) * cur.fx + (tip.z - pp.z) * cur.fz;
      const tp = P.skill.tap;
      if (tp && tp.K && cur.tExt != null && tp.t < tp.K.aim + tp.K.extend + tp.K.hold) cur.top = Math.max(cur.top, (tip.x - cur.px) * cur.fx + (tip.z - cur.pz) * cur.fz); // 뻗은 채 머무는 동안(K.hold) 몸이 더 실어 간 것까지
      if (cur.tExt == null && tp && tp.K && tp.t >= tp.K.aim + tp.K.extend) { cur.tExt = t + DT - cur.t0; cur.ext = e; cur.reach = cur.top = (tip.x - cur.px) * cur.fx + (tip.z - cur.pz) * cur.fz; }
      for (const key of ['F', 'B']) if (!L[key].stance && was[key] && L[key].kind === 'req' && cur.lift == null) cur.lift = t + DT - cur.t0;
    }
    was.F = L.F.stance; was.B = L.B.stance;
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25) fell = true;
    if (cur && !cur.done && t + DT - cur.t0 >= period) cur.done = true;
  }
  runs++; if (fell) falls++;
  for (const r of mine) if (r.done && r.ok && r.tExt != null && r.t0 + period <= secs && !(fell && r === cur)) taps.push(r);
  try { G.world.free(); } catch { /* */ }
}
if (args.rows) for (const r of taps) console.log([r.v, r.k, r.tExt.toFixed(3), r.reach.toFixed(3), r.ext.toFixed(3), r.lift == null ? '-' : r.lift.toFixed(3)].join('\t'));
const st = taps.filter((r) => r.lift != null);
console.log(JSON.stringify({ weapon, period, ai: !!args.ai, runs, falls, taps: taps.length, tExtMed: med(taps.map((r) => r.tExt)), reachMed: med(taps.map((r) => r.reach)), topMed: med(taps.map((r) => r.top)), extMed: med(taps.map((r) => r.ext)), stepped: taps.length ? +(st.length / taps.length).toFixed(3) : null, liftMed: med(st.map((r) => r.lift)), reachStepped: med(st.map((r) => r.reach)), reachNoStep: med(taps.filter((r) => r.lift == null).map((r) => r.reach)), tExtStepped: med(st.map((r) => r.tExt)) }));
