// r44 판정 줄 모음 (읽기만): node tlines.mjs <out/m 폴더> — 새 칸 묶음(lvl 마다) T1 · T2 · T3 · T4 · T5 · T12 합 · T6 바탕 대 새(탭 전 장부가 있는 판을 뺀 셈도) · 뼈 띠의 상한 걸림
import { readFileSync, existsSync } from 'node:fs';
const D = process.argv[2]; const J = (n) => (existsSync(`${D}/${n}.json`) ? JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8')) : null);
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1) + 0.5)]; };
const scenes = ['near', 'lungeW', 'lungeF', 'lungeW3', 'lungeF3', 'fight'];
for (const lv of ['mid', 'low', 'high']) {
  const t = { t1J: 0, t1T: 0, t1F: 0, t2max: -Infinity, t2bad: 0, nP: 0, t3: { pierce: 0, rigid: 0, cut: 0, secret: 0, ghost: 0 }, t4b: 0, t4s: 0, t5o: 0, t5c: 0, d12: [], bS: 0, bC: 0, bHit: 0, bBroke: 0 };
  for (const sc of scenes) { const o = J(`${lv}_${sc}`); if (!o) continue;
    for (const r of o.runs) { const c = r.chk; t.t1J = Math.max(t.t1J, c.t1MaxJ); t.t1T = Math.max(t.t1T, c.t1MaxT); t.t1F += c.t1Foreign; for (const k in t.t3) t.t3[k] += c.t3[k]; t.t4b += c.t4Bad; t.t4s += c.t4Steps; t.t5o += c.t5Out; t.t5c += c.t5Closed;
      for (const L of r.ledgers) { if (!L.entered) continue; t.t2max = Math.max(t.t2max, L.Wtool ?? 0); if (L.pierced) { t.nP++; if ((L.Wtool ?? 0) > 0.05) t.t2bad++; if (!L.preTap) t.d12.push(Math.abs(L.LinMax - L.toolMax)); } t.bS += L.boneSteps || 0; t.bC += L.boneCapped || 0; t.bHit += L.boneHit || 0; t.bBroke += L.boneBroke || 0; } } }
  console.log(`[${lv}] T1 |ΣJ| ${t.t1J.toExponential(1)} · |Στ| ${t.t1T.toExponential(1)} · 엉뚱한 몸 ${t.t1F} | T2 장부마다 도구가 잰 일 최고 ${t.t2max.toFixed(4)} J · 뚫림 ${t.nP} 가운데 +0.05 넘음 ${t.t2bad} | T3 ${JSON.stringify(t.t3)} | T4 ${t.t4b}/${t.t4s} | T5 ${t.t5o} · ${t.t5c} | T12 가운데 ${(100 * q(t.d12, 0.5)).toFixed(2)} cm · 90 % ${(100 * q(t.d12, 0.9)).toFixed(2)} · 2 cm 넘음 ${t.d12.filter((x) => x > 0.02).length}/${t.d12.length} | 뼈 띠 스텝 ${t.bS} · 상한 걸린 ${t.bC} · 띠 만남 ${t.bHit} · 깨짐 ${t.bBroke}`);
}
// T6
for (const sc of scenes) { const b = J(`base_${sc}`); if (!b) continue;
  const row = [sc];
  for (const lv of ['mid', 'low', 'high']) { const n = J(`${lv}_${sc}`); if (!n) continue;
    const cnt = (o, skip) => o.runs.reduce((a, r) => a + (skip.has(`${r.W}:${r.seed}`) ? 0 : Object.values(r.stuck).reduce((x, s) => x + (sc === 'fight' ? s.n06 : s.maxS > 0.6 ? 1 : 0), 0)), 0);
    const pre = new Set(n.runs.filter((r) => r.ledgers.some((L) => L.preTap)).map((r) => `${r.W}:${r.seed}`));
    const drops = (o) => o.runs.reduce((a, r) => a + r.drops, 0);
    for (const W of ['rapier', 'longsword']) { const f = (o) => ({ runs: o.runs.filter((r) => r.W === W) }); const pw = new Set([...pre].filter((k) => k.startsWith(W)));
      row.push(`${lv} ${W}: 바탕 ${cnt(f(b), new Set())} → ${cnt(f(n), new Set())} (탭 전 장부 판 ${pw.size} 빼면 ${cnt(f(b), pw)} → ${cnt(f(n), pw)}) · 떨굼 ${drops(f(b))} → ${drops(f(n))}`); } }
  console.log('T6 ' + row.join(' | '));
}
