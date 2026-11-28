// r49 T6 갈래: node cls.mjs out/new.json out/base.json out/newCF.json — 0.6 s 넘게 남은 판(뚫린 판 · 몸 안 칼날 > 1 cm 가 72 스텝 넘게)과 4025 꼴(안 뚫림)을 가른다
import { readFileSync } from 'node:fs';
const ld = (f) => JSON.parse(readFileSync(f, 'utf8')); const [N, B, CF] = process.argv.slice(2).map(ld);
const ix = (o) => Object.fromEntries(o.cols.map((c, i) => [c, i])); const C = ix(N); const LIM = 72;
const med = (a) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return b.length ? +b[b.length >> 1].toFixed(4) : null; };
const outRel = (r) => { const x = r.tr.find((x) => x[C.rel] > 0 && !(x[C.L] > 0.01)); return x ? x[C.rel] : Infinity; };
const at = (r, rel) => r.tr.find((x) => x[C.rel] === rel) ?? r.tr[r.tr.length - 1];
const G = { ga: [], na: [], da: [], ra: [] }; const info = {};
for (const r of N.runs) {
  if (!r.tr.length || outRel(r) <= LIM) continue; const s = r.seed; const x = at(r, LIM); const w = r.tr.filter((y) => y[C.rel] <= LIM);
  const hTmax = Math.max(...w.map((y) => y[C.hTax])); const iM = w.findIndex((y) => y[C.hTax] === hTmax); const back = w.slice(iM).find((y) => y[C.hTax] < hTmax - 0.05); // 손 목표가 5 cm 물러난 스텝
  const tipOnly = w[0][C.L] + x[C.dTip]; const lag = x[C.hax] - x[C.hTax]; const app = -x[C.dSeg];
  const wd = w.filter((y) => y[C.rel] >= (back?.[C.rel] ?? 0)); const Jfl = wd.map((y) => y[C.Jfl]); const posJ = wd.filter((y) => y[C.Jfl] > 0).reduce((q, y) => q + y[C.Jfl], 0);
  const Jo = wd.reduce((q, y) => q + y[C.Jother], 0), Jb = wd.reduce((q, y) => q + y[C.Jbone], 0);
  const cf = CF.runs.find((q) => q.seed === s); const b = B.runs.find((q) => q.seed === s);
  const bj = b?.tr.length ? b.tr.reduce((m, y) => (y[ix(B).Jother] > m.J ? { J: y[ix(B).Jother], ax: y[ix(B).JotherAx], rel: y[ix(B).rel] } : m), { J: 0 }) : null;
  const e = { s, retRel: back?.[C.rel] ?? null, phaseAtPierce: w[0][C.phase], landRel: r.landK != null ? r.landK - r.pierceK : null, L0: w[0][C.L], L72: x[C.L], tipOnly, lag, app, dTip: x[C.dTip], dPc: x[C.dPchest], posJ, Jo, Jb, out: outRel(r), cfOut: cf ? outRel(cf) : null, cfL72: cf ? at(cf, LIM)[C.L] : null, bOut: b?.tr.length ? outRel(b) : null, bL72: b?.tr.length ? at(b, LIM)[C.L] : null, bLag: b?.tr.length ? at(b, LIM)[C.hax] - at(b, LIM)[C.hTax] : null, bApp: b?.tr.length ? -at(b, LIM)[C.dSeg] : null, bH: b?.tr.length ? at(b, LIM)[C.hax] : null, bTip: b?.tr.length ? at(b, LIM)[C.dTip] : null, bEject: bj, bLand: b?.landK != null ? b.landK - b.pierceK : null, bStrike: b?.strikes?.[0] ?? null, h72: x[C.hax], brk: r.led?.kBreak != null };
  info[s] = e;
  if (!back) G.ga.push(s); else if (e.phaseAtPierce === 'none' && e.dPc > 0.05) G.ra.push(s); else if (tipOnly > 0.01) G.na.push(s); else G.da.push(s);
}
for (const [k, v] of Object.entries(G)) { const E = v.map((s) => info[s]); console.log(k, v.length, v.join(','));
  if (E.length) console.log('  med', JSON.stringify({ retRel: med(E.map((e) => e.retRel)), land: med(E.map((e) => e.landRel)), L0: med(E.map((e) => e.L0)), L72: med(E.map((e) => e.L72)), tipOnly: med(E.map((e) => e.tipOnly)), lag: med(E.map((e) => e.lag)), app: med(E.map((e) => e.app)), dTip: med(E.map((e) => e.dTip)), dPc: med(E.map((e) => e.dPc)), posJ: med(E.map((e) => e.posJ)), Jo: med(E.map((e) => e.Jo)), Jb: med(E.map((e) => e.Jb)), out: med(E.map((e) => e.out)), cfOut: med(E.map((e) => e.cfOut)), cfL72: med(E.map((e) => e.cfL72)), cfOutLe72: E.filter((e) => e.cfOut <= LIM).length,
    bOut: med(E.map((e) => e.bOut)), bL72: med(E.map((e) => e.bL72)), bLag: med(E.map((e) => e.bLag)), bApp: med(E.map((e) => e.bApp)), bH: med(E.map((e) => e.bH)), h72: med(E.map((e) => e.h72)), bTip: med(E.map((e) => e.bTip)), bEjJ: med(E.map((e) => e.bEject?.J)), bEjAx: med(E.map((e) => e.bEject?.ax)), bEjRel: med(E.map((e) => e.bEject?.rel)), bLand: med(E.map((e) => e.bLand)), brk: E.filter((e) => e.brk).length })); }
console.log('each', Object.values(info).map((e) => `${e.s}:${e.tipOnly.toFixed(3)}/${e.app.toFixed(3)}/${e.dPc.toFixed(3)}/b${e.bOut}`).join(' '));
