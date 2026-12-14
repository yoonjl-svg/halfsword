// wound_sum.mjs — wound_ctx.mjs 가 낸 줄을 칸 둘로 견줌 (재기만): node wound_sum.mjs <폴더> <바탕 이름> <후보 이름> [무기=longsword]
import fs from 'fs';
const [dir, B, C, W = 'longsword'] = process.argv.slice(2);
const rd = (tag) => fs.readdirSync(dir).filter((f) => f.startsWith(`wc_${tag}_`)).sort().flatMap((f) => fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
const Rb = rd(B), Rc = rd(C); const mb = new Map(Rb.map((r) => [r.seed, r])); const pairs = Rc.filter((r) => mb.has(r.seed)).map((r) => [mb.get(r.seed), r]);
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '–');
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
console.log(`# ${W} — 짝 ${pairs.length} 판 · ${B} → ${C}`);
for (const foe of [null, 'rapier', 'zweihander', 'longsword']) {
  const sel = pairs.filter(([b]) => { const o = b.P.w === W ? b.E.w : b.P.w; return (b.P.w === W || b.E.w === W) && (!foe || o === foe); }); if (!sel.length) continue;
  const side = (r) => (r.P.w === W ? r.P : r.E), other = (r) => (r.P.w === W ? r.E : r.P);
  const line = (i) => { const R = sel.map((p) => p[i]); const wd = R.flatMap((r) => r.wounds.filter((w) => w.w === W && !(r.P.w === W && r.E.w === W && false))); const tk = R.flatMap((r) => r.wounds.filter((w) => w.w !== W));
    const by = (k) => { const o = {}; for (const w of wd) { (o[w[k]] ||= { n: 0, sev: 0 }); o[w[k]].n++; o[w[k]].sev += w.sev; } return Object.entries(o).sort((a, b) => b[1].sev - a[1].sev).map(([k2, v]) => `${k2} ${v.n}/${v.sev.toFixed(0)}`).join(' · '); };
    return { n: wd.length, sev: wd.reduce((p, w) => p + w.sev, 0), sevPer: mean(wd.map((w) => w.sev)), e: mean(wd.map((w) => w.e)), gap: mean(wd.map((w) => w.gap)), gapQ: [q(wd.map((w) => w.gap), 0.25), q(wd.map((w) => w.gap), 0.5), q(wd.map((w) => w.gap), 0.75)], aClose: mean(wd.map((w) => w.aClose)), vClose: mean(wd.map((w) => w.vClose)), cmd: mean(wd.map((w) => w.cmd)), walkAtHit: mean(wd.map((w) => (w.walking ? 1 : 0))), stickFwd: mean(wd.map((w) => (w.stickY > 0.05 ? 1 : 0))), stickBack: mean(wd.map((w) => (w.stickY < -0.05 ? 1 : 0))),
      tookN: tk.length, tookSev: tk.reduce((p, w) => p + w.sev, 0), gapAvg: mean(R.map((r) => r.gapAvg)), nearT: mean(R.map((r) => r.nearT)), walkFrac: mean(R.map((r) => side(r).walkFrac)), spAvg: mean(R.map((r) => side(r).spAvg)), foeWalk: mean(R.map((r) => other(r).walkFrac)), byType: by('type'), byZone: by('zone'), firstT: mean(R.map((r) => r.wounds.find((w) => w.w === W)?.t).filter((x) => x != null)) }; };
  const b = line(0), c = line(1);
  console.log(`\n## 대 ${foe ?? '모두'} (${sel.length} 판)`);
  const row = (name, k, d = 2) => console.log(`- ${name}: ${typeof b[k] === 'number' ? b[k].toFixed(d) : b[k]} → ${typeof c[k] === 'number' ? c[k].toFixed(d) : c[k]}`);
  row('준 상처 수', 'n', 0); row('준 세기 합', 'sev', 0); row('상처 하나의 세기', 'sevPer', 3); row('상처 하나의 에너지(J)', 'e', 1);
  row('상처 때 가슴 사이 거리(m · 평균)', 'gap'); console.log(`- 상처 때 거리(1/4 · 가운데 · 3/4): ${b.gapQ.map(f2).join(' / ')} → ${c.gapQ.map(f2).join(' / ')}`);
  row('상처 때 친 몸이 다가가던 빠르기(m/s)', 'aClose', 3); row('상처 때 맞은 몸이 다가오던 빠르기(m/s)', 'vClose', 3); row('상처 때 조종 속도(m/s)', 'cmd', 3); row('상처 때 걷는 중이던 몫', 'walkAtHit'); row('상처 때 스틱 앞 몫', 'stickFwd'); row('상처 때 스틱 뒤 몫', 'stickBack');
  row('받은 상처 수', 'tookN', 0); row('받은 세기 합', 'tookSev', 0); row('판 평균 거리(m)', 'gapAvg', 3); row('2 m 안에 머문 시간(s)', 'nearT'); row('걷는 중이던 시간 몫', 'walkFrac', 3); row('골반 빠르기 평균(m/s)', 'spAvg', 3); row('상대가 걷는 중이던 몫', 'foeWalk', 3); row('첫 상처를 낸 때(s)', 'firstT');
  console.log(`- 꼴마다(수/세기): ${b.byType}  →  ${c.byType}`); console.log(`- 자리마다(수/세기): ${b.byZone}  →  ${c.byZone}`);
}
// 덧붙임: 친 몸의 스틱 쪽 · 다가가던 빠르기 구간으로 가름 (상처 하나의 세기는 다가가던 빠르기를 따라 오른다 — 어느 구간의 상처가 줄었는지 본다)
{
  const W2 = (R) => R.flatMap((r) => r.wounds.filter((w) => w.w === W));
  const wb = W2(pairs.map((p) => p[0])), wc = W2(pairs.map((p) => p[1]));
  const sum = (a, k) => a.reduce((p, w) => p + w[k], 0);
  console.log(`\n## 친 몸의 스틱 쪽으로 가름 (수 · 세기 합 · 상처 하나의 세기 · 에너지 J · 다가가던 빠르기 m/s · 조종 속도 m/s)`);
  for (const [name, f] of [['스틱 뒤', (w) => w.stickY < -0.05], ['스틱 앞', (w) => w.stickY > 0.05], ['스틱 0', (w) => Math.abs(w.stickY) <= 0.05]]) {
    const s = (a) => { const x = a.filter(f); return `${x.length} · ${sum(x, 'sev').toFixed(0)} · ${mean(x.map((w) => w.sev)).toFixed(3)} · ${mean(x.map((w) => w.e)).toFixed(1)} · ${mean(x.map((w) => w.aClose)).toFixed(3)} · ${mean(x.map((w) => w.cmd)).toFixed(3)}`; };
    console.log(`- ${name}: ${s(wb)}  →  ${s(wc)}`);
  }
  console.log(`\n## 다가가던 빠르기 구간으로 가름 (수 / 상처 하나의 세기)`);
  for (const [a, b] of [[-9, 0], [0, 0.3], [0.3, 0.6], [0.6, 0.9], [0.9, 9]]) { const s = (x) => { const y = x.filter((w) => w.aClose >= a && w.aClose < b); return `${y.length} / ${mean(y.map((w) => w.sev)).toFixed(2)}`; }; console.log(`- ${a === -9 ? '물러나는 중' : a + ' ~ ' + (b === 9 ? '' : b)} m/s: ${s(wb)}  →  ${s(wc)}`); }
}
