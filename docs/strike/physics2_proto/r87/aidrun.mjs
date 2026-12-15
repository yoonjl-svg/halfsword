// aidrun.mjs — (재기만) AID 값을 이 프로세스에서만 바꾼 뒤 다른 대본을 돌림.  쓰기: AIDOV=walkPush=80,kWalkPush=400 node aidrun.mjs <칸 뿌리> <대본> [대본 인자 …]
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const [root, script, ...rest] = process.argv.slice(2);
const { AID } = await import(pathToFileURL(join(resolve(root), 'src/config.js')).href);
for (const kv of (process.env.AIDOV ?? '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); if (!(k in AID)) throw new Error(`AID.${k} 없음`); AID[k] = +v; }
process.argv = [process.argv[0], resolve(script), ...rest];
await import(pathToFileURL(resolve(script)).href);
