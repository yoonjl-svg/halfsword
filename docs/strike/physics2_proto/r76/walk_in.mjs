// walk_in.mjs — 사람 몸이 가만히 선 상대에게 걸어 들어감: 세운 거리 · 스틱을 조금씩 바꾼 여러 판에서 '닿는 거리에 들기 앞에 넘어진 몫 · 든 때' (재기만)
//  node walk_in.mjs <뿌리> <무기들> <스틱들> [상대 칼: low|hold|free] [끝 s] [들 거리]
const root = process.argv[2];
const weapons = (process.argv[3] ?? 'uchigatana').split(',');
const sticks = (process.argv[4] ?? '0.45').split(',').map(Number);
const mode = process.argv[5] ?? 'hold';
const dur = +(process.argv[6] ?? 16), inAt = +(process.argv[7] ?? 1.6);
const GAPS = [5.0, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.0, 6.1];
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
for (const w of weapons) for (const stick of sticks) {
  const rows = [];
  for (const gap of GAPS) {
    const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
    const P = G.player, D = G.enemy; G.ai.update = () => {}; D.applyWound = () => {};
    let fell = null, tIn = null, d0 = null, stall = 0, lastD = 9, lastT = 0;
    G.before = () => {
      if (mode !== 'free') { D.handOffset.set(0, -0.5); if (mode === 'hold') { const sk = D.skill; for (const k of ['prev', 'aim', 'aimRaw', 'anchor']) sk[k]?.set(0, -0.5); for (const k of ['aimVel', 'vel', 'follow']) sk[k]?.set(0, 0); } }
      const y = G.t > 1.5 && tIn == null ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y;
    };
    while (G.t < dur && tIn == null) {
      G.step(); const d = P.foeDistance(); if (d0 == null) d0 = d;
      if (d < inAt) tIn = G.t;
      if (fell == null && P.state !== 'stand') fell = G.t;
      if (G.t - lastT >= 1) { if (G.t > 3 && lastD - d < 0.1) stall++; lastD = d; lastT = G.t; } // 1 s 에 0.1 m 도 못 좁힌 초
    }
    rows.push({ gap, d0, tIn, fell, stall });
    G.world.free();
  }
  const inN = rows.filter((r) => r.tIn != null && r.fell == null).length, fellN = rows.filter((r) => r.fell != null).length, late = rows.filter((r) => r.tIn == null && r.fell == null).length;
  const spd = rows.filter((r) => r.tIn != null && r.fell == null).map((r) => (r.d0 - inAt) / (r.tIn - 2));
  console.log(`${w} · 스틱 ${stick} · 상대 칼 ${mode}: ${rows.length} 판 — 서서 듦 ${inN} · 들기 앞에 넘어짐 ${fellN} · ${dur} s 안에 못 듦 ${late} · 멈칫한 초(판마다) ${rows.map((r) => r.stall).join(' ')} · 좁히는 빠르기 가운데 ${med(spd)?.toFixed(2) ?? '-'} m/s`);
}
