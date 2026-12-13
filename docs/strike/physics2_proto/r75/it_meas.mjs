// it_meas.mjs — 찌르기 잣대(칼날 70 % 지점)가 팔 두 판에서 얼마나 다른가 (재기만): node it_meas.mjs <뿌리>
const root = process.argv[2];
const { CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { measureThrust } = await import(`${root}/tools/sim/weapon_measure.mjs`);
const { JOINTS, ARENA } = CONFIG;
const withSets = (L, fn) => { const old = L.map(([o, k]) => o[k]); L.forEach(([o, k, v]) => (o[k] = v)); try { return fn(); } finally { L.forEach(([o, k], i) => (o[k] = old[i])); } };
const HOLD0 = [[ARENA, 'startHold', 0], [CONFIG.AI_REACT, 'face', 0.2]];
for (const id of ['rapier', 'dartagnan', 'balisarda', 'pappenheimer', 'longsword']) withSets(HOLD0, () => {
  const now = measureThrust(id).raw;
  const sw = withSets([[JOINTS, 'swivelHuman', 0]], () => measureThrust(id).raw);
  const wp = withSets([[JOINTS, 'wristPronate', 0]], () => measureThrust(id).raw);
  const old = withSets([[JOINTS, 'swivelHuman', 0], [JOINTS, 'wristPronate', 0]], () => measureThrust(id).raw);
  console.log(`${id}: 지금 ${now.toFixed(4)} · 팔 범위만 끔 ${sw.toFixed(4)} · 엎친 손만 끔 ${wp.toFixed(4)} · 둘 다 끔 ${old.toFixed(4)} · 차이 ${Math.abs(now - old).toFixed(4)} m (${(Math.abs(now - old) / now * 100).toFixed(2)} %)`);
});
