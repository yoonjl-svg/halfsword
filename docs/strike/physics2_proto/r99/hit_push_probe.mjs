// r99 맞은 몸의 밀림 탐침 (재기만 · 12/17 감사 쉰여덟째 3 ㉡). 선 몸 · 걷는 몸의 가슴을 한 번 치고(밖 충격 J N·s) 밀려난 거리 · 비틀거린 시간 · 넘어짐을 잼.
//  node hit_push_probe.mjs --root=<칸> [--weapons=longsword,rapier,zweihander] [--variants=0-15] [--js=20,40,60] [--dirs=0,1.5708,3.1416] [--walk=0,1] [--json=<파일>]
//   --dirs : 미는 쪽(rad · 몸 앞 기준) 0 = 앞으로 밂(뒤에서 맞음) · π/2 = 옆으로 · π = 뒤로 밂(앞에서 맞음)   --walk : 0 = 선 몸 · 1 = 앞으로 걷던 몸(스틱 끝까지 1.2 s 뒤에 침 · 친 뒤에도 스틱 그대로 0.3 s · 그 뒤 놓음)
//  재는 것(판마다): 넘어짐(상태가 stand 아님 · 골반 0.5 m 밑 0.25 s · 가슴 60° 넘게 0.25 s — run_probe 와 같은 규칙) · 밀려난 거리(친 때부터 골반이 간 길 · 가라앉을 때까지) ·
//   비틀거린 시간(친 때부터 골반 수평 빠르기가 0.15 m/s 밑으로 0.3 s 머문 첫 때까지) · 골반 최고 빠르기 · 친 뒤 디딘 걸음 수 · 달아남 제동이 걸린 시간(도움 기록 aidRec.runBrake 가 있는 칸만)
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT;
const weapons = String(args.weapons ?? 'longsword,rapier,zweihander').split(',');
const vr = String(args.variants ?? '0-15').split('-').map(Number);
const JS = String(args.js ?? '20,40,60').split(',').map(Number), DIRS = String(args.dirs ?? '0,1.5708,3.1416').split(',').map(Number), WALK = String(args.walk ?? '0,1').split(',').map(Number);
const f = (x, d = 2) => (x == null || Number.isNaN(x) ? '-' : (+x).toFixed(d));
const med = (a) => { const s = a.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
function hitChest(P, J, ang) {
  const q = P.bodies.pelvis.rotation();
  const fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y);
  const l = Math.hypot(fx, fz) || 1, ax = fx / l, az = fz / l, c = Math.cos(ang), s = Math.sin(ang);
  P.bodies.chest.applyImpulse({ x: (ax * c - az * s) * J, y: 0, z: (az * c + ax * s) * J }, true);
}
const stickTo = (P, x, y) => { P.move.set(x, y); P.stickX = x; P.stickY = y; P.runReach = 0; };
function one(weapon, variant, J, ang, walk) {
  const G = H.newRound({ walls: false, weapon, weapon2: 'longsword', seed: 100 + variant, onFighter(fz) { if (fz.index === 0) fz.humanInput = true; } });
  G.park();
  const P = G.player;
  const settle = Math.round((2.0 + 0.11 * variant) / DT);
  for (let i = 0; i < settle; i++) { stickTo(P, 0, 0); G.step(); }
  if (walk) for (let i = 0; i < Math.round(1.2 / DT); i++) { stickTo(P, 0, 1); G.step(); }
  let fell = false, tFall = null, lowFor = 0, tiltFor = 0, path = 0, vTop = 0, calm = 0, tCalm = null, steps = 0, brakeT = 0;
  const prevSt = {}; let prevP = P.bodies.pelvis.translation(); prevP = { x: prevP.x, z: prevP.z }; const p0 = { ...prevP };
  hitChest(P, J, ang);
  const n = Math.round(4.0 / DT);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    stickTo(P, 0, walk && t < 0.3 ? 1 : 0);
    G.step();
    const pv = P.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation(), vh = Math.hypot(pv.x, pv.z);
    if (tCalm == null) path += Math.hypot(pp.x - prevP.x, pp.z - prevP.z);
    prevP = { x: pp.x, z: pp.z }; vTop = Math.max(vTop, vh);
    for (const k of ['F', 'B']) { const l = P.gait?.legs?.[k]; if (!l) continue; if (l.stance && prevSt[k] === false) steps++; prevSt[k] = !!l.stance; }
    if (P.aidRec?.runBrake && (P.aidRec.runBrake.step ?? P.aidRec.runBrake.t ?? null) != null) { /* 이름표 꼴이 칸마다 달라 아래에서 따로 셈 */ }
    if (P.offBalance > 0.35 && P.state === 'stand') brakeT += DT; // (달아남 제동이 걸릴 수 있는 시간 — 균형 잃음 0.35 넘는 동안 · 두 칸에서 같은 셈)
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = P.tiltDeg() > 60 ? tiltFor + DT : 0;
    if (!fell && (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25)) { fell = true; tFall = +t.toFixed(2); break; }
    if (tCalm == null) { calm = vh < 0.15 ? calm + DT : 0; if (calm >= 0.3) tCalm = +(t - 0.3).toFixed(2); }
  }
  const pe = P.bodies.pelvis.translation();
  const out = { weapon, variant, J, ang: +ang.toFixed(2), walk, fell, tFall, path: +path.toFixed(3), net: +Math.hypot(pe.x - p0.x, pe.z - p0.z).toFixed(3), tCalm, vTop: +vTop.toFixed(2), steps, offT: +brakeT.toFixed(2) };
  try { G.world.free(); } catch { /* */ }
  return out;
}
const all = [];
console.log(`r99 맞은 몸의 밀림 · ${ROOT.split('/').slice(-2).join('/')} · 무기 ${weapons.join(',')} · 판 ${vr[0]}-${vr[1]}`);
for (const walk of WALK) for (const J of JS) for (const ang of DIRS) for (const w of weapons) {
  const rows = [];
  for (let v = vr[0]; v <= vr[1]; v++) { const r = one(w, v, J, ang, walk); rows.push(r); all.push(r); }
  const ok = rows.filter((r) => !r.fell);
  console.log(`■ ${walk ? '걷던 몸' : '선 몸'} · ${J} N·s · ${ang < 0.1 ? '앞으로 밂' : ang < 2 ? '옆으로 밂' : '뒤로 밂'} · ${w}: 넘어짐 ${rows.filter((r) => r.fell).length} / ${rows.length} · 밀려난 거리(안 넘어진 ${ok.length}) ${f(med(ok.map((r) => r.path)))} m · 비틀거린 시간 ${f(med(ok.map((r) => r.tCalm)))} s (안 가라앉음 ${ok.filter((r) => r.tCalm == null).length}) · 골반 최고 ${f(med(rows.map((r) => r.vTop)))} m/s · 걸음 ${f(med(ok.map((r) => r.steps)), 0)} · 균형 잃음 0.35 넘은 시간 ${f(med(rows.map((r) => r.offT)))} s`);
}
if (args.json) writeFileSync(String(args.json), JSON.stringify(all));
