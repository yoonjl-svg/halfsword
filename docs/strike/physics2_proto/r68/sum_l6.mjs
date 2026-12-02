// 선임의 가름 — run_l6.sh 의 넘어짐(판마다 평균과 흔들림 · 짝짓지 않은 z): node sum_l6.mjs <l6 폴더> [칸 이름 …]
import fs from 'fs';
const R = process.argv[2], cells = process.argv.slice(3).length ? process.argv.slice(3) : ['base', 'a2'];
const offs = process.env.OFFS ? process.env.OFFS.trim().split(/\s+/).map(Number) : [5000, 5050, 5100, 5150, 5200, 5250, 5300, 5350, 5400, 5450, 5500, 5550];
const per = (c, pred) => { const v = []; for (const o of offs) { const p = `${R}/fall_${c}_${o}.json`; if (!fs.existsSync(p)) continue; const j = JSON.parse(fs.readFileSync(p, 'utf8')); const m = new Map(); for (const f of j.falls) if (pred(f)) m.set(f.seed, (m.get(f.seed) || 0) + 1); for (let i = 1; i <= j.fights; i++) v.push(m.get(o + i) || 0); } return v; };
const ms = (v) => { const n = v.length, s = v.reduce((a, b) => a + b, 0), m = s / n; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { n, s, m, se: sd / Math.sqrt(n) }; };
const preds = { '모든 넘어짐': () => true, '제풀에 넘어짐': (f) => f.self, '맞거나 밀려': (f) => !f.self };
for (const w of [null, 'longsword', 'rapier', 'zweihander']) {
  console.log(`\n== ${w ?? '모든 무기'}`);
  for (const [pn, p0] of Object.entries(preds)) {
    const p = (f) => p0(f) && (!w || f.weapon === w);
    const b = ms(per(cells[0], p));
    let line = `${pn}: ${cells[0]} ${b.s}/${b.n}`;
    for (const c of cells.slice(1)) { const x = ms(per(c, p)); line += ` · ${c} ${x.s}/${x.n} (${((x.s / b.s - 1) * 100).toFixed(0)} % · z ${((x.m - b.m) / Math.hypot(x.se, b.se)).toFixed(2)})`; }
    console.log(line);
  }
}
