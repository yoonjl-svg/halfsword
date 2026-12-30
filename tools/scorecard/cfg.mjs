// cfg.mjs — 설정 앞머리 (재기 전용 · 게임 파일은 안 건드림): 어떤 재기 도구든 돌기 앞에 재는 칸의 src/config.js 값을 이 프로세스에서만 바꾼다.
//  쓰기: NODE_OPTIONS='--import file:///…/tools/scorecard/cfg.mjs' SCORE_ROOT=<칸 뿌리> SCORE_CFG='GAIT.goAccel=2,GAIT.stopDecel=2' node <도구>   (card.mjs 가 이렇게 부른다)
//  없는 열쇠면 멈춘다. 건 값은 표준 오류에 'cfg: …' 한 줄로 남긴다 (card.mjs 가 이 줄이 있는지 본다 — 안 걸린 채 잰 값을 막으려고).
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const want = process.env.SCORE_CFG ?? '';
if (want) {
  const C = await import(pathToFileURL(join(resolve(process.env.SCORE_ROOT), 'src/config.js')).href);
  for (const kv of want.split(',').filter(Boolean)) {
    const at = kv.indexOf('='), path = kv.slice(0, at), v = kv.slice(at + 1), [grp, ...keys] = path.split('.');
    const o = keys.slice(0, -1).reduce((x, k) => x?.[k], C[grp]), k = keys.at(-1);
    if (at < 0 || o == null || !(k in o)) { console.error(`cfg: ${path} 없음`); process.exit(3); }
    o[k] = v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : Number.isNaN(+v) ? v : +v;
  }
  console.error(`cfg: ${want}`);
}
