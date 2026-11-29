import { readFileSync } from 'node:fs';
const [f, seed, a, b, cols] = process.argv.slice(2); const X = JSON.parse(readFileSync(f)); const C = X.cols; const r = X.runs.find((x) => x.seed === +seed);
console.log('hitK', r.hitK, 'cfRel', r.cfRel, 'relK', r.relK, 'outK', r.outK, 'strikes', JSON.stringify(r.strikes));
const cs = cols.split(','); console.log(['rel', ...cs].join('\t'));
for (const t of r.tr) if (t[0] >= +a && t[0] <= +b) console.log([t[0], ...cs.map((c) => { const v = t[C.indexOf(c)]; return typeof v === 'number' ? +v.toFixed(3) : v; })].join('\t'));
