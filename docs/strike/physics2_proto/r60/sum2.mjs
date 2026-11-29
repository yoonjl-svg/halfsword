// r59 반박 요약: node sum2.mjs <base.json> <cf.json>
import { readFileSync } from 'node:fs';
const [bf, cf] = process.argv.slice(2);
const B = JSON.parse(readFileSync(bf)), X = JSON.parse(readFileSync(cf)); const C = B.cols; const I = (n) => C.indexOf(n); const DT = 1 / 120;
const q = (a, p = 0.5) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return +(b[l] + (b[h] - b[l]) * (i - l)).toFixed(4); };
const at = (r, rel, n) => r.tr.find((t) => t[0] === rel)?.[I(n)] ?? null;
const Lmax = (r) => Math.max(0, ...r.tr.map((t) => t[I('L')] ?? 0));
const deep = (r) => r.led?.stuck && r.tr.some((t) => t[I('cut')] === 'stuck') && Lmax(r) >= 0.03;
const D = B.runs.filter(deep);
const stepMove = (r, a, b) => { let m = 0, at_ = null; for (let i = 1; i < r.tr.length; i++) { const t = r.tr[i], p = r.tr[i - 1]; if (t[0] < a || t[0] > b || p[0] !== t[0] - 1) continue; const d = Math.hypot(t[I('tipX')] - p[I('tipX')], t[I('tipY')] - p[I('tipY')], t[I('tipZ')] - p[I('tipZ')]); if (d > m) { m = d; at_ = t[0]; } } return { m, at: at_ }; };
const fellE = (r) => r.tr.some((t) => t[0] <= 192 && t[I('Estate')] !== 'stand' && t[I('Estate')] !== 'kneel');
const rows = [];
for (const b of D) {
  const r = X.runs.find((x) => x.seed === b.seed); if (!r) continue;
  const c0 = r.cfRel ?? null; if (c0 == null) { rows.push({ seed: b.seed, noCf: true }); continue; }
  const same = b.hitK === r.hitK && at(b, c0, 'hsh') != null && at(b, c0, 'hsh') === at(r, c0, 'hsh');
  const oT = r.tr.find((t) => t[0] > c0 && (t[I('L')] ?? 0) < 0.005); const out = oT ? oT[0] : null;
  const arm = out != null && out - c0 <= 48 && (r.relK == null || out < r.relK);
  const W = r.tr.filter((t) => t[0] >= c0 + 1 && t[0] <= c0 + 96), Wb = b.tr.filter((t) => t[0] >= c0 + 1 && t[0] <= c0 + 96);
  const W2 = W.filter((t) => t[0] >= c0 + 3), Wb2 = Wb.filter((t) => t[0] >= c0 + 3);
  const pk = (A, n) => Math.max(0, ...A.map((t) => t[I(n)] ?? 0)); const ov = (A, n, L) => A.filter((t) => (t[I(n)] ?? 0) > L).length;
  const mv = stepMove(r, c0 + 1, c0 + 96), mvb = stepMove(b, c0 + 1, c0 + 96);
  const reb = b.relK != null ? stepMove(b, b.relK, b.relK) : null;
  const strikesAfter = r.strikes.filter((s) => out != null && s.k > r.hitK + out && s.k <= r.hitK + out + 24).length;
  rows.push({ seed: b.seed, same, c0, Lc0: at(r, c0, 'L'), Lmax: Lmax(b), out, arm, relK: r.relK, t: arm ? (out - c0) * DT : null,
    amS: pk(W, 'amS'), amS2: pk(W2, 'amS'), amSb: pk(Wb, 'amS'), amE: pk(W, 'amE'), amE2: pk(W2, 'amE'), amEb: pk(Wb, 'amE'),
    ovS: ov(W, 'amS', 100), ovS2: ov(W2, 'amS', 100), ovSb: ov(Wb, 'amS', 100), ovE: ov(W, 'amE', 80), ovE2: ov(W2, 'amE', 80), ovEb: ov(Wb, 'amE', 80), wr: pk(W, 'tauWr'), wrb: pk(Wb, 'tauWr'),
    mv: mv.m, mvAt: mv.at, mvb: mvb.m, mvRel: reb?.m ?? null, fellP: r.fellP, fellPb: b.fellP, fellE: fellE(r), fellEb: fellE(b), re02: strikesAfter, re02flag: r.reHit != null && r.outK != null && r.reHit - r.outK <= 24,
    grip: at(r, c0, 'grip'), dEp: at(r, c0 + 48, 'dEpel'), relInWin: r.relK != null && r.relK <= c0 + 96 });
}
const R = rows.filter((x) => !x.noCf); const A = R.filter((x) => x.arm);
const pct = (n) => `${n}/${R.length} = ${(100 * n / Math.max(1, R.length)).toFixed(0)} %`;
console.log(`== ${B.w} cf ${X.cf} @${X.cfAt} walk ${cf.includes('w_') ? 'yes' : 'no'}: 든 판 ${D.length} (반사실 못 건 ${rows.length - R.length}) · 걸기 앞 같음 ${R.filter((x) => x.same).length}/${R.length}`);
console.log(`  팔로 0.4 s 안 빠짐 ${pct(A.length)} · 때 가운데 ${q(A.map((x) => x.t))} s · 풀기 돎(창 안) ${R.filter((x) => x.relInWin).length} · 0.8 s 안 못 빠짐 ${R.filter((x) => x.out == null || x.out > x.c0 + 96).length} · 시작 때 몸 안 칼 ${q(R.map((x) => x.Lc0))} · Lmax 가운데 ${q(R.map((x) => x.Lmax))}`);
console.log(`  어깨(각운동량) 최고 가운데/최고 ${q(R.map((x) => x.amS))}/${q(R.map((x) => x.amS), 1)} · 첫 두 스텝 빼고 ${q(R.map((x) => x.amS2))}/${q(R.map((x) => x.amS2), 1)} · >100 스텝 ${R.reduce((a, x) => a + x.ovS, 0)} (첫 두 스텝 빼고 ${R.reduce((a, x) => a + x.ovS2, 0)}) · 바탕 같은 창 ${q(R.map((x) => x.amSb))}/${q(R.map((x) => x.amSb), 1)} 넘음 ${R.reduce((a, x) => a + x.ovSb, 0)}`);
console.log(`  팔꿈치(각운동량 · 경첩축) ${q(R.map((x) => x.amE))}/${q(R.map((x) => x.amE), 1)} · 첫 두 스텝 빼고 ${q(R.map((x) => x.amE2))}/${q(R.map((x) => x.amE2), 1)} · >80 스텝 ${R.reduce((a, x) => a + x.ovE, 0)} (빼고 ${R.reduce((a, x) => a + x.ovE2, 0)}) · 바탕 ${q(R.map((x) => x.amEb))}/${q(R.map((x) => x.amEb), 1)} 넘음 ${R.reduce((a, x) => a + x.ovEb, 0)} · 손목 최고 ${q(R.map((x) => x.wr), 1)} (바탕 ${q(R.map((x) => x.wrb), 1)})`);
console.log(`  한 스텝 칼끝 움직임 최고(창 0.8 s) 가운데/최고 ${q(R.map((x) => x.mv))}/${q(R.map((x) => x.mv), 1)} m · 바탕 같은 창 ${q(R.map((x) => x.mvb))}/${q(R.map((x) => x.mvb), 1)} · 바탕 풀기 스텝 ${q(R.map((x) => x.mvRel))}/${q(R.map((x) => x.mvRel), 1)}`);
console.log(`  찌른 쪽 넘어짐 ${R.filter((x) => x.fellP != null).length} (바탕 ${R.filter((x) => x.fellPb != null).length}) · 과녁 넘어짐 1.6 s ${R.filter((x) => x.fellE).length} (바탕 ${R.filter((x) => x.fellEb).length}) · 빠진 뒤 0.2 s 안 다시 strike 판 ${R.filter((x) => x.re02 > 0).length} (부름 ${R.reduce((a, x) => a + x.re02, 0)}) · 두 손 쥠 ${R.filter((x) => x.grip).length}`);
const Dp = R.filter((x) => x.Lmax >= 0.2); console.log(`  깊이 20 cm 넘음 ${Dp.length} 판: 팔로 빠짐 ${Dp.filter((x) => x.arm).length} · 때 ${q(Dp.filter((x) => x.arm).map((x) => x.t))}`);
const Ef = R.filter((x) => x.fellEb || x.fellE); console.log(`  과녁이 넘어진 판 ${Ef.length}: 팔로 빠짐 ${Ef.filter((x) => x.arm).length}`);
for (const x of R.filter((x) => !x.arm || !x.same)) console.log(`    ${x.seed} same ${x.same} c0 ${x.c0} Lc0 ${x.Lc0} out ${x.out} rel ${x.relK}`);
