// it_break.mjs — 고장 내 본 값 찾기: 팔 규칙을 하나 더 바꾼 팔 판과 견주면 찌르기 잣대 차이가 선(평균 0.02 · 하나 0.03 m)을 넘는가 (재기만): node it_break.mjs <뿌리>
const root = process.argv[2];
const { CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { measureThrust } = await import(`${root}/tools/sim/weapon_measure.mjs`);
const { JOINTS, ARENA } = CONFIG;
const withSets = (L, fn) => { const old = L.map(([o, k]) => o[k]); L.forEach(([o, k, v]) => (o[k] = v)); try { return fn(); } finally { L.forEach(([o, k], i) => (o[k] = old[i])); } };
const HOLD0 = [[ARENA, 'startHold', 0], [CONFIG.AI_REACT, 'face', 0.2]];
for (const [k, v] of [['elbowSwivel', 0], ['swivelThrust', 0], ['wristGuard', 0], ['wristFE', 30], ['kElbow', 20], ['kWrist', 5], ['oneTipFold', 0]]) {
  const OLD = [[JOINTS, 'swivelHuman', 0], [JOINTS, 'wristPronate', 0], [JOINTS, k, v]];
  const d = []; withSets(HOLD0, () => { for (const id of ['rapier', 'dartagnan', 'balisarda', 'pappenheimer']) { const now = measureThrust(id).raw, old = withSets(OLD, () => measureThrust(id).raw); d.push(Math.abs(now - old)); } });
  console.log(`${k} = ${v} 까지 바꾼 팔 판: 차이 ${d.map((x) => x.toFixed(4)).join(' · ')} · 평균 ${(d.reduce((a, x) => a + x, 0) / d.length).toFixed(4)} m`);
}
