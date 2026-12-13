// 무기 짝마다 본판 → 칸 (재기만)
import fs from 'fs';
const [dir, B, C, lo = 0, hi = 1e9] = process.argv.slice(2);
const starts = fs.readdirSync(dir).map((f) => f.match(new RegExp(`^dt_${B}_(\\d+)\\.txt$`))).filter(Boolean).map((m) => +m[1]).filter((o) => o >= +lo && o <= +hi && fs.existsSync(`${dir}/dt_${C}_${o}.txt`)).sort((a, b) => a - b);
const rd = (c) => starts.flatMap((o) => { const L = fs.readFileSync(`${dir}/dt_${c}_${o}.txt`, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)); return L.length >= 48 ? L.slice(0, 48) : []; });
const Rb = rd(B), Rc = rd(C); if (Rb.length !== Rc.length) { console.log('길이 다름', Rb.length, Rc.length); process.exit(1); }
const key = (r) => [r.wP, r.wE].sort().join(' × ');
const T = {};
const add = (T, r, c) => { const k = key(r); const t = ((T[k] ||= {})[c] ||= { n: 0, t: 0 }); t.n++; t.t += r.t ?? r.dur ?? 0; for (const [w, d, dn, wo, sv] of [[r.wP, r.deadP, r.downsP, r.woundsP, r.sevP], [r.wE, r.deadE, r.downsE, r.woundsE, r.sevE]]) { const u = (t[w] ||= { dead: 0, downs: 0, took: 0, sev: 0 }); u.dead += d ? 1 : 0; u.downs += dn; u.took += wo; u.sev += sv; } };
Rb.forEach((r) => add(T, r, 'b')); Rc.forEach((r) => add(T, r, 'c'));
console.log(`판 ${Rb.length} (묶음 ${starts.length}: ${starts[0]} ~ ${starts.at(-1)})`);
for (const k of Object.keys(T).sort()) { const b = T[k].b, c = T[k].c; const ws = Object.keys(b).filter((x) => !['n', 't'].includes(x)); console.log(`- ${k} (${b.n} 판${b.t ? ` · 길이 ${(b.t / b.n).toFixed(1)} → ${(c.t / c.n).toFixed(1)} s` : ''}): ` + ws.map((w) => `${w} 죽음 ${b[w].dead} → ${c[w].dead} · 넘어짐 ${b[w].downs} → ${c[w].downs} · 받은 상처 ${b[w].took} → ${c[w].took} · 세기 ${b[w].sev.toFixed(0)} → ${c[w].sev.toFixed(0)}`).join(' / ')); }
