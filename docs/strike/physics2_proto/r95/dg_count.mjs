// dg_count.mjs — (재기만 · 12/16) 지키는 시험(r95/dig_restart.test.mjs)의 한 판 함수를 칸에서 불러 넘어진 판 · 난 파고들기 수를 셈.
//  node dg_count.mjs <칸> <k0> <k1> [AID 열쇠=값,…]   (칸의 tools/sim/_dg.mjs 로 시험 파일을 미리 베껴 둘 것 · 도움 값은 칸의 config 위에 덮어씀 — 흔들어 보기)
import { pathToFileURL } from 'node:url';
const [root, k0, k1, ov] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const H = await import(pathToFileURL(root + '/tools/sim/harness_m.mjs').href);
if (ov) for (const kv of ov.split(',')) { const [k, x] = kv.split('='); if (!(k in H.CONFIG.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } H.CONFIG.AID[k] = +x; }
const m = await import(pathToFileURL(root + '/tools/sim/_dg.mjs').href);
let falls = 0, digs = 0; const who = [];
for (let k = k0; k <= k1; k++) { const r = m.digAgain(k); digs += r.digs; if (r.fell) { falls++; who.push(k); } }
console.log(JSON.stringify({ root: root.split('/').slice(-2).join('/'), aid: ov ?? '', k0, k1, falls, digs, who }));
