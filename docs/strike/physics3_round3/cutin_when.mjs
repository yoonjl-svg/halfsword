// 3 바퀴: 베며 내딛기가 몸을 실제로 내보낸 때의 AI 상태 세기.  node cutin_when.mjs <몸의 사본> <첫 씨앗> <판 수> — 사본의 fighter.js cutIn 바로 아래에 globalThis.__ci?.(this, cutIn, Math.sqrt(t2), Math.sqrt(c2)); 한 줄을 넣고 잼
import { pathToFileURL } from 'node:url';
const [root, s0, n] = [process.argv[2], +process.argv[3], +process.argv[4]];
const H = await import(pathToFileURL(root + '/tools/sim/harness_m.mjs').href);
const FW = ['longsword', 'rapier', 'zweihander'], C = {}; let G, last = new Map();
globalThis.__ci = (f, on, v2, v1) => { const p = last.get(f); if (on && (!p || G.t - p.t > 0.1)) { const ai = f === G.player ? G.ai2 : G.ai, k = `${ai?.mode}/${ai?.phase}`; const d = f.foeDistance(); const o = (C[k] ??= { n: 0, far: 0, near: 0, add: 0 }); o.n++; if (d > 1.3) o.far++; o.add += v2 - v1; } if (on) last.set(f, { t: G.t }); };
for (let seed = s0; seed < s0 + n; seed++) { G = H.newRound({ walls: true, seed, weapon: FW[(seed - 1) % 3], weapon2: FW[seed % 3], AI2Class: H.AI }); last = new Map();
  for (let i = 0; i < 30 / H.DT && !(G.player.state === 'dead' || G.enemy.state === 'dead'); i++) G.step(); G.world.free?.(); }
for (const [k, o] of Object.entries(C).sort((a, b) => b[1].n - a[1].n)) console.log(k.padEnd(22), 'n', o.n, '· 1.3 m 밖', o.far, '· 속도 더함 평균', (o.add / o.n).toFixed(2));
