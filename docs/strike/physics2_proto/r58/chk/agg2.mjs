// agg2: 조건별 반사실 요약 (2 s · 4 s · 잣대 두 가지)
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((p) => JSON.parse(readFileSync(p, 'utf8'))).filter((r) => r.judge);
const by = {};
for (const r of rows) {
  const c = r.judge.cond, o = r.cf, b = r.base; if (!o) continue;
  const g = (by[c] ||= { n: 0, standAtJ: 0, same: 0, fell2: 0, fell2strict: 0, fell4: 0, stood2: [], other: 0, cleared2: 0, cleared4: 0, act2: 0, lateAtk2: 0, def2: 0, still4: 0, base2low: 0 });
  g.n++; if (r.sameUntilJudge === true) g.same++;
  if (r.judge.realAtJudge) continue;
  g.standAtJ++;
  const f2 = o.realT != null && o.realT < 2.0;
  const f2s = f2 || (o.minP2 ?? 9) < 0.475 || (o.maxT2 ?? 0) > 55; // 줄의 잣대: 55°
  if (f2) g.fell2++; if (f2s) g.fell2strict++;
  if (o.realT != null) g.fell4++;
  const sc = Object.keys(r.supC || {}).filter((k) => k !== c); if (sc.length) g.other++;
  if (!f2) {
    const a2 = o.at2 || {}, a4 = o.at4 || {};
    g.stood2.push({ seed: r.seed, minP2: o.minP2 && +o.minP2.toFixed(3), maxT2: o.maxT2 && +o.maxT2.toFixed(1), clearT: o.clearT, atkT: o.attackT, a2: `${a2.c || '-'} st${a2.steps} atk${a2.atk} def${a2.def} bal${a2.bal}`, a4: `${a4.st} ${a4.c || '-'} p${a4.p} t${a4.tilt} st${a4.steps} atk${a4.atk} def${a4.def} bal${a4.bal}`, real4: o.realT, supC: r.supC, otherKO: r.otherKO });
    if (o.clearT != null && o.clearT < 2) g.cleared2++;
    if (o.clearT != null) g.cleared4++;
    if ((a2.atk || 0) + (a2.def || 0) > 0 || a2.steps > 0) g.act2++;
    if (o.attackT != null && o.attackT >= 0.3 && o.attackT < 2) g.lateAtk2++;
    if ((a2.def || 0) > 0) g.def2++;
    if (a4.c) g.still4++;
  }
}
for (const [c, g] of Object.entries(by)) {
  const { stood2, ...rest } = g;
  console.log(c, JSON.stringify(rest));
  if (process.env.V) for (const s of stood2) console.log('   ', JSON.stringify(s));
}
