// node pair_stats.mjs <dir> <base tag> <cand tag> — 같은 씨앗 짝으로 무기마다: 죽인 · 죽은 수의 엇갈린 판(n1 = 바탕에서만 · n2 = 후보에서만) · 준 상처 수 · 준 세기 합의 짝 차이(평균 · z) · 상대 무기별
import fs from 'fs';
const [dir, B, C] = process.argv.slice(2);
const ls = fs.readdirSync(dir);
const starts = [...new Set(ls.map((f) => f.match(/^dt_(.+)_(\d+)\.txt$/)).filter(Boolean).map((m) => +m[2]))].sort((a, b) => a - b).filter((o) => fs.existsSync(`${dir}/dt_${B}_${o}.txt`) && fs.existsSync(`${dir}/dt_${C}_${o}.txt`));
const rd = (c) => starts.flatMap((o) => fs.readFileSync(`${dir}/dt_${c}_${o}.txt`, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
const Rb = rd(B), Rc = rd(C); const ws = [...new Set(Rb.flatMap((r) => [r.wP, r.wE]))];
const side = (r, w) => (r.wP === w ? { kill: r.deadE ? 1 : 0, death: r.deadP ? 1 : 0, gave: r.woundsE, gaveSev: r.sevE, took: r.woundsP, tookSev: r.sevP, downs: r.downsP, foe: r.wE } : r.wE === w ? { kill: r.deadP ? 1 : 0, death: r.deadE ? 1 : 0, gave: r.woundsP, gaveSev: r.sevP, took: r.woundsE, tookSev: r.sevE, downs: r.downsE, foe: r.wP } : null);
const z = (d) => { const n = d.length, m = d.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { n, sum: +(m * n).toFixed(1), z: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
for (const w of ws) {
  const P = []; Rb.forEach((r, i) => { const s = Rc[i]; if (!s || s.seed !== r.seed || s.wP !== r.wP || s.wE !== r.wE) return; if (r.wP === w && r.wE === w) return; const a = side(r, w), b = side(s, w); if (a && b) P.push([a, b]); });
  const disc = (q) => { let n1 = 0, n2 = 0; for (const [a, b] of P) { if (a[q] && !b[q]) n1++; if (!a[q] && b[q]) n2++; } return `${q} n1 ${n1} n2 ${n2} |차| ${Math.abs(n1 - n2)} · 2√합 ${(2 * Math.sqrt(n1 + n2)).toFixed(1)}`; };
  console.log(`${w} (짝 ${P.length}): ${disc('kill')} / ${disc('death')}`);
  for (const q of ['gave', 'gaveSev', 'took', 'tookSev', 'downs']) { const d = P.map(([a, b]) => b[q] - a[q]); const base = P.reduce((p, [a]) => p + a[q], 0); const t = z(d); console.log(`  ${q}: 바탕 ${base.toFixed(0)} · 차 ${t.sum >= 0 ? '+' : ''}${t.sum} (${(t.sum / base * 100).toFixed(1)} %) · z ${t.z}`); }
  for (const foe of ws) { const Q = P.filter(([a]) => a.foe === foe); if (!Q.length) continue; const s = (k, i) => Q.reduce((p, x) => p + x[i][k], 0); console.log(`  대 ${foe} (${Q.length} 판): 죽인 ${s('kill', 0)} → ${s('kill', 1)} · 죽은 ${s('death', 0)} → ${s('death', 1)} · 준 세기 ${s('gaveSev', 0).toFixed(0)} → ${s('gaveSev', 1).toFixed(0)} · 넘어짐 ${s('downs', 0)} → ${s('downs', 1)}`); }
}
