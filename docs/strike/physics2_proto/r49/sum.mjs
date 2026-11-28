// 요약: rig2 jsonl → 후보 × 줄 작은 표
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const key = (r) => `${r.cand}${r.vf ? '@' + r.vf * 1000 + 'mm/s' : ''}${r.anchor && r.anchor !== 'move' && r.cand.startsWith('K') && r.cand !== 'K0' && r.cand !== 'KB' && r.cand !== 'KL' ? '/' + r.anchor : ''}`;
const g = {};
for (const r of rows) { const k = key(r) + ' ' + r.W; (g[k] ||= { T13: [], T14: [], T15: [], T15x: [], PAIR: [] }); const t = r.test === 'T15' && r.k == null ? 'T15x' : r.test; if (!r.na) g[k][t].push(r); else g[k][t].na = r.na; }
for (const G of Object.values(g)) for (const t of Object.keys(G)) if (G[t].length) delete G[t].na;
const f = (x, d = 1) => (x == null ? '-' : (+x).toFixed(d));
console.log('| 후보 · 칼 | T13 ① 넘음/수 (0.8 배 최대 mm · 1.2 배 지남) | T14 넘음/수 (0.8 배 최대 mm · 1.2 배 최소 mm · 못 넘은 칸) | T15 넘음/수 (잃은/값×두께 범위 · 못 넘은 칸) | T15 덤 2.5 kg 0.6 · 2.5 m/s 지남 | PAIR |ΔP| · |ΔL| · +일 스텝 |');
console.log('|---|---|---|---|---|---|');
for (const [k, G] of Object.entries(g)) {
  const s13 = G.T13.na ? 'n/a' : `${G.T13.filter((r) => r.ok).length}/${G.T13.length} (${f(Math.max(...G.T13.filter((r) => r.mult < 1).map((r) => Math.abs(r.dist) * 1000)))} · ${G.T13.filter((r) => r.mult > 1).map((r) => (r.ok ? 'Y' : 'N')).join('')})`;
  const t14 = G.T14; const bad14 = t14.filter((r) => r.ok === false).map((r) => `${r.part[0]}${r.L * 100}${r.dir[0]}${r.mode[0]}${r.mh || ''}x${r.mult}`);
  const s14 = t14.na ? 'n/a' : !t14.length ? '안 함' : `${t14.filter((r) => r.ok).length}/${t14.length} (${f(Math.max(...t14.filter((r) => r.mult < 1).map((r) => Math.abs(r.dist) * 1000)))} · ${f(Math.min(...t14.filter((r) => r.mult > 1).map((r) => Math.abs(r.dist) * 1000)))}${bad14.length ? ' · 못: ' + bad14.slice(0, 6).join(' ') + (bad14.length > 6 ? ` 외 ${bad14.length - 6}` : '') : ''})`;
  const t15 = G.T15; const lr = t15.filter((r) => r.lostRatio != null).map((r) => r.lostRatio); const bad15 = t15.filter((r) => r.ok !== true).map((r) => `${r.layer[0]}${r.k}${r.madd ? '+' : ''}${r.broke == null && r.cand === 'KB' && r.madd ? '?' : r.passed ? 'P' : r.went ? 'B' : 'S'}${r.lostRatio != null ? (+r.lostRatio).toFixed(2) : ''}`);
  const s15 = t15.na ? 'n/a' : !t15.length ? '안 함' : `${t15.filter((r) => r.ok).length}/${t15.length} (${lr.length ? f(Math.min(...lr), 2) + '~' + f(Math.max(...lr), 2) : '-'}${bad15.length ? ' · 못: ' + bad15.slice(0, 8).join(' ') + (bad15.length > 8 ? ` 외 ${bad15.length - 8}` : '') : ''})`;
  const s15x = G.T15x.na ? 'n/a' : G.T15x.map((r) => `${r.layer[0]}${r.v0}:${r.passed ? 'P' : 'S'}`).join(' ');
  const sp = G.PAIR.length ? G.PAIR.map((r) => `${r.scen} ${f(r.dP, 4)}·${f(r.dL, 4)}·${r.posSteps}`).join(' / ') : '-';
  console.log(`| ${k} | ${s13} | ${s14} | ${s15} | ${s15x} | ${sp} |`);
}
