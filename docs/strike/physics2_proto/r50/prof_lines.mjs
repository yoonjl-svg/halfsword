// 한 함수의 줄별 표본(positionTicks) 상위 (재기만): node prof_lines.mjs <프로파일> <파일> <줄> [n]
import { readFileSync } from 'node:fs';
const [p, file, line, top = 8] = process.argv.slice(2);
const P = JSON.parse(readFileSync(p, 'utf8')), agg = new Map(); let tot = 0;
for (const n of P.nodes) { const cf = n.callFrame; if (cf.url.endsWith('/' + file) && cf.lineNumber + 1 === +line) for (const t of n.positionTicks ?? []) { agg.set(t.line, (agg.get(t.line) ?? 0) + t.ticks); tot += t.ticks; } }
console.log(`${file}:${line} 표본 ${tot}: ` + [...agg].sort((a, b) => b[1] - a[1]).slice(0, +top).map(([l, t]) => `${l}(${(100 * t / tot).toFixed(0)}%)`).join(' '));
