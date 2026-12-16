// saya_rows.mjs — (재기만 · 12/16) iai_obi ⑤ 의 동작 대본(tools/sim/iai_obi.mjs sayaScript)을 칸에서 돌려 장면마다의 '땅으로 듦'(ground) · 골반 뚫음(torso) 가장 낮은 값을 적음. 씨앗을 바꿔 눕는 자세가 갈리는지도 봄.
//  node saya_rows.mjs <칸 뿌리> [무기=uchigatana,monohoshizao] [씨앗=1] [--aid=goMax:0]
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const argv = process.argv.slice(2), ROOT = resolve(argv[0]);
const aid = argv.find((a) => a.startsWith('--aid=')), pos = argv.filter((a) => !a.startsWith('--'));
const C = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
if (aid) for (const kv of aid.slice(6).split(',')) { const [k, v] = kv.split(/[:=]/); if (!(k in C.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } C.AID[k] = +v; }
const { sayaScript } = await import(pathToFileURL(join(ROOT, 'tools/sim/iai_obi.mjs')).href);
const r3 = (x) => (Number.isFinite(x) ? +x.toFixed(3) : null);
for (const weapon of String(pos[1] ?? 'uchigatana,monohoshizao').split(',')) for (const seed of String(pos[2] ?? '1').split(',').map(Number)) {
  const r = sayaScript({ weapon, look: 'player', visual: false, seed });
  const o = {}; for (const [k, v] of Object.entries(r.rows ?? {})) if (['back', 'clinch', 'hit', 'fall', 'dead'].includes(k)) o[k] = { n: v.n, ground: r3(v.ground), torso: r3(v.torso) };
  console.log(JSON.stringify({ weapon, seed, aid: aid ? aid.slice(6) : '', rows: o }));
}
