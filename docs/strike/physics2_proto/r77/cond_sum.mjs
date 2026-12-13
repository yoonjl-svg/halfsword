// cond_sum.mjs — 어려운 조건 표: 본판 · 한도 0.5 · 고리 고침 (재기만): node cond_sum.mjs <반박 일꾼의 out*.jsonl …> -- <이름=파일 …>
const fs = await import('node:fs');
const args = process.argv.slice(2); const k = args.indexOf('--');
const rd = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
const key = (o) => `${o.mode}${o.arg ? ' ' + o.arg : ''} · ${o.w}${o.seed !== 1 ? ' 씨앗 ' + o.seed : ''}${o.prof !== '-' ? ' 숙련 ' + o.prof : ''} · ${o.n} 판`;
const T = new Map();
for (const f of args.slice(0, k)) for (const o of rd(f)) { const r = T.get(key(o)) ?? {}; r[o.cell === 'wt8' ? '본판' : '한도 0.5'] = o; T.set(key(o), r); }
for (const a of args.slice(k + 1)) { const [name, f] = a.split('='); for (const o of rd(f)) { const r = T.get(key(o)) ?? {}; r[name] = o; T.set(key(o), r); } }
const names = ['본판', '한도 0.5', ...args.slice(k + 1).map((a) => a.split('=')[0])];
const tot = Object.fromEntries(names.map((n) => [n, { f: 0, l: 0, n: 0 }]));
console.log(`| 조건 | ${names.map((n) => n + ' 넘어짐 · 못 듦').join(' | ')} |\n|---|${names.map(() => '---').join('|')}|`);
for (const [kk, r] of T) { if (!names.every((n) => r[n])) continue; console.log(`| ${kk} | ${names.map((n) => { const o = r[n]; tot[n].f += o.fell; tot[n].l += o.late === '-' ? 0 : o.late; tot[n].n += o.n; return `${o.fell} · ${o.late}`; }).join(' | ')} |`); }
console.log(`| 합 | ${names.map((n) => `${tot[n].f} / ${tot[n].n} (${(100 * tot[n].f / tot[n].n).toFixed(1)} %) · 못 듦 ${tot[n].l}`).join(' | ')} |`);
