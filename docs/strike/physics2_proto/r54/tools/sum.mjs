// r54 표: J1 (관절 × 칸) · J2 · J3 · 상한 닿음
import { readFileSync, existsSync } from 'node:fs';
const R = process.argv[2], rd = (p) => JSON.parse(readFileSync(p, 'utf8'));
const JN = ['uarmS', 'farmS', 'uarmO', 'farmO', 'sword'];
const groups = { fight: ['fight_7', 'fight_8', 'fight_9'], stroke: ['longsword', 'rapier'].flatMap((w) => ['diagR', 'vert', 'horizR', 'riseR'].map((f) => `stroke_${w}_${f}`)), stand: ['stand_longsword', 'stand_rapier'] };
const pc = (a, b) => (b ? ((100 * a) / b).toFixed(2) : '-');
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
console.log('## J1 — 관절 × 장면: 요구 넘은 % · 전달 넘은 % · 전달 >1.05L 스텝 수 · 전달 최고 N·m · 잰 스텝/스텝');
const J1 = {};
for (const [g, files] of Object.entries(groups)) for (const c of ['base', 'cap']) {
  const acc = {}; const cap = {};
  for (const fn of files) for (const S of rd(`${R}/out/hon_${c}/${fn}.json`)) {
    for (const j of JN) { const x = S.joints?.[j]; if (!x) continue; const a = (acc[j] ||= { n: 0, over: 0, mN: 0, mOver: 0, m105: 0, peak: 0, limit: x.limit }); a.n += x.n; a.over += x.over; a.mN += x.mN; a.mOver += x.mOver; a.m105 += x.mOver105; a.peak = Math.max(a.peak, x.measPeak); }
    for (const [j, h] of Object.entries(S.capHit ?? {})) { const a = (cap[j] ||= { n: 0, hit: 0, tags: {} }); a.n += h.n; a.hit += h.hit; for (const [t, k] of Object.entries(h.tags)) a.tags[t] = (a.tags[t] || 0) + k; }
  }
  J1[g + c] = { acc, cap };
}
for (const g of Object.keys(groups)) for (const j of JN) { const b = J1[g + 'base'].acc[j], p = J1[g + 'cap'].acc[j]; if (!b) continue; console.log(`${g} ${j} (L ${b.limit}): 바탕 ${pc(b.over, b.n)} · ${pc(b.mOver, b.mN)} · ${b.m105} · ${b.peak.toFixed(0)} · ${b.mN}/${b.n}  |  실험 ${pc(p.over, p.n)} · ${pc(p.mOver, p.mN)} · ${p.m105} · ${p.peak.toFixed(0)} · ${p.mN}/${p.n}`); }
console.log('\n## 상한 닿음 (다시 센 모터 요구가 상한을 넘은 스텝 몫 · 이름표 상위)');
for (const g of Object.keys(groups)) for (const c of ['base', 'cap']) for (const [j, a] of Object.entries(J1[g + c].cap)) { const top = Object.entries(a.tags).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([t, k]) => `${t} ${k}`).join(', '); console.log(`${g} ${c} ${j}: ${pc(a.hit, a.n)} % (${a.hit}/${a.n}) ${top}`); }
console.log('\n## J2 — 밖 힘 몫 · 일 몫 · 자리 놓기 부름 · 질량 바뀜 · 짝 없는 힘');
for (const [g, files] of Object.entries(groups)) { const row = {}; for (const c of ['base', 'cap']) { let fs = 0, ws = 0, k = 0, calls = 0, un = 0, mch = 0, ms = 0, aid = 0; for (const fn of files) for (const S of rd(`${R}/out/hon_${c}/${fn}.json`)) { fs += S.forceShare; ws += S.workShare; k++; calls += S.place?.calls ?? 0; un += S.cats?.unpaired?.Fimp ?? 0; aid += S.cats?.aid?.Fimp ?? 0; for (const d of Object.values(S.dyn ?? {})) { if (d.m[1] - d.m[0] > 1e-9) mch++; ms += d.m[0]; } } row[c] = `힘 몫 평균 ${(100 * fs / k).toFixed(3)} % · 일 몫 ${(100 * ws / k).toFixed(3)} % · 자리 놓기 ${calls} · 질량 바뀐 몸 ${mch} · 질량 합 ${ms.toFixed(2)} · 짝 없는 ${un.toFixed(2)} · 도움 ${aid.toFixed(2)} N·s`; } console.log(`${g}: 바탕 ${row.base}\n${' '.repeat(g.length)}  실험 ${row.cap}`); }
console.log('\n## J3 — 베기 칼끝 최고 (honesty stroke · m/s)');
for (const w of ['longsword', 'rapier']) console.log(w, ['diagR', 'vert', 'horizR', 'riseR'].map((f) => `${f} ${rd(`${R}/out/hon_base/stroke_${w}_${f}.json`)[0].stab.tipSpeedMax}→${rd(`${R}/out/hon_cap/stroke_${w}_${f}.json`)[0].stab.tipSpeedMax}`).join(' · '));
console.log('## J3 — swing_feel 칼끝 최고 평균 (21 획 · 패드 빠르기별)');
for (const w of ['longsword', 'rapier']) { const b = rd(`${R}/out/hon_base/swing_${w}.json`).out.bySpeed, p = rd(`${R}/out/hon_cap/swing_${w}.json`).out.bySpeed; console.log(w, Object.keys(b).map((v) => `패드 ${v}: ${b[v].tipPeak}→${p[v].tipPeak} (최대 ${b[v].tipPeakMax}→${p[v].tipPeakMax} · 닿기 ${b[v].tPeak}→${p[v].tPeak} s)`).join(' · ')); }
console.log('\n## J3 — 싸움 48 판 (긴칼 · 레이피어)');
const F = {}; for (const c of ['base', 'cap']) { const z = { falls: 0, self: 0, fD: 0, sD: 0, wounds: 0, wE: [], wTip: [], deaths: 0, fd: 0, secs: 0, fights: 0, strokes: 0, clash: 0 }; for (const o of [0, 300]) { const j = rd(`${R}/out/fall_${c}_${o}.json`); z.falls += j.nFalls; z.self += j.nSelf; z.fD += j.nFallsD; z.sD += j.nSelfD; z.wounds += j.cost.wounds; z.wE.push(...j.X54.wE); z.wTip.push(...j.X54.wTip); z.deaths += j.cost.deaths; z.fd += j.cost.fightsDeath; z.secs += j.cost.secs; z.fights += j.cost.fights; z.strokes += j.cost.strokes; z.clash += j.X54.clashes.reduce((a, b) => a + b, 0); } F[c] = z; }
for (const c of ['base', 'cap']) { const z = F[c]; console.log(`${c}: 넘어짐 ${z.falls} (따로 ${z.fD}) · 상처 없는 ${z.self} (따로 ${z.sD}) · 맞음 ${z.wounds} · 판정 에너지 가운데 ${med(z.wE).toFixed(1)} J · 맞을 때 친 쪽 칼끝 가운데 ${med(z.wTip).toFixed(2)} m/s · 죽음 ${z.deaths} (판 ${z.fd}) · 판 길이 평균 ${(z.secs / z.fights).toFixed(2)} s · 획 ${z.strokes} · 칼 맞부딪힘 ${z.clash} (판당 ${(z.clash / z.fights).toFixed(1)})`); }
