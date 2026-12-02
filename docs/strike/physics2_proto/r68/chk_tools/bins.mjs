// bins.mjs — 탭 하나 판 여섯 묶음을 모아 탭한 때 상대 거리별로 상처 낸 탭 수를 칸마다 (재기만)
import { readFileSync } from 'node:fs';
const dir = process.argv[2]; const gaps = ['30', '33', '35', '37', '40', '45']; const edges = [1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 3.0, 9];
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? ((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(2) : '-'; };
for (const cell of ['base', 'chk', 'c2']) {
  const T = [];
  for (const g of gaps) for (const l of readFileSync(`${dir}/w_one_rapier_${g}.${cell}.json`, 'utf8').split('\n')) {
    if (!l.startsWith('#T ')) continue; const m = l.match(/dfoe=([0-9.]+) dMin=[0-9.]+@[0-9.-]+ hit=([0-9.]+|-) sev=([0-9.]+)/); if (!m) continue;
    T.push({ dfoe: +m[1], hit: m[2] === '-' ? null : +m[2], sev: +m[3] });
  }
  let lo = 0; const out = [];
  for (const hi of edges) { const B = T.filter((t) => t.dfoe > lo && t.dfoe <= hi); if (B.length) out.push(`${lo.toFixed(1)}~${hi === 9 ? '' : hi.toFixed(1)} ${B.filter((t) => t.sev > 0.005).length}/${B.length}`); lo = hi; }
  console.log(`${cell.padEnd(5)} 탭 ${T.length} · 상처 낸 탭 ${T.filter((t) => t.sev > 0.005).length} · 탭 → 첫 판정 가운데 ${med(T.map((t) => t.hit))} s · ` + out.join(' · '));
}
