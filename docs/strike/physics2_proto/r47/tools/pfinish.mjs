// r47 — 마무리 찌르기(쓰러진 몸을 위에서 찍음)에서 장부가 잰 깊이 · 죽음 (읽기만 · 칸의 tools/sim/finish_thrust.mjs finishTrial 을 그대로 부름 · 씨앗 4001 ~ 4016)
//  칸 폴더에서: node <이 파일> --w=longsword,rapier --json=<파일>
import { pathToFileURL } from 'node:url'; import { join } from 'node:path'; import { writeFileSync } from 'node:fs';
globalThis.__wnoexit = true;
const HK = await import(new URL('./wound_hook.mjs', import.meta.url).href);
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = process.cwd();
const { finishTrial } = await import(pathToFileURL(join(ROOT, 'tools/sim/finish_thrust.mjs')).href);
const FALLS = ['toward', 'away', 'left', 'right']; const DISTS = [0.8, 1.1];
const rows = [];
for (const W of String(args.w ?? 'longsword,rapier').split(',')) {
  let s = 4001;
  for (const fall of FALLS) for (const dist of DISTS) {
    globalThis.__wctx = { scene: 'finish', W, seed: s, fall, dist };
    const r = finishTrial({ guard: '쟁기', dist, fall, seed: s, weapon: W });
    rows.push({ W, seed: s, fall, dist, kill: r.kill, cause: r.cause, tDeath: r.tDeath, why: r.why, fin: r.fin ? { part: r.fin.part, zone: r.fin.zone, type: r.fin.type, energy: r.fin.energy, eff: r.fin.eff, thr: r.fin.thr } : null, sev: r.sev, stab: r.stab });
    s++;
  }
}
HK.finish(String(args.json).replace(/\.json$/, '_ledgers.json'));
writeFileSync(String(args.json), JSON.stringify(rows));
console.log(`finish · 판 ${rows.length} · 죽음 ${rows.filter((r) => r.kill).length} · 장부 ${HK.LEDGERS.filter((x) => x.entered).length} · 뚫림 ${HK.LEDGERS.filter((x) => x.pierced).length}`);
