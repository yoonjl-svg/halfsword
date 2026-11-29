// speed.mjs — 끝 빠르기 재기 (r57 feet · 재기만). 사람 몸(humanInput) 하나 · 빈 평지 · 상대 치움 · 스틱 끝까지.
//  node speed.mjs --root=<나무> --scene=walk|run|back|side --weapon=longsword --variants=0-7 [--secs=8]
//  판마다: 넘어짐 · 뒤 절반(secs/2 ~ secs) 평균 빠르기(무게중심 · 시킨 쪽 몫) · 걸음 길이 · 박자(디딤/s) · 관절 한도에 닿은 스텝 몫(엉덩이 · 무릎 · 발목, 뒤 절반) · 뛴 몫
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT;
const scene = String(args.scene ?? 'walk'), weapon = String(args.weapon ?? 'longsword'), secs = +(args.secs ?? 8);
const [v0, v1] = String(args.variants ?? '0-7').split('-').map(Number);
const DIR = { walk: [0, 1], run: [0, 1], back: [0, -1], side: [1, 0] }[scene];
const fwdOf = (P) => { const q = P.bodies.pelvis.rotation(); const fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y), l = Math.hypot(fx, fz) || 1; return { x: fx / l, z: fz / l }; };
function hitChest(P, J, ang) { const f = fwdOf(P), c = Math.cos(ang), s = Math.sin(ang); P.bodies.chest.applyImpulse({ x: (f.x * c - f.z * s) * J, y: 0, z: (f.z * c + f.x * s) * J }, true); }
const out = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, weapon2: 'longsword', seed: 100 + v, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.park();
  const P = G.player;
  const settle = Math.round((2.0 + 0.11 * v) / DT), nudgeAt = settle - Math.round(0.5 / DT);
  const stick = (x, y, r) => { P.move.set(x, y); P.stickX = x; P.stickY = y; P.runReach = r; };
  for (let i = 0; i < settle; i++) { stick(0, 0, 0); if (i === nudgeAt) hitChest(P, 6, v * 2.39996); G.step(); }
  if (P.stamina) P.stamina.value = 100;
  const f0 = fwdOf(P), rt = { x: -f0.z, z: f0.x }; // 시작 때 몸 앞 · 오른쪽 (몸은 상대 쪽을 봄)
  const dir = { x: f0.x * DIR[1] + rt.x * DIR[0], z: f0.z * DIR[1] + rt.z * DIR[0] };
  const n = Math.round(secs / DT), half = Math.round(n / 2);
  let rOn = null, rvs = 0, rvn = 0, fell = false, tFall = null, lowFor = 0, tiltFor = 0, vs = 0, vn = 0, td = 0, sSum = 0, sN = 0, runN = 0, last = null, top = 0;
  const prev = { F: true, B: true }; const slips = []; const ph = { F: null, B: null };
  for (let i = 0; i < n; i++) {
    if (i === half) P.legDrive?.resetStats?.();
    stick(DIR[0], DIR[1], scene === 'run' ? 1 : 0);
    G.step();
    const cv = P.comVel ?? P.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation(), g = P.gait;
    const vd = cv.x * dir.x + cv.z * dir.z;
    if (i >= half) { vs += vd; vn++; if (P.run?.on) runN++; }
    top = Math.max(top, vd);
    if (P.run?.on) { if (rOn == null) rOn = i; if ((i - rOn) * DT > 1.5) { rvs += vd; rvn++; } } else if (rOn != null && rvn) rOn = Infinity;
    for (const k of ['F', 'B']) { const l = g?.legs?.[k]; if (!l) continue; if (l.stance) { const fp = P.bodies[l.foot].translation(); (ph[k] ||= []).push([fp.x, fp.z]); } else if (ph[k]) { const a = ph[k]; ph[k] = null; const T = a.length; const i0 = Math.round(0.05 / DT); const i1 = Math.floor(T * 0.6); if (i >= half && i1 > i0 + 2) slips.push(Math.hypot(a[i1][0] - a[i0][0], a[i1][1] - a[i0][1]) / ((i1 - i0) * DT)); } if (l.stance && !prev[k] && i >= half) { td++; if (last) { sSum += Math.abs((l.plant.x - last.x) * dir.x + (l.plant.z - last.z) * dir.z); sN++; } last = { x: l.plant.x, z: l.plant.z }; } prev[k] = l.stance; }
    const tl = P.tiltDeg();
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = tl > 60 ? tiltFor + DT : 0;
    if (!fell && (P.state !== 'stand' || lowFor > 0.25 || tiltFor > 0.25)) { fell = true; tFall = +(i * DT).toFixed(2); break; }
  }
  const sm = P.legDrive?.summary?.() ?? {};
  const sat = (j) => +(100 * Math.max(sm[j + 'F']?.satShare ?? 0, sm[j + 'B']?.satShare ?? 0)).toFixed(1);
  slips.sort((a, b) => a - b); const sq = (q) => slips.length ? +slips[Math.floor(q * (slips.length - 1))].toFixed(3) : null;
  const r = { v, slip50: sq(0.5), slip95: sq(0.95), slipOver: slips.length ? +(slips.filter((x) => x > 0.15).length / slips.length).toFixed(3) : null, fell, tFall, vMean: vn ? +(vs / vn).toFixed(2) : null, vTop: +top.toFixed(2), stride: sN ? +(sSum / sN).toFixed(2) : null, cad: vn ? +(td / (vn * DT)).toFixed(2) : null, hip: sat('hip'), knee: sat('knee'), ankle: sat('ankle'), run: vn ? +(runN / vn).toFixed(2) : 0, vRun: rvn ? +(rvs / rvn).toFixed(2) : null, runSecs: +(rvn * DT).toFixed(2) };
  out.push(r);
  try { G.world.free(); } catch { /* */ }
}
const ok = out.filter((r) => !r.fell), avg = (k) => (ok.length ? +(ok.reduce((a, r) => a + (r[k] ?? 0), 0) / ok.length).toFixed(2) : null);
console.log(JSON.stringify({ root: ROOT, scene, weapon, falls: out.length - ok.length, n: out.length, vMean: avg('vMean'), vTop: avg('vTop'), stride: avg('stride'), cad: avg('cad'), hip: avg('hip'), slip50: avg('slip50'), slip95: avg('slip95'), slipOver: avg('slipOver'), knee: avg('knee'), ankle: avg('ankle'), run: avg('run'), vRun: avg('vRun'), runSecs: avg('runSecs'), per: out }));
