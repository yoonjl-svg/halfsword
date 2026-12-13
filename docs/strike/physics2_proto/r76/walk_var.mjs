// walk_var.mjs — walk_in64 와 같은 장면에서 일본 걸음 값(schools.js JAPANESE_GAIT)을 이 프로세스 안에서만 바꿔 봄 — 어느 값이 넘어짐을 가르나 (재기만 · 게임 값은 안 건드림)
//  node walk_var.mjs <뿌리> <무기> <스틱들> <판 수> <이름> <JSON 값들>
const root = process.argv[2], w = process.argv[3] ?? 'uchigatana';
const sticks = (process.argv[4] ?? '0.3,0.45,0.6').split(',').map(Number);
const N = +(process.argv[5] ?? 64), inAt = 1.6;
const fsx = await import('node:fs');
const VV = JSON.parse(fsx.readFileSync(new URL('./variants.json', import.meta.url), 'utf8'));
const [vname, vset0] = VV[process.argv[6]] ?? ['그대로', {}];
let vset = vset0;
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const SC = await import(`${root}/src/schools.js`);
if (vset === 'CHINESE') { const keep = { byFrame: SC.JAPANESE_GAIT.byFrame }; for (const k of Object.keys(SC.JAPANESE_GAIT)) delete SC.JAPANESE_GAIT[k]; Object.assign(SC.JAPANESE_GAIT, SC.CHINESE_GAIT, keep); vset = { all: 'CHINESE_GAIT' }; } else for (const [k, v] of Object.entries(vset)) { if (v === null) delete SC.JAPANESE_GAIT[k]; else SC.JAPANESE_GAIT[k] = v; }
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
for (const stick of sticks) {
  const rows = [];
  for (let i = 0; i < N; i++) {
    const gap = +(4.5 + 0.03 * i).toFixed(2);
    const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
    const P = G.player, D = G.enemy; G.ai.update = () => {}; D.applyWound = () => {};
    let fell = null, tIn = null, d0 = null, stall = 0, lastD = 9, lastT = 0;
    const dur = 4 + (gap - inAt) / (0.25 * stick / 0.3); // 넉넉히: 스틱 0.3 에서 0.25 m/s 로 좁힌다고 쳐도 드는 시간 + 4 s
    G.before = () => {
      D.handOffset.set(0, -0.5); const sk = D.skill; for (const k of ['prev', 'aim', 'aimRaw', 'anchor']) sk[k]?.set(0, -0.5); for (const k of ['aimVel', 'vel', 'follow']) sk[k]?.set(0, 0);
      const y = G.t > 1.5 && tIn == null ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
    };
    while (G.t < dur && tIn == null && fell == null) {
      G.step(); const d = P.foeDistance(); if (d0 == null) d0 = d;
      if (d < inAt) tIn = G.t; else if (P.state !== 'stand') fell = G.t;
      if (G.t - lastT >= 1) { if (G.t > 3 && lastD - d < 0.1) stall++; lastD = d; lastT = G.t; }
    }
    rows.push({ gap, d0, tIn, fell, stall, dFell: fell != null ? +P.foeDistance().toFixed(2) : null });
    G.world.free();
  }
  const ok = rows.filter((r) => r.tIn != null), fl = rows.filter((r) => r.fell != null), late = rows.filter((r) => r.tIn == null && r.fell == null);
  console.log(JSON.stringify({ variant: vname, set: vset, weapon: w, stick, n: rows.length, in: ok.length, fell: fl.length, late: late.length, stalled: rows.filter((r) => r.stall >= 2).length, closeMps: +(med(ok.map((r) => (r.d0 - inAt) / (r.tIn - 2))) ?? 0).toFixed(2), fellAtS: fl.map((r) => +r.fell.toFixed(1)), fellAtM: fl.map((r) => r.dFell), fellGaps: fl.map((r) => r.gap) }));
}
