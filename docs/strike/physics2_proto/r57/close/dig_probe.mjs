// 재는 대본: de_dirty 파고들기 장면(digRun gap 2.6 · 1.2 s) 그대로 — 0.1 s 마다 몸 빠르기 · fastK · 이동
const root = process.argv[2];
const { digRun } = await import(root + '/tools/sim/de_dig_feel.mjs');
const { CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
console.log('legV?', CONFIG.GAIT.moveSpeed, 'digV', CONFIG.GAIT.digV, 'maxAccel', CONFIG.GAIT.maxAccel, 'burstAccel', CONFIG.GAIT.burstAccel, 'goAccel', CONFIG.GAIT.goAccel);
for (const mode of ['walk', 'dig']) { const r = digRun({ mode, gap: 2.6, dur: 1.2 }); console.log(mode, r.rows.filter((x, i) => i % 2 === 0).map((x) => `${x.t}:${x.dx}/${x.v}/k${x.fastK}`).join(' ')); }
