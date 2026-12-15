// first_probe.mjs (r84 · 재기만) — r78/first_split.mjs 를 본떠 줄인 것: 첫 발 뜨는 때 · 0.2 / 0.4 s 끊어 민 거리(열 번 평균) · 걷다 놓은 뒤 흘러간 거리 · '선 몸'(걸러진 골반 빠르기 < 0.3)이 되는 때 · 디딘 발 미끄럼
//  node first_probe.mjs <칸 뿌리> <무기>   (도움 값은 환경 변수 R84_* — 칸의 src/config.js AID 가 읽음) → JSON 한 줄
//  발 미끄럼 slip = 디딘 발(디딘 뒤 0.1 s 넘음 · 걸음 장치의 stance)의 발 토막 수평 움직임 합(m) — 구간마다
const root = process.argv[2], w = process.argv[3] ?? 'longsword';
const { AID, GAIT } = await import(`${root}/src/config.js`);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const mk = () => { const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } }); G.ai.update = () => {}; return G; };
const r3 = (x) => (x == null ? null : +x.toFixed(3));
const slipper = (P) => { const prev = {}; let s = 0; return { tick() { for (const k of ['F', 'B']) { const l = P.gait.legs?.[k]; const b = P.bodies['foot' + k]; if (!l || !b) continue; const t = b.translation(); if (l.stance && l.tLand > 0.1) { if (prev[k]) s += Math.hypot(t.x - prev[k].x, t.z - prev[k].z); prev[k] = { x: t.x, z: t.z }; } else prev[k] = null; } }, get v() { return s; } }; };
const out = { w, aid: { brakeMax: AID.brakeMax, brakeK: AID.brakeK, brakeLead: AID.brakeLead, goMax: AID.goMax, goK: AID.goK, goGoal: AID.goGoal, goT: AID.goT }, goAccel: GAIT.goAccel };
{ const G = mk(), P = G.player, g = P.gait; let T0 = Infinity, calm = 0;
  G.before = () => { const y = G.t >= T0 ? 1 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  let p0 = null, f0 = null, walkAt = null, lift = null, tFwd = null, run = 0; const dAt = {}; const sl = slipper(P);
  while (G.t < T0 + 0.9) { G.step();
    if (T0 === Infinity) { const v = P.bodies.pelvis.linvel(); calm = g.legs?.F?.stance && g.legs?.B?.stance && Math.hypot(v.x, v.z) < 0.03 ? calm + 1 / 120 : 0; if ((G.t >= 2.5 && calm >= 0.5) || G.t >= 8) T0 = G.t; continue; }
    const t = G.t - T0, c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel(); sl.tick();
    if (!p0) { p0 = { x: c.x, z: c.z }; const f = P.forward(); f0 = { x: f.x, z: f.z }; }
    const d = (c.x - p0.x) * f0.x + (c.z - p0.z) * f0.z, vf = v.x * f0.x + v.z * f0.z;
    const sw = ['F', 'B'].filter((k) => g.legs?.[k] && !g.legs[k].stance);
    if (walkAt == null && g.walking) walkAt = t; if (lift == null && sw.length) lift = t;
    if (vf > 0.1) { run += 1 / 120; if (tFwd == null && run >= 0.1) tFwd = t - run; } else run = 0;
    for (const q of [0.2, 0.4, 0.6]) if (dAt[q] == null && t >= q) dAt[q] = d; }
  Object.assign(out, { walkAt: r3(walkAt), liftAt: r3(lift), tFwd: r3(tFwd), d20: r3(dAt[0.2]), d40: r3(dAt[0.4]), d60: r3(dAt[0.6]), slipStart: r3(sl.v), startFell: P.state !== 'stand' }); G.world.free(); }
out.pulse = {}; out.pulseSlip = {}; out.pulseFell = false;
for (const on of [0.2, 0.4]) { const G = mk(), P = G.player, off = 0.65, T0 = 2.5; const gains = []; const sl = slipper(P);
  const pos = () => { const t = P.bodies.pelvis.translation(), f = P.forward(); return t.x * f.x + t.z * f.z; }; let p0 = null, k = -1;
  G.before = () => { const t = G.t - T0; const ph = t < 0 ? -1 : Math.floor(t / (on + off)); const inOn = t >= 0 && t - ph * (on + off) < on; const y = inOn && ph < 10 ? 1 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
    if (ph !== k && ph >= 0) { if (p0 != null) gains.push(pos() - p0); p0 = pos(); k = ph; } };
  while (G.t < T0 + 10.5 * (on + off)) { G.step(); if (G.t >= T0) sl.tick(); if (P.state !== 'stand') out.pulseFell = true; }
  out.pulse[on] = r3(gains.slice(0, 10).reduce((x, y) => x + y, 0) / Math.max(1, Math.min(10, gains.length))); out.pulseSlip[on] = r3(sl.v / 10); G.world.free(); }
// 걷다 놓기: 여덟 자리(놓는 때를 0.07 s 씩 옮김 — r78/stop_settle.mjs 와 같은 자리) 평균 · 가장 큰 값
{ const ds = [], f30 = [], stops = [], slips = []; let fell = 0;
  for (let i = 0; i < 8; i++) { const G = mk(), P = G.player, g = P.gait, T0 = 2.5, T1 = T0 + 2.5 + i * 0.07; const sl = slipper(P);
    G.before = () => { const y = G.t >= T0 && G.t < T1 ? 1 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
    let p1 = null, f1 = null, first30 = null, slow = 0, tStop = null, d = 0, dead = false;
    while (G.t < T1 + 3.0) { G.step(); if (P.state !== 'stand') { dead = true; break; } if (G.t < T1) continue; sl.tick();
      const c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel(), t = G.t - T1;
      if (!p1) { p1 = { x: c.x, z: c.z }; const f = P.forward(); f1 = { x: f.x, z: f.z }; }
      d = (c.x - p1.x) * f1.x + (c.z - p1.z) * f1.z; const vp = v.x * f1.x + v.z * f1.z, vf = Math.hypot(g.vf.x, g.vf.z);
      if (first30 == null && vf < 0.3) first30 = t; if (tStop == null) { slow = vp < 0.1 ? slow + 1 / 120 : 0; if (slow >= 0.2) tStop = t - slow; } }
    if (dead) fell++; else { ds.push(d); f30.push(first30 ?? 3); stops.push(tStop ?? 3); slips.push(sl.v); } G.world.free(); }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  Object.assign(out, { coastN: 8, coastFell: fell, coast30: r3(avg(ds)), coastMax: r3(Math.max(...ds)), first30: r3(avg(f30)), first30Max: r3(Math.max(...f30)), stopS: r3(avg(stops)), coastSlip: r3(avg(slips)) }); }
console.log(JSON.stringify(out));
