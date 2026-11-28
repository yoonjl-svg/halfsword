// r49 T6 요약: 판마다 작은 줄 하나 (dig.mjs 결과) — node sum.mjs <json> [씨앗목록]
import { readFileSync } from 'node:fs';
const o = JSON.parse(readFileSync(process.argv[2], 'utf8')); const only = process.argv[3] ? new Set(process.argv[3].split(',').map(Number)) : null;
const C = Object.fromEntries(o.cols.map((c, i) => [c, i])); const f = (x, d = 3) => (x == null ? '-' : (+x).toFixed(d));
const LIM = 72; const rows = [];
for (const r of o.runs) {
  if (only && !only.has(r.seed)) continue; const tr = r.tr; if (!tr.length) { rows.push({ seed: r.seed, none: 1 }); continue; }
  const at = (rel) => tr.find((x) => x[C.rel] === rel) ?? tr[tr.length - 1];
  let out = tr.find((x) => x[C.rel] > 0 && !(x[C.L] > 0.01)); const outRel = out ? out[C.rel] : null;
  const ret = tr.find((x) => ['recover', 'none', 'abort'].includes(x[C.phase])); const rRet = ret ? ret[C.rel] : null;
  const w = tr.filter((x) => x[C.rel] <= LIM); const hTmax = Math.max(...w.map((x) => x[C.hTax])); const hTmin = Math.min(...w.map((x) => x[C.hTax]));
  const s = (c, a, b) => tr.filter((x) => x[C.rel] >= a && x[C.rel] <= b).reduce((q, x) => q + (x[c] ?? 0), 0);
  const a = rRet ?? 0, x72 = at(LIM);
  rows.push({ seed: r.seed, part: r.led?.part, brk: r.led?.kBreak != null ? 1 : 0, land: r.landK != null ? r.landK - r.pierceK : null, outRel, rRet, hTmax, hTmin, hT72: x72[C.hTax], h72: x72[C.hax], L0: tr[0][C.L], Lmax: Math.max(...w.map((x) => x[C.L])), L72: x72[C.L], dTip: x72[C.dTip], dSeg: x72[C.dSeg], dPc: x72[C.dPchest], dEp: x72[C.dEpelvis], cos: x72[C.cosAx],
    Jfl: s(C.Jfl, a, LIM), Jo: s(C.JotherAx, a, LIM), JoM: s(C.Jother, a, LIM), Jb: s(C.JboneAx, a, LIM), forced: r.forced?.phase ?? '' });
}
console.log('seed part brk land out rRet hTmax hTmin hT72 h72 L0 Lmax L72 dTip dSeg dPc dEp cos72 Jfl Jo(ax) Jo|| Jb forced');
for (const r of rows) console.log(r.none ? `${r.seed} -` : [r.seed, r.part, r.brk, r.land, r.outRel, r.rRet, f(r.hTmax), f(r.hTmin), f(r.hT72), f(r.h72), f(r.L0), f(r.Lmax), f(r.L72), f(r.dTip), f(r.dSeg), f(r.dPc), f(r.dEp), f(r.cos, 2), f(r.Jfl), f(r.Jo), f(r.JoM), f(r.Jb), r.forced].join(' '));
