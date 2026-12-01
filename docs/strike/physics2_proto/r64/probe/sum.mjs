// sum.mjs — 칸마다 나온 것을 한 줄로 (r64)
import { readFileSync, existsSync } from 'node:fs';
const S = '$S/r64/out';
const J = (p) => { try { return JSON.parse(readFileSync(p, 'utf8').trim().split('\n').pop()); } catch { return null; } };
for (const c of process.argv.slice(2)) {
  const o = `${S}/${c}`; const r = { c };
  const m = J(`${o}/m1.json`); if (m) { r.dig = `${m.dig[0].t10}s/${m.dig[0].dx10}m@1s/${m.dig[0].dx06}@.6`; r.walk = m.walk[0].t10 ?? `-${m.walk[0].dx10}`; const b = m.back[0]; r.back = `f${b.fired} ${b.dx05}m vPk${b.vPk} fell${b.fell} slip${b.slipMean}/${b.slip95}`; }
  for (const sc of ['walk', 'run', 'back']) for (const w of ['longsword', 'rapier']) { const x = J(`${o}/sp_${sc}_${w}.json`); if (x) r[`${sc}_${w[0]}`] = `F${x.falls} v${x.vMean} vR${x.vRun} top${x.vTop} st${x.stride}x${x.cad} sl${x.slipMean}/${x.slip95} aid${x.aidNs}`; }
  if (existsSync(`${o}/tests9.txt`)) r.tests = readFileSync(`${o}/tests9.txt`, 'utf8').split('\n').filter((l) => l.startsWith('됨')).length;
  let h = null; try { h = JSON.parse(readFileSync(`${o}/hon.json`, "utf8")); } catch {} if (h) { const arr = Array.isArray(h) ? h : h.rows ?? h.results ?? Object.values(h); r.hon = arr.map((x) => { const t = x.title, s = x; return `${String(t).split(' ')[0]}:${(100 * s.forceShare).toFixed(1)}%/ap${(100 * (s.aidPush?.shareAll ?? 0)).toFixed(2)}%(${(s.aidPush?.avgN ?? 0).toFixed(1)}N,pk${(s.aidPush?.peakN ?? 0).toFixed(0)})`; }).join(' '); }
  if (existsSync(`${o}/close.jsonl`)) { const rows = readFileSync(`${o}/close.jsonl`, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); const s = (k) => rows.reduce((a, x) => a + (x[k] || 0), 0); r.close = `n${rows.length} shove${s('shove')} press${s('press')} held${s('held')} near${s('near1').toFixed(1)} downs${s('downs')}`; }
  console.log(JSON.stringify(r));
}
