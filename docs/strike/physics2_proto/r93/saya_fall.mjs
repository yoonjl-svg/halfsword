// saya_fall.mjs — (재기만 · 12/16) iai_obi ⑤ 의 동작 대본(tools/sim/iai_obi.mjs sayaScript)을 씨앗을 바꿔 돌려, 대본이 쓰러뜨리기 앞(뒷걸음 · 붙기 장면)에 몸이 제풀에 넘어지는 판을 셈.
//  node saya_fall.mjs <칸 뿌리> <무기,…> <씨앗 처음-끝> [--aid=goMax:0]   — 씨앗 k 는 걷는 장면을 0.025 × (k − 1) s 늘린 길   (칸 안에 임시 사본 tools/sim/_saya_dbg.mjs 를 만들었다 지움 — 재는 칸 전용)
import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const argv = process.argv.slice(2), ROOT = resolve(argv[0]);
const aid = argv.find((a) => a.startsWith('--aid=')), pos = argv.filter((a) => !a.startsWith('--'));
const C = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
if (aid) for (const kv of aid.slice(6).split(',')) { const [k, v] = kv.split(/[:=]/); if (!(k in C.AID)) { console.error('AID 에 없는 열쇠 ' + k); process.exit(2); } C.AID[k] = +v; }
const src = fs.readFileSync(join(ROOT, 'tools/sim/iai_obi.mjs'), 'utf8');
const mark = "      if (name === 'clinch') { take = P.foeDistance() < 0.7;";
if (src.split(mark).length !== 2) { console.error('대본의 붙기 줄을 못 찾음'); process.exit(2); }
const tmp = join(ROOT, `tools/sim/_saya_dbg_${process.pid}.mjs`);
fs.writeFileSync(tmp, src.replace(mark, "      if ((name === 'back' || name === 'clinch') && P.state !== 'stand') { globalThis.__sayaFell ??= name + '@' + t.toFixed(2); }\n      if (name === 'regrip' || name === 'back') globalThis.__sayaTilt = Math.max(globalThis.__sayaTilt ?? 0, P.tiltDeg());\n" + mark));
let out;
try {
  const { sayaScript, SCRIPT } = await import(pathToFileURL(tmp).href);
  const [s0, s1] = String(pos[2] ?? '1-8').split('-').map(Number); out = [];
  const walk = SCRIPT.find((x) => x[0] === 'walk'), walk0 = walk[1]; // 씨앗은 이 대본의 길을 안 바꿈 → 걷는 장면의 길이를 씨앗마다 0.025 s 씩 늘려 길을 흔듦(씨앗 1 = 대본 그대로)
  for (const weapon of String(pos[1] ?? 'uchigatana').split(',')) {
    const R = { weapon, aid: aid ? aid.slice(6) : '', n: 0, fell: 0, fellAt: [], noClinch: 0, tiltMean: 0 };
    for (let seed = s0; seed <= s1; seed++) { globalThis.__sayaFell = undefined; globalThis.__sayaTilt = 0; walk[1] = walk0 + 0.025 * (seed - 1); const r = sayaScript({ weapon, look: 'player', visual: false, seed }); if (r.none) continue; R.n++; if (globalThis.__sayaFell) { R.fell++; R.fellAt.push(seed + ':' + globalThis.__sayaFell); } if (!(r.rows.clinch?.n > 0)) R.noClinch++; R.tiltMean += globalThis.__sayaTilt; }
    R.tiltMean = +(R.tiltMean / Math.max(1, R.n)).toFixed(1); R.fellAt = R.fellAt.join(' '); out.push(R);
  }
} finally { fs.unlinkSync(tmp); }
for (const R of out) console.log(JSON.stringify(R));
