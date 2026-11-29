import { readFileSync } from 'node:fs';
const [dir, ...bs] = process.argv.slice(2);
const L = (m) => bs.flatMap((b) => JSON.parse(readFileSync(`${dir}/f1_${m}_${b}.json`)));
const a = L('m08'), b = L('m10');
const st = (xs) => { const w = xs.flatMap((x) => x.wounds.filter((u) => u.sev > 0)); const s = w.map((u) => u.sev).sort((p, q) => p - q);
  return { rows: xs.length, hit: xs.filter((x) => x.hit).length, wRows: xs.filter((x) => x.wounds.some((u) => u.sev > 0)).length, judg: xs.filter((x) => x.wounds.length).length, wounds: w.length, sevMed: +(s[s.length >> 1] ?? 0).toFixed(3), sevSum: +s.reduce((p, q) => p + q, 0).toFixed(2), dead: xs.filter((x) => x.dead).length, stop: xs.flatMap((x) => x.wounds).filter((u) => u.it?.stop).length, blunt: xs.flatMap((x) => x.wounds).filter((u) => u.type === 'blunt').length, kinds: [...new Set(xs.flatMap((x) => x.wounds.map((u) => u.it?.kind + '/' + u.it?.k)))] }; };
console.log('m08', JSON.stringify(st(a))); console.log('m10', JSON.stringify(st(b)));
let onlyB = 0, onlyA = 0, hitOnlyB = 0, hitOnlyA = 0, gapSame = 0, sevUp = 0, sevDn = 0;
for (let i = 0; i < a.length; i++) { const x = a[i], y = b[i]; if (x.seed !== y.seed) throw 'pair'; if (x.gap === y.gap) gapSame++;
  const wx = x.wounds.some((u) => u.sev > 0), wy = y.wounds.some((u) => u.sev > 0); if (wy && !wx) onlyB++; if (wx && !wy) onlyA++; if (y.hit && !x.hit) hitOnlyB++; if (x.hit && !y.hit) hitOnlyA++;
  const sx = x.wounds.reduce((p, u) => p + u.sev, 0), sy = y.wounds.reduce((p, u) => p + u.sev, 0); if (sy > sx + 1e-9) sevUp++; if (sx > sy + 1e-9) sevDn++; }
console.log({ pairs: a.length, gapSame, woundOnly10: onlyB, woundOnly08: onlyA, hitOnly10: hitOnlyB, hitOnly08: hitOnlyA, sevUp, sevDn });
