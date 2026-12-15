// cfgrun.mjs — (재기만) 칸의 config 값을 이 프로세스에서만 바꾼 뒤 다른 대본을 돌림 (r87/aidrun.mjs 를 넓힘 — AID 말고 GAIT 등도).
//  쓰기: CFGOV=AID.kickMax=0.3,GAIT.dashAfterStop=0.3 node cfgrun.mjs <칸 뿌리> <대본> [대본 인자 …]   (없는 열쇠면 멈춤)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const [root, script, ...rest] = process.argv.slice(2);
const C = await import(pathToFileURL(join(resolve(root), 'src/config.js')).href);
for (const kv of (process.env.CFGOV ?? '').split(',').filter(Boolean)) {
  const [path, v] = kv.split('='); const [grp, k] = path.split('.');
  if (!C[grp] || !(k in C[grp])) throw new Error(`${path} 없음`);
  C[grp][k] = +v;
}
process.argv = [process.argv[0], resolve(script), ...rest];
await import(pathToFileURL(resolve(script)).href);
