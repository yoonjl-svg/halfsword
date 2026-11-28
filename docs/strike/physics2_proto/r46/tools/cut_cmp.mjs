// T8 사람 길 베기 줄만 씨앗마다 글자로 견줌 (wb_gate json 의 rows 가운데 scene cut · path human) — 읽기만. node cut_cmp.mjs <바탕 json> <새 json>
import { readFileSync } from 'node:fs';
const [A, B] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')).rows.filter((r) => r.scene === 'cut' && r.path === 'human'));
const by = (L) => { const m = new Map(); for (const r of L) { const k = r.seed; if (!m.has(k)) m.set(k, []); m.get(k).push(JSON.stringify(r)); } return m; };
const a = by(A), b = by(B); let same = 0, n = 0; const diff = [];
for (const s of new Set([...a.keys(), ...b.keys()])) { const x = a.get(s) || [], y = b.get(s) || []; const L = Math.max(x.length, y.length); let d = false; for (let i = 0; i < L; i++) { n++; if (x[i] === y[i]) same++; else d = true; } if (d) diff.push(s); }
console.log(`사람 길 베기 줄 ${same} / ${n} 같음 · 다른 씨앗 ${diff.length} ${diff.join(' ')}`);
