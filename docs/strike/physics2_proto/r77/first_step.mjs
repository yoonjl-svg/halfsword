// first_step.mjs — 선 자리에서 스틱을 앞으로 민 뒤 처음 0.6 s: 골반 앞 빠르기 · 간 거리 · 발이 뜬 때 (재기만): node first_step.mjs <뿌리> <무기> [스틱=0.75]
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? 0.75);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const G = newRound({ walls: false, seed: 1, weapon: w, weapon2: 'longsword', gap: 14, AIClass: AI, persona: { proficiency: 4 } });
const P = G.player; G.ai.update = () => {}; const T0 = 3;
G.before = () => { const y = G.t >= T0 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
const g = P.gait; let p0 = null; const rows = []; let lift = null, land = null, walkAt = null;
while (G.t < T0 + 0.75) {
  G.step(); if (G.t < T0) continue;
  const t = G.t - T0, f = P.forward(), c = P.bodies.pelvis.translation(), v = P.bodies.pelvis.linvel();
  if (!p0) p0 = { x: c.x, z: c.z };
  const sw = ['F', 'B'].filter((k) => g.legs?.[k] && !g.legs[k].stance);
  if (lift == null && sw.length) lift = { t, leg: sw[0] };
  if (lift != null && land == null && !sw.length) land = t;
  if (walkAt == null && g.walking) walkAt = t;
  if (Math.round(t * 120) % 6 === 0) rows.push(`${t.toFixed(2)}:v${(v.x * f.x + v.z * f.z).toFixed(2)}:d${(((c.x - p0.x) * f.x + (c.z - p0.z) * f.z)).toFixed(3)}:sF${(g.speedF ?? 0).toFixed(2)}:${g.walking ? "W" : "i"}${sw.join("") || "="}`);
}
console.log(`${root.split('/').pop()} · ${w} · 스틱 ${stick}: 걷기로 바뀐 때 ${walkAt?.toFixed(2)} s · 첫 발이 뜬 때 ${lift?.t.toFixed(2)} s(${lift?.leg}) · 디딘 때 ${land?.toFixed(2)} s`);
console.log('  ' + rows.join(' '));
