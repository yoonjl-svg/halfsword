// r63 요약: node sum5.mjs <바탕 이름> <실험 이름> [장면들] — 칸(무기 × 장면)마다 씨앗 두 묶음(A · B)을 합침 · 든 판 = 바탕에서 칼이 3 cm 넘게 들어 박힌 판 (r60 sum3 와 같은 가름)
import { readFileSync, existsSync } from 'node:fs';
const [bn, xn, scs] = process.argv.slice(2); const SC = (scs ?? 's,w').split(',');
const q = (a, p = 0.5) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return +(b[l] + (b[h] - b[l]) * (i - l)).toFixed(3); };
function load(n, w, m) { const runs = []; let cols = null; for (const g of ['A', 'B']) { const f = `out/${n}_${w}_${m}_${g}.json`; if (!existsSync(f)) continue; const J = JSON.parse(readFileSync(f)); cols = J.cols; runs.push(...J.runs); } return { cols, runs }; }
function one(r, I) {
  const c0 = r.cfRel; const tr = r.tr; const g = (t, n) => t[I(n)] ?? 0; const d3 = (t, p) => Math.hypot(g(t, 'tipX') - g(p, 'tipX'), g(t, 'tipY') - g(p, 'tipY'), g(t, 'tipZ') - g(p, 'tipZ'));
  const oT = c0 != null ? tr.find((t) => t[0] > c0 && g(t, 'L') < 0.005) : null; const out = oT ? oT[0] : null;
  const arm = c0 != null && out != null && out - c0 <= 48 && (r.relK == null || out < r.relK);
  const pushed = r.relK != null && r.relK <= (c0 ?? 0) + 96 && (out == null || out >= r.relK);
  const hi = (c0 ?? 0) + 96; const W = tr.filter((t) => t[0] >= 1 && t[0] <= hi);
  const exS = []; if (c0 != null) { const e1 = pushed ? r.relK : out ?? hi; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; if (t[0] <= c0 || t[0] > e1 || p[0] !== t[0] - 1) continue; exS.push(d3(t, p)); } }
  const ov = (n, L) => W.filter((t) => g(t, n) > L).length;
  const re = out != null ? r.strikes.filter((s) => s.r && s.k > r.hitK + out && s.k <= r.hitK + out + 24).length : 0;
  const reW = out != null ? r.wounds.filter((x) => x.k > r.hitK + out && x.k <= r.hitK + out + 24).length : 0;
  const ghost = tr.filter((t) => t[0] >= 1 && g(t, 'L') >= 0.01 && t[I('cut')] === 'none' && g(t, 'JcE') < 1e-4).length;
  return { seed: r.seed, c0, out, arm, pushed, exS, amS: ov('amS', 100), amE: ov('amE', 80), re, reW, ghost };
}
// 모든 맞은 판: 손 목표 한 스텝 뜀 · 굳은 채(거둠 시계가 안 흐른 거둠 스텝이 이어진 최고) · 탭 끝 · 상처 수
function every(r, I) {
  const tr = r.tr; let fr = 0, best = 0; for (let i = 1; i < tr.length; i++) { const t = tr[i], p = tr[i - 1]; const st = t[I('phase')] === 'recover' && p[I('phase')] === 'recover' && t[I('tpT')] != null && t[I('tpT')] <= p[I('tpT')] + 1e-9; fr = st ? fr + 1 : 0; best = Math.max(best, fr); }
  const ph = Math.max(0, ...tr.map((t) => t[I('pHold')] ?? 0));
  return { dHT: r.dHT ?? 0, dHTk: r.dHTk, frozen: best / 120, pHold: ph, tapEnd: r.tapEnd == null ? 999 : r.tapEnd / 120, wounds: r.wounds.length, sev: r.wounds.reduce((a, x) => a + (x.sev ?? 0), 0), multi: r.wounds.length >= 2 ? 1 : 0, seed: r.seed };
}
const rows = [];
for (const w of ['rapier', 'longsword']) for (const m of SC) {
  const B = load(bn, w, m), X = load(xn, w, m); if (!B.cols || !X.cols) continue; const IB = (n) => B.cols.indexOf(n), IX = (n) => X.cols.indexOf(n);
  const Lm = (r, I) => Math.max(0, ...r.tr.map((t) => t[I('L')] ?? 0));
  const D = new Set(B.runs.filter((r) => r.led?.stuck && r.tr.some((t) => t[IB('cut')] === 'stuck') && Lm(r, IB) >= 0.03).map((r) => r.seed));
  const o = { cell: `${w}_${m}`, deep: D.size };
  for (const [nm, S, I] of [['b', B, IB], ['x', X, IX]]) {
    const R = S.runs.filter((r) => D.has(r.seed)).map((r) => one(r, I)); const st = R.filter((x) => x.c0 != null);
    const sum = (k) => R.reduce((a, x) => a + (x[k] || 0), 0);
    const E = S.runs.filter((r) => r.hitK != null).map((r) => every(r, I));
    const mx = (k) => +Math.max(0, ...E.map((x) => x[k])).toFixed(3);
    const dh = E.reduce((a, x) => (x.dHT > a.dHT ? x : a), { dHT: 0 });
    o[nm] = { n: R.length, W1: `${R.filter((x) => x.arm).length}/${st.length}`, pushed: `${R.filter((x) => x.pushed).length}/${R.length}`, pushPct: +(100 * R.filter((x) => x.pushed).length / Math.max(1, R.length)).toFixed(1),
      exMed: q(R.flatMap((x) => x.exS)), exMax: q(R.flatMap((x) => x.exS), 1), amS: sum('amS'), amE: sum('amE'), re02: R.filter((x) => x.re > 0).length, reW02: R.filter((x) => x.reW > 0).length, ghost: sum('ghost'),
      hits: E.length, wounds: E.reduce((a, x) => a + x.wounds, 0), multi: E.reduce((a, x) => a + x.multi, 0), sev: +E.reduce((a, x) => a + x.sev, 0).toFixed(2), dHTmax: mx('dHT'), dHTat: dh.seed ? `${dh.seed}:${JSON.stringify(dh.dHTk)}` : null, frozen: mx('frozen'), pHold: mx('pHold'), tapEnd: mx('tapEnd'),
      fellP: S.runs.filter((r) => D.has(r.seed) && r.fellP != null).length };
  }
  rows.push(o);
}
for (const o of rows) { console.log(o.cell, 'deep', o.deep); for (const k of ['b', 'x']) console.log(' ', k, Object.entries(o[k]).map(([a, b]) => `${a}=${b}`).join(' ')); }
