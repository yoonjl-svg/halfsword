// tsu.mjs — 제비 베기 견줌 판(재기 도구 tsubameRun)을 씨앗 여럿으로 (재기만): node tsu.mjs <뿌리> <도구 모듈 경로(뿌리 기준)>
const [root, mod] = process.argv.slice(2);
const M = await import(`${root}/${mod}`);
for (const seed of [1, 2, 3, 4, 5, 6]) { const r = M.tsubameRun(seed, { immortal: true, dur: 14, ghostDown: true }); const d = M.tsubameSummary([r]); console.log(`씨앗 ${seed}: 한 벌 ${d.combos} · 제비 베기 ${d.firedCombos} · 아래 칼 닿음 ${d.downContacts} · ${JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k, v]) => typeof v === 'number').slice(0, 10)))}`.slice(0, 300)); }
