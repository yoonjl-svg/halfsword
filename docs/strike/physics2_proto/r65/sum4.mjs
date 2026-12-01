// 선임의 가름 — 걷는 한도 1.4 : 밀치기(판마다) · 넘어짐을 묶음마다와 합쳐서 · 짝지은 차이의 평균과 그 흔들림(같은 씨앗끼리 견줌)
import fs from 'fs';
const [O1, O2, O3] = process.argv.slice(2);
const rd = f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"seed"')).map(l => JSON.parse(l));
const sets = [['씨앗 1~24', `${O1}/cc_base.txt`, `${O1}/cc_c14.txt`], ['씨앗 9801~9824', `${O2}/cc_base_9801.txt`, `${O2}/cc_c14_9801.txt`], ['씨앗 9825~9920', `${O3}/cc_base_9825.txt`, `${O3}/cc_c14_9825.txt`]];
const all = { B: [], C: [] }, unseen = { B: [], C: [] };
const stat = (B, C, k) => { const n = Math.min(B.length, C.length); const d = []; for (let i = 0; i < n; i++) d.push((C[i][k] || 0) - (B[i][k] || 0)); const m = d.reduce((a, b) => a + b, 0) / n; const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { sumB: B.reduce((a, r) => a + (r[k] || 0), 0), sumC: C.reduce((a, r) => a + (r[k] || 0), 0), n, mean: +m.toFixed(3), se: +(sd / Math.sqrt(n)).toFixed(3), z: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
const line = (tag, B, C) => { const out = [tag, `판 ${B.length}/${C.length}`]; for (const k of ['shove', 'press', 'held', 'downs', 'near1']) { const s = stat(B, C, k); out.push(`${k} ${typeof s.sumB === 'number' ? +s.sumB.toFixed(1) : s.sumB} → ${+s.sumC.toFixed(1)} (판마다 차이 ${s.mean} ± ${s.se} · z ${s.z})`); } console.log(out.join(' | ')); console.log(`   밀치기가 난 판: 바탕 ${B.filter(r => r.shove > 0).length} · 1.4 ${C.filter(r => r.shove > 0).length}`); };
sets.forEach(([tag, fb, fc], i) => { const B = rd(fb), C = rd(fc); line(tag, B, C); all.B.push(...B); all.C.push(...C); if (i > 0) { unseen.B.push(...B); unseen.C.push(...C); } });
line('안 본 판 합(9801~9920)', unseen.B, unseen.C); line('모두 합', all.B, all.C);
const fj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const F = [['72 판(앞 · offset 600 등)', null, null], ['24 판 offset 9760', `${O2}/fall_base_9760.json`, `${O2}/fall_c14_9760.json`], ['48 판 offset 9930', `${O3}/fall_base_9930.json`, `${O3}/fall_c14_9930.json`]];
let tb = 0, tc = 0, sb = 0, sc = 0, nf = 0;
for (const [tag, fb, fc] of F) { if (!fb) continue; const b = fj(fb), c = fj(fc); tb += b.nFalls; tc += c.nFalls; sb += b.nSelf; sc += c.nSelf; nf += b.fights; console.log(`넘어짐 ${tag}: ${b.nFalls} → ${c.nFalls} · 스스로 ${b.nSelf} → ${c.nSelf} · 몸이 선 시간(분) ${b.bodyMin.stand.toFixed(1)} → ${c.bodyMin.stand.toFixed(1)}`);
  const cause = j => { const m = {}; for (const f of j.falls) { const k = f.cause ?? f.why ?? f.kind ?? f.rule ?? '?'; m[k] = (m[k] || 0) + 1; } return JSON.stringify(m); };
  console.log('   까닭 바탕', cause(b), '· 1.4', cause(c)); }
console.log(`넘어짐 안 본 판 합 ${nf} 판: ${tb} → ${tc} · 스스로 ${sb} → ${sc}`);
if (fs.existsSync(`${O3}/fall_base_9930.json`)) console.log('falls[0] keys', Object.keys(fj(`${O3}/fall_base_9930.json`).falls[0]).join(','));
