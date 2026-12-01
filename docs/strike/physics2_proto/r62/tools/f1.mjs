// F1: wb_gate 의 '가까운 사람 레이피어 탭' 줄과 같은 장면 (씨앗 R = rng(s*7+1) · far 세 번 뒤 nearGap) — 상처 세부를 더 적음
//  node f1.mjs --root=<칸> --seeds=4001-4040 --json=out
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return [m[1], m[2] ?? true]; }));
const ROOT = resolve(args.root);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const WM = await import(pathToFileURL(join(ROOT, 'tools/sim/wb_measure.mjs')).href);
const GB = { height: 1.72, front: 0.11, reach: { rapier: 1.791, longsword: 1.701 } };
const M = WM.makeMeasure(H);
const out = [];
for (const s of WM.seedList(args.seeds)) {
  const R = WM.rng(s * 7 + 1);
  for (const w of ['rapier']) {
    for (let k = 0; k < 3; k++) R();
    const gn = GB.reach[w] + GB.front - (0.05 + 0.30 * R());
    const wounds = []; let E0 = null, P0 = null, art = null;
    const rr = M.runThrust(s, w, { gap: gn, pelvisGap: gn, post: 3.2, wb: true, onTap: (G, P, E) => {
      E0 = E; P0 = P; art = P.swordArt?.tradition ?? null;
      const ow = G.combat.hooks.onWound; G.combat.hooks.onWound = (A, Vc, r, ...x) => { ow?.(A, Vc, r, ...x); if (A === P && Vc === E) wounds.push({ t: +G.t.toFixed(3), type: r.type, sev: r.severity ?? 0, part: x[1]?.v?.part ?? null, zone: r.zone ?? null, energy: r.energy, it: r.itThrust ?? null }); };
    } });
    const r0 = rr[0] ?? null;
    out.push({ seed: s, weapon: w, gap: gn, ok: !!r0, hit: r0?.hit ?? null, art, wounds, dead: E0 ? E0.state === 'dead' : null, hp: E0?.hp ?? null });
  }
}
writeFileSync(args.json, JSON.stringify(out));
const n = out.length, hits = out.filter((x) => x.hit).length;
console.log(`n ${n} hit ${hits} art ${[...new Set(out.map((x) => x.art))]}`);
