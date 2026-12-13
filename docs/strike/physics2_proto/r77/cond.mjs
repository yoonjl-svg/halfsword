// cond.mjs — 기본 / 후보 칸에서 여러 조건으로 천천히 걷기: 넘어짐 · 못 듦 · 든 때
//  node cond.mjs <root> <mode> <weapon> <N> [seed=1] [prof=-] [arg]
const [root, mode, w = 'uchigatana', Ns = '16', seedS = '1', profS = '-', arg = ''] = process.argv.slice(2);
const N = +Ns, seed0 = +seedS, inAt = 1.6;
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const { profBody } = await import(`${root}/src/prof_body.js`);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; };
// mode: stick(t) => [x, y]; approach = stop at d<inAt; gap range; duration
const M = {
  diag: { gap: [4.5, 6.3], st: () => [0.2, 0.3], dur: 20 },
  diagR: { gap: [4.5, 6.3], st: () => [-0.25, 0.25], dur: 20 },
  arc: { gap: [4.5, 6.3], st: (t) => [0.3 * Math.sin(t * 0.9), 0.3], dur: 20 },
  circle: { gap: [2.4, 3.4], st: () => [+arg || 0.35, 0], dur: 14, noArrive: true },
  circleIn: { gap: [2.4, 3.4], st: () => [+arg || 0.35, 0.1], dur: 14, noArrive: true },
  back: { gap: [1.9, 3.0], st: () => [0, -(+arg || 0.3)], dur: 12, noArrive: true },
  stopgo: { gap: [3.8, 5.0], st: (t) => [0, (t % 1.5) < 1 ? 0.3 : 0], dur: 20 },
  stopgo2: { gap: [3.82, 5.02], st: (t) => { const on = +arg || 1; return [0, (t % (on + 0.5)) < on ? 0.3 : 0]; }, dur: 20 },
  ramp: { gap: [3.8, 5.0], st: (t) => { const p = (t % 3) / 3; return [0, 0.2 + 0.3 * (p < 0.5 ? 2 * p : 2 - 2 * p)]; }, dur: 20 },
  tiny: { gap: [3.8, 4.8], st: () => [0, +arg], dur: 20 },
  straight: { gap: [4.5, 6.3], st: () => [0, +arg || 0.3], dur: 20 },
  live: { gap: [4.5, 6.3], st: () => [0, 0.3], dur: 16, live: true },
  foeBack: { gap: [3.6, 4.6], st: () => [0, 0.3], dur: 20, foeMove: -(+arg || 0.3) },
  foeFwd: { gap: [4.5, 6.3], st: () => [0, 0.3], dur: 14, foeMove: +arg || 0.2 },
}[mode];
const rows = [];
for (let i = 0; i < N; i++) {
  const gap = +(M.gap[0] + (M.gap[1] - M.gap[0]) * i / Math.max(1, N - 1)).toFixed(2);
  const seed = seed0 + (seed0 > 1 ? i : 0);
  const G = newRound({ walls: true, seed, weapon: w, weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
  const P = G.player, D = G.enemy; D.applyWound = () => {};
  if (profS !== '-') { const b = profBody(+profS); P.strength = b.strength; P.vitality = b.vitality; }
  if (!M.live) G.ai.update = () => {}; else P.applyWound = () => {};
  let fell = null, tIn = null, d0 = null, dMin = 9, dMax = 0;
  G.before = () => {
    if (!M.live) {
      D.handOffset.set(0, -0.5); const sk = D.skill; for (const k of ['prev', 'aim', 'aimRaw', 'anchor']) sk[k]?.set(0, -0.5); for (const k of ['aimVel', 'vel', 'follow']) sk[k]?.set(0, 0);
      D.move.set(0, M.foeMove && G.t > 1.5 ? M.foeMove : 0);
    }
    const go = G.t > 1.5 && tIn == null; const [x, y] = go ? M.st(G.t - 1.5) : [0, 0];
    P.move.set(x, y); P.stickX = x; P.stickY = y;
  };
  while (G.t < M.dur && fell == null && (M.noArrive || tIn == null)) {
    G.step(); const d = P.foeDistance(); if (d0 == null) d0 = d; if (G.t > 1.5) { dMin = Math.min(dMin, d); dMax = Math.max(dMax, d); }
    if (P.state !== 'stand') fell = G.t; else if (!M.noArrive && d < inAt) tIn = G.t;
  }
  rows.push({ gap, seed, tIn, fell, dF: fell != null ? +P.foeDistance().toFixed(2) : null, dEnd: +P.foeDistance().toFixed(2), dMin: +dMin.toFixed(2), dMax: +dMax.toFixed(2), st: P.state });
  G.world.free();
}
const ok = rows.filter((r) => r.tIn != null), fl = rows.filter((r) => r.fell != null), late = rows.filter((r) => r.tIn == null && r.fell == null);
console.log(JSON.stringify({ cell: root.split('/').pop(), mode, arg, w, seed: seed0, prof: profS, n: N, in: ok.length, fell: fl.length, late: M.noArrive ? '-' : late.length, tInMed: med(ok.map((r) => r.tIn)), fellAt: fl.map((r) => `${r.gap}@${r.fell.toFixed(1)}s/${r.dF}m/${r.st}`), lateGaps: M.noArrive ? [] : late.map((r) => `${r.gap}:${r.dEnd}`), dRange: M.noArrive ? [med(rows.map((r) => r.dMin)), med(rows.map((r) => r.dMax))] : undefined }));
