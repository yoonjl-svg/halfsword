// 선임의 가름 — 판마다 상처 · 죽음 · 넘어짐을 같은 씨앗끼리 짝지어 (바탕 대 앞으로만 1.4)
import fs from 'fs';
const O = process.argv[2];
const rd = c => ['4001', '4097'].flatMap(s => fs.readFileSync(`${O}/ft_${c}_${s}.txt`, 'utf8').split('\n').filter(l => l.startsWith('{"seed"')).map(l => JSON.parse(l)));
const B = rd('base'), C = rd('c14b'); const n = Math.min(B.length, C.length);
console.log('판', B.length, C.length, '씨앗 맞음', B.every((r, i) => r.seed === C[i]?.seed));
const st = (name, f) => { const d = []; let sb = 0, sc = 0; for (let i = 0; i < n; i++) { const x = f(B[i]), y = f(C[i]); sb += x; sc += y; d.push(y - x); } const m = d.reduce((a, v) => a + v, 0) / n, sd = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / (n - 1)), se = sd / Math.sqrt(n); console.log(`${name}: ${+sb.toFixed(1)} → ${+sc.toFixed(1)} (${sb ? ((sc / sb - 1) * 100).toFixed(0) : '-'} % · 판마다 ${m.toFixed(3)} ± ${se.toFixed(3)} · z ${(m / se).toFixed(2)})`); };
st('난 상처(벤 · 찌른)', r => r.wounds); st('상처 세기 합', r => r.sev); st('무딘 맞음', r => r.blunt); st('넘어짐', r => r.downs); st('죽음이 난 판', r => r.dead ? 1 : 0); st('1.5 m 안 시간(s)', r => r.near);
const tf = X => { const a = X.filter(r => r.tFirst != null).map(r => r.tFirst).sort((a, b) => a - b); return `${a[Math.floor(a.length / 2)]} s (상처가 난 판 ${a.length})`; };
console.log('첫 상처까지 가운데값: 바탕', tf(B), '· 앞으로만 1.4', tf(C));
const td = X => { const a = X.filter(r => r.tDead != null).map(r => r.tDead).sort((a, b) => a - b); return a.length ? `${a[Math.floor(a.length / 2)]} s (${a.length} 판)` : '-'; };
console.log('죽음까지 가운데값: 바탕', td(B), '· 앞으로만 1.4', td(C));
const per = X => (X.reduce((a, r) => a + r.downs, 0) / Math.max(1, X.reduce((a, r) => a + r.wounds, 0))).toFixed(3);
console.log('상처 하나마다 넘어짐: 바탕', per(B), '· 앞으로만 1.4', per(C));
