import { readFileSync } from 'node:fs';
const S = process.argv[2]; const BL = ['4001-4040', '4041-4080', '5001-5040', '6001-6040', '7001-7040'];
const load = (c) => BL.flatMap((b) => JSON.parse(readFileSync(`${S}/out/f1_${c}_${b}.json`, 'utf8')));
const med = (a) => { const b = [...a].sort((x, y) => x - y); if (!b.length) return NaN; const m = (b.length - 1) / 2; return (b[Math.floor(m)] + b[Math.ceil(m)]) / 2; };
function sum(rows) {
  const W = rows.flatMap((r) => r.wounds); const pos = W.filter((w) => w.sev > 0);
  const parts = {}; for (const w of pos) parts[w.part] = (parts[w.part] || 0) + 1;
  return { rows: rows.length, hitRows: rows.filter((r) => r.hit).length, judg: W.length, judgStab: W.filter((w) => w.type === 'stab').length, wRows: rows.filter((r) => r.wounds.some((w) => w.sev > 0)).length, wounds: pos.length, sevMed: +med(pos.map((w) => w.sev)).toFixed(3), sevSum: +pos.reduce((a, w) => a + w.sev, 0).toFixed(2), dead: rows.filter((r) => r.dead).length, stop: W.filter((w) => w.it?.stop).length, parts };
}
const out = {};
for (const c of ['m08', 'm10']) { const R = load(c); out[c] = { all: sum(R), odd: sum(R.filter((r) => r.seed % 2)), even: sum(R.filter((r) => !(r.seed % 2))) }; }
console.log(JSON.stringify(out, null, 1));
// 짝: 같은 씨앗에서 달라진 줄
const a = load('m08'), b = load('m10'); let onlyA = 0, onlyB = 0; for (let i = 0; i < a.length; i++) { const x = a[i].wounds.some((w) => w.sev > 0), y = b[i].wounds.some((w) => w.sev > 0); if (x && !y) onlyA++; if (!x && y) onlyB++; }
console.log('rows with wound only m08', onlyA, 'only m10', onlyB);
