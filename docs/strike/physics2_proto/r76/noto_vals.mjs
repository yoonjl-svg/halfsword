// noto_vals.mjs — 납도에서 칼끝이 칼집 안으로 든 첫 스텝의 앞 스텝 값(깊이 y · 단면 e)과 칼날 길이 (재기만): node noto_vals.mjs <뿌리>
const root = process.argv[2];
const M = await import(`${root}/tools/sim/iai_obi.mjs`);
const { getWeapon } = await import(`${root}/src/weapons.js`);
for (const weapon of M.WEAPONS) for (const mode of ['hip', 'ai']) {
  let r; try { r = M.notoRun({ weapon, mode }); } catch (e) { console.log(`${weapon} ${mode}: 못 잼 ${e.message}`); continue; }
  const e = r.even; const w = getWeapon(weapon);
  console.log(`${weapon} ${mode}: 칼날 ${w.blade?.length ?? w.bladeLen ?? w.length ?? '?'} · 든 첫 스텝 ${JSON.stringify(e?.entry)} · 옆으로 든 스텝 ${e?.sideEntries} ${JSON.stringify(e?.sideAt)} · 칼끝 스텝 가운데 ${e?.tipStepMed} 가장 ${e?.tipStepMax}`);
}
