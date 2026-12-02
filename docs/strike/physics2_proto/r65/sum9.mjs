// 선임의 가름 — 세 칸(바탕 · 방향 없이 1.4 · 앞으로만 1.4)을 묶음 둘(앞 792 판 · 새 576 판)과 합 1368 판으로: 넘어짐을 판마다 평균과 그 흔들림으로(짝짓지 않은 견줌도 함께)
import fs from 'fs';
const R = process.argv[2];
const A = [['out2', 9760], ['out3', 9930], ['out5', 9100], ['out5', 9200], ['out5', 9300], ...[9000, 9050, 9150, 9250, 9350, 9400, 9450, 9550, 3000, 3100, 3200, 3300].map(o => ['out6', o])];
const B = [4000, 4050, 4100, 4150, 4200, 4250, 4300, 4350, 4400, 4450, 4500, 4550].map(o => ['out9', o]);
const file = (c, d, o) => c === 'c14b' && d !== 'out9' ? `${R}/out7/fall_c14b_${o}.json` : `${R}/${d}/fall_${c}_${o}.json`;
const per = (c, sets, pred) => { const v = []; for (const [d, o] of sets) { const j = JSON.parse(fs.readFileSync(file(c, d, o), 'utf8')); const m = new Map(); for (const f of j.falls) if (pred(f)) m.set(f.seed, (m.get(f.seed) || 0) + 1); for (let i = 1; i <= j.fights; i++) v.push(m.get(o + i) || 0); } return v; };
const ms = v => { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { n, sum: v.reduce((a, b) => a + b, 0), m, se: sd / Math.sqrt(n) }; };
const preds = { '모든 넘어짐': f => true, '제풀에 넘어짐': f => f.self, '맞거나 밀려': f => !f.self };
for (const [pn, p] of Object.entries(preds)) {
  console.log(`\n[${pn}]`);
  for (const [tag, sets] of [['앞 792 판', A], ['새 576 판', B], ['합 1368 판', [...A, ...B]]]) {
    const b = per('base', sets, p), s = ms(b); const out = [`${tag}: 바탕 ${s.sum} (판마다 ${s.m.toFixed(3)})`];
    for (const c of ['c14', 'c14b']) { const v = per(c, sets, p), t = ms(v); const d = v.map((x, i) => x - b[i]), dm = ms(d); const unp = (t.m - s.m) / Math.hypot(t.se, s.se); out.push(`${c === 'c14' ? '방향 없이' : '앞으로만'} ${t.sum} (${((t.sum / s.sum - 1) * 100).toFixed(1)} % · 짝 z ${(dm.m / dm.se).toFixed(2)} · 안 짝 z ${unp.toFixed(2)})`); }
    console.log('  ' + out.join(' | '));
  }
}
