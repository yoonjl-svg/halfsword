// 맞받아 찌르기 갈래 한 판 재기: AI 이탈리아 레이피어 대 AI 장검 · 이탈리아가 낸 상처마다 갈래 · 걸어 들어옴(옛 조건) · 판정 배율
//  node stop_probe.mjs --root=<칸> --seeds=101-104
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return [m[1], m[2] ?? true]; }));
const ROOT = resolve(args.root);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const IOm = await import(pathToFileURL(join(ROOT, 'src/italian_outbox.js')).href);
const { newRound, DT, AI, CONFIG } = H;
const walkIn = (me, foe) => { if (!foe?.alive || foe.state !== 'stand' || !foe.gait?.walking) return false; const pa = me.cache?.parts?.pelvis, pb = foe.cache?.parts?.pelvis; if (!pa || !pb) return false; const dx = pa.p.x - pb.p.x, dz = pa.p.z - pb.p.z, L = Math.hypot(dx, dz); return L > 1e-6 && (pb.v.x * dx + pb.v.z * dz) / L >= CONFIG.GAIT.walkMin; };
const [a, b] = String(args.seeds ?? '101-104').split('-').map(Number);
const rows = [];
for (let seed = a; seed <= b; seed++) {
  const G = newRound({ walls: true, seed, weapon: 'rapier', weapon2: 'longsword', AI2Class: AI, persona: { proficiency: 5 }, persona2: { proficiency: 5 } });
  const T = G.player;
  const ow = G.combat.hooks.onWound;
  G.combat.hooks.onWound = (A, V, r, ...x) => { ow?.(A, V, r, ...x); if (A === T && r.type === 'stab') rows.push({ seed, kind: IOm.itThrustKind(A), walkIn: walkIn(A, V), k: r.itThrust?.k ?? 1, sev: +(r.severity ?? 0).toFixed(3) }); };
  for (let i = 0; i < 30 / DT && T.alive && G.enemy.alive; i++) G.step();
  G.world.free();
}
const art = rows.length ? 'italian?' : '-';
const g = {};
for (const r of rows) { const key = `${r.kind}|${r.walkIn ? '걸어옴' : '-'}|k${r.k}`; g[key] = (g[key] ?? 0) + 1; }
console.log(JSON.stringify({ n: rows.length, groups: g, walkInRows: rows.filter((r) => r.walkIn) }));
