// 반박 재기: 두 trace 의 획을 같은 칸끼리 견줌 (한쪽에만 있는 칸은 뺌) — node same.mjs <a.json> <b.json>
import { readFileSync } from 'node:fs';
const a = JSON.parse(readFileSync(process.argv[2], 'utf8')).strokes, b = JSON.parse(readFileSync(process.argv[3], 'utf8')).strokes;
let d = 0, n = 0;
const eq = (x, y) => { if (x && y && typeof x === 'object' && typeof y === 'object') { if (Array.isArray(x)) return x.length === y.length && x.every((v, i) => eq(v, y[i])); return Object.keys(x).filter((k) => k in y).every((k) => eq(x[k], y[k])); } return JSON.stringify(x) === JSON.stringify(y); };
for (let i = 0; i < Math.max(a.length, b.length); i++) { n++; if (!a[i] || !b[i] || !eq(a[i], b[i])) d++; }
console.log(`획 ${a.length} / ${b.length} · 빠른 ${a.filter((r) => r.tipPk > 8).length} / ${b.filter((r) => r.tipPk > 8).length} · 같은 칸이 다른 획 ${d} / ${n}`);
