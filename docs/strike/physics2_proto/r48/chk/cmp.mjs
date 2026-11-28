// 다시 돌린 결과(a)와 앞 결과(b)를 같은 열쇠로 견줌: node cmp.mjs a.json b.json
import { readFileSync } from 'node:fs';
const A = JSON.parse(readFileSync(process.argv[2], 'utf8')).results, B = JSON.parse(readFileSync(process.argv[3], 'utf8')).results;
const k = (r) => [r.W, r.part, r.L, r.dir, r.mode, r.mh, r.joint, r.side, r.mult].join('|');
const m = new Map(B.map((r) => [k(r), r]));
for (const a of A) { const b = m.get(k(a)); const f = (r) => r ? `${r.dist}\t${r.t5 ?? '-'}\t${r.end ?? '-'}\tpm=${r.partMove}\tg=${r.gate}\tval=${r.val}` : '(없음)'; console.log(`${k(a)}\tNEW ${f(a)}\tOLD ${f(b)}\t${b && a.dist === b.dist ? 'SAME' : 'DIFF'}`); }
