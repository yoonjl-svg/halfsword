// r60 요약: node sum3.mjs <base.json> <try.json>  — 든 판 = 바탕에서 칼이 3 cm 넘게 들어 박힌 판 · 칸마다 제 멈춘 순간(c0)부터
import { readFileSync } from 'node:fs';
const [bf, xf] = process.argv.slice(2); const B = JSON.parse(readFileSync(bf)), X = JSON.parse(readFileSync(xf)); const C = B.cols; const I = (n) => C.indexOf(n);
const q = (a, p = 0.5) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return +(b[l] + (b[h] - b[l]) * (i - l)).toFixed(3); };
const Lmax = (r) => Math.max(0, ...r.tr.map((t) => t[I('L')] ?? 0));
const deep = (r) => r.led?.stuck && r.tr.some((t) => t[I('cut')] === 'stuck') && Lmax(r) >= 0.03;
function one(r) {
  const c0 = r.cfRel; const tr = r.tr; const g = (t, n) => t[I(n)] ?? 0;
  const oT = c0 != null ? tr.find((t) => t[0] > c0 && g(t, 'L') < 0.005) : null; const out = oT ? oT[0] : null;
  const arm = c0 != null && out != null && out - c0 <= 48 && (r.relK == null || out < r.relK);
  const pushed = r.relK != null && r.relK <= (c0 ?? 0) + 96 && (out == null || out >= r.relK);
  const hi = (c0 ?? 0) + 96; const W = tr.filter((t) => t[0] >= 1 && t[0] <= hi);
  let mv = 0; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; if (t[0] < 1 || t[0] > hi || p[0] !== t[0] - 1) continue; mv = Math.max(mv, Math.hypot(g(t, 'tipX') - g(p, 'tipX'), g(t, 'tipY') - g(p, 'tipY'), g(t, 'tipZ') - g(p, 'tipZ'))); }
  let dhT = 0; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; if (t[0] < 1 || t[0] > hi || p[0] !== t[0] - 1) continue; dhT = Math.max(dhT, Math.abs(g(t, 'hT') - g(p, 'hT'))); }
  const exS = []; if (c0 != null) { const e1 = pushed ? r.relK : out ?? hi; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; if (t[0] <= c0 || t[0] > e1 || p[0] !== t[0] - 1) continue; exS.push(Math.hypot(g(t, 'tipX') - g(p, 'tipX'), g(t, 'tipY') - g(p, 'tipY'), g(t, 'tipZ') - g(p, 'tipZ'))); } }
  const ov = (n, L) => W.filter((t) => g(t, n) > L).length; const pk = (n, A = W) => Math.max(0, ...A.map((t) => g(t, n)));
  const F3 = W.filter((t) => t[0] <= 3);
  const re = out != null ? r.strikes.filter((s) => s.r && s.k > r.hitK + out && s.k <= r.hitK + out + 24).length : 0;
  const reB = out != null ? r.strikes.filter((s) => !s.r && s.k > r.hitK + out && s.k <= r.hitK + out + 24).length : 0;
  const eK = pushed ? r.relK : out; let mvEnd = null; { const t = tr.find((x) => x[0] === eK), p = tr.find((x) => x[0] === eK - 1); if (t && p) mvEnd = Math.hypot(g(t, 'tipX') - g(p, 'tipX'), g(t, 'tipY') - g(p, 'tipY'), g(t, 'tipZ') - g(p, 'tipZ')); }
  const ghost = tr.filter((t) => t[0] >= 1 && g(t, 'L') >= 0.01 && t[I('cut')] === 'none' && g(t, 'JcE') < 1e-4).length;
  const fellE = tr.some((t) => t[0] <= 192 && t[I('Estate')] !== 'stand' && t[I('Estate')] !== 'kneel');
  return { seed: r.seed, c0, Lm: Lmax(r), out, arm, pushed, relK: r.relK, t: arm ? (out - c0) / 120 : null, mv, dhT,
    sh: ov('tauSh', 100), el: ov('tauEl', 80), wr: ov('tauWr', 25), amS: ov('amS', 100), amE: ov('amE', 80), shF3: pk('tauSh', F3), amSF3: pk('amS', F3), shPk: pk('tauSh'), amSPk: pk('amS'), amEPk: pk('amE'),
    re, reB, mvEnd, exS, ghost, fellP: r.fellP != null, fellE };
}
const D = B.runs.filter(deep).map((b) => b.seed);
const rowsOf = (S) => D.map((s) => S.runs.find((r) => r.seed === s)).filter(Boolean).map(one);
const out = {};
for (const [nm, S] of [['base', B], ['try', X]]) {
  const R = rowsOf(S), n = R.length, A = R.filter((x) => x.arm), noStop = R.filter((x) => x.c0 == null);
  const sum = (k) => R.reduce((a, x) => a + (x[k] || 0), 0);
  out[nm] = { n, W1: `${A.length}/${n - noStop.length}`, W1pct: +(100 * A.length / Math.max(1, n - noStop.length)).toFixed(0), noStop: noStop.length, noStopLm: q(noStop.map((x) => x.Lm), 1), tOut: q(A.map((x) => x.t)), Lm: q(R.map((x) => x.Lm)),
    pushed: R.filter((x) => x.pushed).length, mvMed: q(R.map((x) => x.mv)), mvMax: q(R.map((x) => x.mv), 1), dhTmed: q(R.map((x) => x.dhT)), dhTmax: q(R.map((x) => x.dhT), 1),
    ovSh: sum('sh'), ovEl: sum('el'), ovWr: sum('wr'), ovAmS: sum('amS'), ovAmE: sum('amE'), shF3max: q(R.map((x) => x.shF3), 1), amSF3max: q(R.map((x) => x.amSF3), 1), shPk: q(R.map((x) => x.shPk), 1), amSPk: q(R.map((x) => x.amSPk), 1), amEPk: q(R.map((x) => x.amEPk), 1),
    exMed: q(R.flatMap((x) => x.exS)), exMax: q(R.flatMap((x) => x.exS), 1), mvEndMed: q(R.map((x) => x.mvEnd)), mvEndMax: q(R.map((x) => x.mvEnd), 1), re02: R.filter((x) => x.re > 0).length, reBump: sum('reB'), ghost: sum('ghost'), ghostRuns: R.filter((x) => x.ghost > 0).length, fellP: R.filter((x) => x.fellP).length, fellE: R.filter((x) => x.fellE).length,
    fails: R.filter((x) => !x.arm).map((x) => `${x.seed}:c0=${x.c0},out=${x.out},rel=${x.relK}`).join(' ') };
}
console.log(JSON.stringify({ file: xf, deep: D.length, ...out }));
