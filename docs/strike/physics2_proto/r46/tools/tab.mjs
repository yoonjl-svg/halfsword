// r46 짧은 표 — 묶음 × 칸 (읽기만). node tab.mjs <폴더>
import { readFileSync, existsSync } from 'node:fs';
const D = process.argv[2]; const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const cm = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) : '-');
const rows = [];
for (const sc of ['near', 'lungeW', 'lungeF', 'fight']) for (const c of ['base', 'p2', 'low', 'mid', 'high', 'inf']) {
  const f = `${D}/${c}_${sc}.json`; if (!existsSync(f)) continue; const o = JSON.parse(readFileSync(f, 'utf8'));
  for (const W of ['rapier', 'longsword']) {
    const runs = o.runs.filter((r) => r.W === W); const Ls = runs.flatMap((r) => r.ledgers); const ent = Ls.filter((L) => L.entered && !L.preTap); const pier = ent.filter((L) => L.pierced);
    const met = Ls.filter((L) => L.boneHit > 0), brk = Ls.filter((L) => L.boneBroke > 0);
    const wounds = runs.flatMap((r) => r.rows.filter((x) => x.cat === 'wound')); const deaths = runs.reduce((a, r) => a + r.deaths.length, 0);
    const stuck = runs.reduce((a, r) => a + Object.values(r.stuck).reduce((b, s) => b + (sc === 'fight' ? s.n06 : s.maxS > 0.6 ? 1 : 0), 0), 0); const drops = runs.reduce((a, r) => a + r.drops, 0);
    const zones = {}; for (const L of pier) zones[L.zone] = (zones[L.zone] || 0) + 1;
    const sdep = ent.map((L) => L.sdep ?? 0); const dur = ent.map((L) => L.dur).filter(Number.isFinite);
    const fF = met.map((L) => L.bFirst).filter(Number.isFinite);
    const seqTail = met.map((L) => (L.bSeq && L.bSeq.length > 6 ? q(L.bSeq.slice(6), 0.5) : NaN)).filter(Number.isFinite);
    const lens = sc === 'fight' ? runs.map((r) => (r.deaths.length ? Math.min(...r.deaths.map((d) => d.t)) : r.len)) : [];
    rows.push(`| ${sc} ${W} | ${c} | ${Ls.length - Ls.filter((L) => L.preTap).length} | ${pier.length} | ${JSON.stringify(zones).replace(/"/g, '')} | ${met.length}/${brk.length}/${met.length - brk.length} | ${cm(q(sdep, 0.5))} · ${cm(q(sdep, 0.9))} | ${pier.filter((L) => L.through).length} | ${q(dur, 0.5)?.toFixed?.(2)} | ${wounds.length} · ${deaths} | ${stuck} · ${drops} | ${Number.isFinite(q(fF, 0.5)) ? q(fF, 0.5).toFixed(0) + ' · ' + q(fF, 0.9).toFixed(0) : '-'}${seqTail.length ? ' (뒤 ' + q(seqTail, 0.5).toFixed(0) + ')' : ''} | ${lens.length ? (lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1) : ''} |`);
  }
}
console.log('| 묶음 | 칸 | 문 | 뚫림 | 부위 | 뼈 만남/깨짐/멎음 | 겉 깊이 cm 가운데 · 90 % | 등 | 머문 s | 상처 · 죽음 | 0.6 s · 떨굼 | 첫 닿음 뼈 힘 N 가운데 · 90 % | 싸움 길이 평균 s |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|'); console.log(rows.join('\n'));
