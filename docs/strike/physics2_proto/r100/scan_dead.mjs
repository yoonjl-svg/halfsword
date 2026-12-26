// scan_dead.mjs — (읽기만 · 12/26) src 에서 이름이 한 번만 나오는 설정 열쇠와 함수를 뽑음(주석은 지우고 셈): 저장소 뿌리에서 node docs/strike/physics2_proto/r100/scan_dead.mjs
import fs from 'node:fs'; import path from 'node:path';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : /\.(m?js|html)$/.test(e.name) ? [path.join(d, e.name)] : []);
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const src = walk('src').concat(['index.html', 'test.html', 'sounds.html', 'voices.html'].filter((f) => fs.existsSync(f))), tools = walk('tools');
const T = {}, W = (files) => { const m = new Map(); for (const f of files) { const s = (T[f] ??= strip(fs.readFileSync(f, 'utf8'))); for (const w of s.match(/[A-Za-z_$][\w$]*/g) || []) m.set(w, (m.get(w) || 0) + 1); } return m; };
const ws = W(src), wt = W(tools);
const C = await import(path.resolve('src/config.js'));
const out = [];
for (const [g, o] of Object.entries(C)) { if (!o || typeof o !== 'object' || Array.isArray(o) || g === 'CONFIG') continue; for (const k of Object.keys(o)) { if (/^[a-z]{2,}$/.test(k) && k.length < 4) continue; if ((ws.get(k) || 0) <= 1) out.push(`${g}.${k} (src ${ws.get(k) || 0} · tools ${wt.get(k) || 0})`); } }
console.log('안 읽히는 설정 후보(이름이 src 에 한 번):', out.length, '\n ', out.join('\n  '));
const defs = []; for (const f of src) { const s = T[f]; for (const m of s.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([\w$]+)|(?:^|\n)  (?:get |set |static |async )?([a-zA-Z_$][\w$]*)\s*\([^)\n]*\)\s*\{/g)) { const n = m[1] || m[2]; if (n && !['if', 'for', 'while', 'switch', 'catch', 'constructor', 'function'].includes(n)) defs.push([n, f]); } }
const un = defs.filter(([n]) => (ws.get(n) || 0) === 1); console.log('src 에 한 번만 나오는 함수:', un.length); for (const [n, f] of un) if (!(wt.get(n) > 0)) console.log('  tools 도 0:', n, f);
console.log('  tools 만 부름:', un.filter(([n]) => wt.get(n) > 0).length);
