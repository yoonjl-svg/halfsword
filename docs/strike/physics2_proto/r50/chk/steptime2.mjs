// 한 칸의 물리 한 스텝 시간 (재기만): 싸움 한 판 · 씨앗 고정 · 긴칼 대 레이피어 · 고정 스텝 수.
//  쓰임: node steptime.mjs --root=<칸> [--seeds=7,11,…] [--secs=20]
//  나눔: 전체(G.step) · 엔진(world.step) · 몸 구동(두 Fighter.step) · 조종(AI update) · 그 밖(cacheState · afterStep …)
//  찍는 것: JSON 한 줄
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const CFG = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
const seeds = String(args.seeds ?? args.seed ?? 7).split(',').map(Number), secs = +(args.secs ?? 20);
const now = performance.now.bind(performance);
const acc = { eng: 0, drive: 0, ai: 0 };
let tot = 0, n = 0, G, ends = [], dead = 0;
for (const seed of seeds) {
G = H.newRound({ walls: true, seed, weapon: 'longsword', weapon2: 'rapier', AI2Class: H.AI });
const wrap = (obj, key, slot) => { const f = obj[key]; obj[key] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { acc[slot] += now() - t; } }; };
wrap(G.world, 'step', 'eng');
wrap(G.player, 'step', 'drive'); wrap(G.enemy, 'step', 'drive');
wrap(G.ai, 'update', 'ai'); if (G.ai2) wrap(G.ai2, 'update', 'ai');
const m = Math.round(secs / H.DT);
const t0 = now();
for (let i = 0; i < m; i++) { G.step(); if (G.player.state === "dead" || G.enemy.state === "dead") dead++; }
tot += now() - t0; n += m; ends.push(`${G.player.state}/${G.enemy.state}`);
}
const r = (x) => +(x / n).toFixed(4);
console.log(JSON.stringify({ root: ROOT.split('/').pop(), pgs: CFG.LEGS.pgsIters, worldPgs: G.world.integrationParameters.numInternalPgsIterations, steps: n, total: r(tot), eng: r(acc.eng), drive: r(acc.drive), ai: r(acc.ai), other: r(tot - acc.eng - acc.drive - acc.ai), end: ends.join(" "), deadShare: +(dead / n).toFixed(3) }));
