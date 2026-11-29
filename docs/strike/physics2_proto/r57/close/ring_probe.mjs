// 재는 대본: de_dirty '칼 씨름 1]' 장면(ringRun ring 1 · 1.5 s) 그대로 — 시험이 보는 수를 다 찍음
const root = process.argv[2];
const { ringRun } = await import(root + '/tools/sim/de_ring_feel.mjs');
const { CONFIG } = await import(root + '/tools/sim/harness_m.mjs');
const on = ringRun({ ring: 1, dur: +(process.argv[3] ?? 1.5) });
const hit = on.rows.filter((r) => r.ring);
console.log('tPress', on.tPress, 'tRing', on.tRing, 'indes', on.indesRing, 'moved', Math.max(...hit.map((r) => r.moved ?? 0)).toFixed(3), 'need', CONFIG.DE_DIRTY.ringDist, '~', CONFIG.DE_DIRTY.ringDist + 0.3, 'downT', (hit.length * 0.05).toFixed(2), 'dRing', on.dRing, 'dMax', on.dMax, 'fell?', JSON.stringify(Object.fromEntries(Object.entries(on).filter(([k]) => /fell|state|down/i.test(k)))));
console.log('moved rows', hit.map((r) => (r.moved ?? 0).toFixed(2)).join(' '));
