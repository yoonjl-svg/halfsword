// move_pin.mjs — (재기만 · 12/16 감사 마흔한째 3) 허공 수의 못박은 값(tools/sim/motion_regress.mjs MOVES)을 칸의 AID 값을 바꿔 가며 잼.
//  node move_pin.mjs <칸 뿌리> <수 이름 … > [--aid=goMax:0.15,brakeMax:0.2]  → 수마다 JSON 한 줄 (dur 걸린 시간 · path 칼끝 길 · vmax 칼끝 최고 · fired 낸 이름 · 그 밖에 도구가 내는 칸 그대로)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const argv = process.argv.slice(2), ROOT = resolve(argv[0]);
const aid = argv.find((a) => a.startsWith('--aid='));
const C = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
if (aid) for (const kv of aid.slice(6).split(',')) { const [k, v] = kv.split(/[:=]/); if (!(k in C.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } C.AID[k] = +v; }
const { MOVES } = await import(pathToFileURL(join(ROOT, 'tools/sim/motion_regress.mjs')).href);
for (const k of argv.slice(1).filter((a) => !a.startsWith('--'))) { const r = MOVES[k](); console.log(JSON.stringify({ move: k, aid: aid ? aid.slice(6) : '', ...r })); }
