// 선임의 가름 — 넘어짐을 판(씨앗)마다 짝지어: 모든 넘어짐 · 스스로 넘어짐 · 까닭별 · 걷는 중
import fs from 'fs';
const pairs = process.argv.slice(2).map(a => a.split(','));
const fj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const tot = {};
const add = (tag, b, c) => {
  const seeds = new Set(); const n = b.fights; const off = b.offset ?? 0;
  const cnt = (j, pred) => { const m = new Map(); for (const f of j.falls) if (pred(f)) m.set(f.seed, (m.get(f.seed) || 0) + 1); return m; };
  const preds = { '모든 넘어짐': f => true, '스스로': f => f.self, '맞거나 밀려': f => !f.self, '기욺': f => f.why === 'tilt', '균형 0': f => f.why === 'balance0', '발 밖': f => f.why === 'footing', '주저앉음': f => f.why === 'sit', '걷는 중': f => f.walking, '스스로 · 걷는 중': f => f.self && f.walking };
  const allSeeds = [...new Set([...b.falls, ...c.falls].map(f => f.seed))];
  const out = [];
  for (const [name, p] of Object.entries(preds)) {
    const mb = cnt(b, p), mc = cnt(c, p); let sb = 0, sc = 0; const d = [];
    for (const s of allSeeds) { const x = mb.get(s) || 0, y = mc.get(s) || 0; sb += x; sc += y; d.push(y - x); }
    while (d.length < n) d.push(0);
    const m = d.reduce((a, v) => a + v, 0) / d.length, sd = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / (d.length - 1)), se = sd / Math.sqrt(d.length);
    out.push(`${name} ${sb} → ${sc} (z ${(m / se).toFixed(2)})`);
    (tot[name] ??= { sb: 0, sc: 0, d: [] }); tot[name].sb += sb; tot[name].sc += sc; tot[name].d.push(...d);
  }
  console.log(`${tag} · ${n} 판: ` + out.join(' · '));
};
for (const [tag, fb, fc] of pairs) add(tag, fj(fb), fj(fc));
const o = []; for (const [name, t] of Object.entries(tot)) { const d = t.d, m = d.reduce((a, v) => a + v, 0) / d.length, sd = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / (d.length - 1)), se = sd / Math.sqrt(d.length); o.push(`${name} ${t.sb} → ${t.sc} (판마다 ${m.toFixed(3)} ± ${se.toFixed(3)} · z ${(m / se).toFixed(2)})`); }
console.log(`합 · ${tot['모든 넘어짐'].d.length} 판:\n  ` + o.join('\n  '));
