// 뜨거운 자리 재기용 장면 (재기만): --scene=fight (긴칼 대 레이피어 · 씨앗 7 · 20 s) | walk (혼자 앞으로 걷기 20 s)
//  쓰임: node --cpu-prof --cpu-prof-dir=<곳> prof_scene.mjs --root=<칸> --scene=fight
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const secs = +(args.secs ?? 20), scene = String(args.scene ?? 'fight');
const n = Math.round(secs / H.DT);
if (scene === 'fight') {
  const G = H.newRound({ walls: true, seed: 7, weapon: 'longsword', weapon2: 'rapier', AI2Class: H.AI });
  for (let i = 0; i < n; i++) G.step();
} else {
  const G = H.newRound({ walls: false, seed: 7, weapon: 'longsword' });
  G.park();
  for (let i = 0; i < n; i++) { G.player.move.set(0, i * H.DT < 2 ? 0 : 1); G.step(); }
}
console.log(JSON.stringify({ scene, steps: n }));
