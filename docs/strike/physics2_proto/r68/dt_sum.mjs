// duel_tally 출력 모으기: node dt_sum.mjs <꼬리표=파일,파일> …   → 무기마다 판 수 · 죽은 수 · 죽인 수 · 넘어짐 · 받은 상처, 짝마다 누가 죽었나
import fs from 'fs';
const sets = process.argv.slice(2).map((a) => { const [tag, fl] = a.split('='); return { tag, rows: fl.split(',').flatMap((p) => fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l))) }; });
const W = ['longsword', 'rapier', 'zweihander'];
const tab = (rows) => {
  const o = Object.fromEntries(W.map((w) => [w, { n: 0, died: 0, killed: 0, downs: 0, wounds: 0, sev: 0 }]));
  const pair = {};
  for (const r of rows) {
    for (const [me, foe, m, f] of [[r.wP, r.wE, 'P', 'E'], [r.wE, r.wP, 'E', 'P']]) { const x = o[me]; x.n++; if (r['dead' + m]) x.died++; if (r['dead' + f]) x.killed++; x.downs += r['downs' + m]; x.wounds += r['wounds' + m]; x.sev += r['sev' + m]; }
    const k = `${r.wP}(P) 대 ${r.wE}(E)`; const q = (pair[k] ||= { n: 0, deadP: 0, deadE: 0, both: 0, none: 0 }); q.n++; if (r.deadP && r.deadE) q.both++; else if (r.deadP) q.deadP++; else if (r.deadE) q.deadE++; else q.none++;
  }
  return { o, pair, n: rows.length, dead: rows.filter((r) => r.deadP || r.deadE).length, downs: rows.reduce((a, r) => a + r.downsP + r.downsE, 0) };
};
const T = sets.map((s) => ({ tag: s.tag, ...tab(s.rows) }));
for (const t of T) {
  console.log(`■ ${t.tag}: 판 ${t.n} · 죽음이 난 판 ${t.dead} · 넘어짐 ${t.downs}`);
  for (const w of W) { const x = t.o[w]; console.log(`   ${w.padEnd(10)} 판 ${x.n} · 죽은 ${x.died} · 죽인 ${x.killed} · 넘어짐 ${x.downs} · 받은 상처 ${x.wounds} (세기 합 ${x.sev.toFixed(1)})`); }
  for (const k in t.pair) { const q = t.pair[k]; console.log(`   ${k}: 판 ${q.n} · P 만 죽음 ${q.deadP} · E 만 죽음 ${q.deadE} · 둘 다 ${q.both} · 아무도 ${q.none}`); }
}
if (T.length === 2) {
  const z = (a, n, b, m) => { const p = (a + b) / (n + m); const s = Math.sqrt(p * (1 - p) * (1 / n + 1 / m)); return s > 0 ? ((b / m - a / n) / s).toFixed(2) : '0'; };
  console.log(`■ 견줌 (${T[0].tag} → ${T[1].tag}) — z 는 두 몫의 차(2 넘으면 가릴 만함)`);
  for (const w of W) { const a = T[0].o[w], b = T[1].o[w]; console.log(`   ${w.padEnd(10)} 죽은 ${a.died} → ${b.died} (z ${z(a.died, a.n, b.died, b.n)}) · 죽인 ${a.killed} → ${b.killed} (z ${z(a.killed, a.n, b.killed, b.n)}) · 넘어짐 ${a.downs} → ${b.downs}`); }
}
