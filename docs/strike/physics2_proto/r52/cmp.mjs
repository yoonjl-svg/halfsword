// 두 json 을 견줌 — 키 차례를 맞춘 글자 비교 · 다르면 맨 위 칸 가운데 다른 것을 적음
import fs from 'fs';
const norm = (v) => Array.isArray(v) ? v.map(norm) : (v && typeof v === 'object') ? Object.fromEntries(Object.keys(v).sort().map(k => [k, norm(v[k])])) : v;
const [a, b, label] = process.argv.slice(2);
const A = norm(JSON.parse(fs.readFileSync(a, 'utf8'))), B = norm(JSON.parse(fs.readFileSync(b, 'utf8')));
if (JSON.stringify(A) === JSON.stringify(B)) { console.log(`${label}: 글자까지 같음`); process.exit(0); }
const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
const diff = keys.filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k]));
console.log(`${label}: 다름 — 다른 맨 위 칸 ${diff.length}/${keys.length}: ${diff.slice(0, 12).join(', ')}`);
for (const k of diff.slice(0, 6)) { const x = JSON.stringify(A[k]) ?? 'undefined', y = JSON.stringify(B[k]) ?? 'undefined'; console.log(`  ${k}: ${x.slice(0, 90)} | ${y.slice(0, 90)}`); }
