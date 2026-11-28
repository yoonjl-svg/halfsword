// §10-5 칼이 휘지 않고 전할 수 있는 축 힘 (가는 기둥 오일러 좌굴 P = π² E I / (K L)²) — 재기만 · 칼을 휘게 짓지 않음.
//  단면 [읽은 src/weapons.js · src/weapon_looks.js]: ① 물리 상자 콜라이더 (buildParts 의 칼날 box 반너비 hx · 반두께 hz — 직사각 I = w t³ / 12)
//   ② 겉모습 (partMesh blade: 너비 = 2·hx·width(t) · 반두께 th = thick·(1 − 0.35 t) — 마름모 I = w h³ / 48). t = 칼날 밑동 0 → 칼끝 1.
//  E = 200 GPa [어림 — 강철 교과서 값 · 칼 강철을 잰 값 아님]. 양 끝: 한쪽 박힘(자루 쪽 고정 · 칼끝 옆으로 자유 K = 2) · 양쪽 핀(K = 1). 길이 = 칼날 길이(자루 밖).
const E = 200e9;
const W = {
  rapier: { L: 0.95, hx: 0.009, hz: 0.006, thick: 0.0045, wk: 0.4 }, // weapons.js RAPIER_SPEC · partMesh blade { width: 1 − 0.4 t, thick: 0.0045 }
  longsword: { L: 1.05, hx: 0.024, hz: 0.008, thick: 0.0036, wk: 0.42 }, // weapons.js longsword · partMesh blade { width: 1 − 0.42 t, thick: 0.0036 }
};
const P = (I, L, K) => (Math.PI ** 2 * E * I) / (K * L) ** 2;
console.log('| 무기 | 단면 | 너비 × 두께 mm | I m⁴ | 한쪽 박힘 N | 양쪽 핀 N |'); console.log('|---|---|---|---|---|---|');
for (const [n, w] of Object.entries(W)) {
  const Ib = (2 * w.hx) * (2 * w.hz) ** 3 / 12;
  console.log(`| ${n} | 콜라이더 상자 | ${(2e3 * w.hx).toFixed(0)} × ${(2e3 * w.hz).toFixed(0)} | ${Ib.toExponential(2)} | ${P(Ib, w.L, 2).toFixed(0)} | ${P(Ib, w.L, 1).toFixed(0)} |`);
  for (const t of [0, 0.5]) { const ww = 2 * w.hx * (1 - w.wk * t), h = 2 * w.thick * (1 - 0.35 * t); const I = (ww * h ** 3) / 48;
    console.log(`| ${n} | 겉모습 마름모 t=${t} | ${(1e3 * ww).toFixed(1)} × ${(1e3 * h).toFixed(1)} | ${I.toExponential(2)} | ${P(I, w.L, 2).toFixed(0)} | ${P(I, w.L, 1).toFixed(0)} |`); }
}
