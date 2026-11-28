// r48 실제 장면 묶기: node scene_sum.mjs <near.json> <fight.json>
import { readFileSync } from 'node:fs';
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (const f of process.argv.slice(2)) {
  const J = JSON.parse(readFileSync(f, 'utf8'));
  for (const W of ['rapier', 'longsword']) {
    const runs = J.runs.filter((r) => r.W === W); const br = {};
    for (const r of runs) for (const [k, b] of Object.entries(r.br)) { const t = (br[k] ||= { steps: 0, capped: 0, ratio: [] }); t.steps += b.steps; t.capped += b.capped; t.ratio.push(...b.ratio); }
    console.log(`== ${J.scene} ${W} 판 ${runs.length}`);
    for (const [k, t] of Object.entries(br)) console.log(`  ${k}\t스텝 ${t.steps}\t잘림 ${(t.capped / t.steps * 100).toFixed(1)}%\t준/값 가운데 ${q(t.ratio, 0.5)?.toFixed(3)}  (10% ${q(t.ratio, 0.1)?.toFixed(3)} · 90% ${q(t.ratio, 0.9)?.toFixed(3)})`);
    const L = runs.flatMap((r) => r.led); const P = L.filter((l) => l.pierced); const d = P.map((l) => l.dev * 100);
    console.log(`  장부 ${L.length} (뚫림 ${P.length}) · 옆으로 간 거리 cm (뚫린 장부) 가운데 ${q(d, 0.5)?.toFixed(1)} · 90% ${q(d, 0.9)?.toFixed(1)} · 최고 ${d.length ? Math.max(...d).toFixed(1) : '-'}`);
    const pt = P.filter((l) => !(J.scene === 'near' && l.k0 === 0)).map((l) => l.dev * 100); console.log(`    탭 전 장부(near k0=0) 뺌: 가운데 ${q(pt, 0.5)?.toFixed(1)} · 90% ${q(pt, 0.9)?.toFixed(1)} · 최고 ${pt.length ? Math.max(...pt).toFixed(1) : '-'} (n ${pt.length}) · 빠지는 스텝 넣은 최고 ${Math.max(0, ...L.map((l) => (l.devAll || 0) * 100)).toFixed(1)}`);
    for (const l of L.filter((l) => l.dev > 0.1)) console.log(`    >10cm: 판 ${l.seed} · 공격자 ${l.att} · ${l.part} · ${(l.dev * 100).toFixed(1)} cm · 스텝 ${l.kDev} (장부 시작 ${l.k0}) · 그때 안 길이 ${l.LinAtDev} · 최고 안 길이 ${l.LinMax} · 끝 ${l.end}`);
  }
}
