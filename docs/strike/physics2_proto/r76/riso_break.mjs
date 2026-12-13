// riso_break.mjs — 고장 내 본 값: 미끄러짐 한도를 늘려 모자란 거리를 몸이 메우게 하면 먼 거리에서 찌르기 상처가 나는가 (재기만): node riso_break.mjs <뿌리>
const root = process.argv[2];
const { CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { lungeAt } = await import(`${root}/tools/sim/riso_reach.mjs`);
for (const slide of [0.6, 1.2, 1.6]) { CONFIG.SECRET.risolutoSlide = slide; for (const gap of [2.8, 3.2]) { const r = lungeAt({ gap }); console.log(`미끄러짐 한도 ${slide} · ${gap} m: 칼끝 지남 ${r.over} · 상처 ${JSON.stringify(r.wounds)}`); } }
