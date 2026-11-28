import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const f = (x, d = 1) => (x == null ? '-' : (+x).toFixed(d));
for (const r of rows) {
  const tag = ['hold', 'tilt', 'combo', 'mh', 'off', 'handrot', 'atAnchor', 'iters', 'madd', 'couple', 'v0'].filter((k) => r[k] != null && r[k] !== 0).map((k) => `${k}=${r[k]}`).join(',');
  const id = `${(r.W||"?")[0]} ${r.cand} ${r.test} ${r.layer || (r.part ? r.part + (r.L * 100) + (r.dir || '') : '')} ${r.mult ?? r.k ?? ''} ${tag}`;
  if (r.test === 'T15') console.log(`${id} | ok=${r.ok} pass=${r.passed} lost=${f(r.lostRatio, 2)} Fmax/val=${f(r.FmaxRatio, 2)} +E=${r.posE} dM=${r.dMass}`);
  else if (r.test === 'LEN') console.log(`${id} | same=${r.same} maxDiff=${r.maxDiff}`);
  else console.log(`${id} | ok=${r.ok} dist=${f(r.dist * 1000)}mm distF=${f(r.distF * 1000)}mm ang=${f(r.angDeg, 2)} dM=${r.dMass} dI=${r.dI}${r.err ? ' ERR ' + r.err : ''}`);
}
