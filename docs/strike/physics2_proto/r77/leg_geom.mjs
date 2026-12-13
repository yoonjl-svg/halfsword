// leg_geom.mjs — 다리 길이와 걷는 자세의 엉덩이 높이로 '딛은 발이 엉덩이에서 수평으로 닿을 수 있는 가장 먼 거리'를 셈 (재기만): node leg_geom.mjs <뿌리> <무기들>
const root = process.argv[2];
const { newRound, AI, CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
for (const w of (process.argv[3] ?? 'uchigatana,qinggang,longsword,rapier,zweihander,monohoshizao').split(',')) {
  const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', gap: 6, AIClass: AI, persona: { proficiency: 4 } });
  const P = G.player; G.ai.update = () => {};
  G.before = () => { const y = G.t > 1.5 ? 0.45 : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  const g = P.gait, D = P.legDrive; let hSum = 0, n = 0, maxH = 0, hStand = null;
  while (G.t < 6) { G.step(); if (G.t > 1 && G.t < 1.4) hStand = D.legs.F.ph?.y ?? null; if (G.t > 3) { for (const k of ['F', 'B']) { const L = D.legs[k]; if (!L.ph || !L.pa) continue; const hip = L.ph, an = L.pa; hSum += hip.y - an.y; n++; maxH = Math.max(maxH, Math.hypot(hip.x - an.x, hip.z - an.z)); } } }
  const Lmax = D.legMax, h = hSum / n; const reach = Math.sqrt(Math.max(0, Lmax * Lmax - h * h));
  console.log(`${w}: 다리 길이(넓적다리 + 정강이) ${Lmax.toFixed(3)} m · 걷는 동안 엉덩이 ↔ 발목 높이 차 평균 ${h.toFixed(3)} m → 다 편 다리가 수평으로 닿는 거리 ${reach.toFixed(3)} m · 걷는 동안 실제 가장 벌어진 수평 거리 ${maxH.toFixed(3)} m · 유파 칸 reachMax ${g.P.reachMax ?? '(기본 ' + CONFIG.GAIT.reachMax + ')'} · 선 엉덩이 높이 ${hStand?.toFixed(3)}`);
  G.world.free();
}
