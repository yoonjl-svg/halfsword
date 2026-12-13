// riso_gaps.mjs — 런지(미끄러짐 0.6 장면)를 거리마다: node riso_gaps.mjs <뿌리> [거리들] [씨앗들]
const root = process.argv[2];
const gaps = (process.argv[3] ?? '1.9,2.2,2.8,3.0,3.2,3.5').split(',').map(Number);
const seeds = (process.argv[4] ?? '9').split(',').map(Number);
const { CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { lungeAt } = await import(`${root}/tools/sim/riso_reach.mjs`);
const old = CONFIG.SECRET.risolutoSlide; CONFIG.SECRET.risolutoSlide = 0.6;
for (const gap of gaps) for (const seed of seeds) {
  const r = lungeAt({ gap, seed });
  console.log(`${gap} m 씨앗 ${seed}: 맞음 ${r.hit} · 심각도 ${r.sev} · 칼끝 지남 ${r.over} · 첫 몸 닿음 ${r.body} s (${r.bodyType} ${r.bodyE} J) · 상처들 ${JSON.stringify(r.wounds ?? null)} · 미끄러짐 ${r.slide} · 칼끝-가슴 가장 가까움 ${r.tipGapMin}`);
}
CONFIG.SECRET.risolutoSlide = old;
