// r47 — 칼끝 장부의 상처 재료를 뽑는 대본 (읽기만 · 장면은 r44 pmeasure.mjs 의 near · fight 를 그대로 본뜸)
//  칸 폴더에서: node <이 파일> --scene=near|fight [--w=rapier,longsword] [--seeds=…] [--secs=30] --json=<파일>
//  near = 가까운 탭 4001 ~ 4040 (wb_gate 사람 길 · rng(s*7+1) 차례 그대로) · fight = AI 대 AI 1 ~ 6 · 30 s
//  장부 줄은 wound_hook.mjs 가 적음 · 여기서는 판 이름(ctx)과 싸움의 죽음(때 · 까닭)만 더함
import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
globalThis.__wnoexit = true;
const HK = await import(new URL('./wound_hook.mjs', import.meta.url).href);
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = process.cwd();
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { makeMeasure, seedList, rng } = await imp('tools/sim/wb_measure.mjs');
const M = makeMeasure(H); const DT = H.DT;
const SCENE = String(args.scene ?? 'near'); const WS = String(args.w ?? 'rapier,longsword').split(',');
const BODY = { front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
if (SCENE === 'near') {
  for (const W of WS) for (const s of seedList(args.seeds ?? '4001-4040')) {
    globalThis.__wctx = { scene: SCENE, W, seed: s, tapped: false };
    const onTap = (G, P) => { globalThis.__wctx = { scene: SCENE, W, seed: s, tapped: true, P: P.index }; };
    const R = rng(s * 7 + 1); let gn = null;
    for (const w of ['rapier', 'longsword']) { for (let q = 0; q < 3; q++) R(); const g0 = BODY.reach[w] + BODY.front - (0.05 + 0.30 * R()); if (w === W) gn = g0; }
    M.runThrust(s, W, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap });
  }
} else if (SCENE === 'fight') {
  const secs = +(args.secs ?? 30);
  for (const W of WS) for (const s of seedList(args.seeds ?? '1-6')) {
    globalThis.__wctx = { scene: SCENE, W, seed: s };
    const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI });
    const seen = new Set();
    for (let i = 0; i < Math.round(secs / DT); i++) {
      G.step();
      for (const f of [G.player, G.enemy]) if (f.state === 'dead' && !seen.has(f.index)) { seen.add(f.index); HK.DEATHS.push({ W, seed: s, who: f.index, t: +(i * DT).toFixed(2), cause: f.causeOfDeath, wounds: f.wounds.map((w) => ({ part: w.part, type: w.type, sev: +w.severity.toFixed(3) })) }); }
    }
    M.freeWorld(G);
  }
}
HK.finish(String(args.json));
console.log(`${SCENE} ${WS.join(',')} · 장부 ${HK.LEDGERS.length} · 뚫림 ${HK.LEDGERS.filter((x) => x.pierced).length} · 죽음 ${HK.DEATHS.length}`);
