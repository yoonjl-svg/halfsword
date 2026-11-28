// r44 요약 — pmeasure.mjs 의 json 들을 묶음마다 표로 (읽기만). node psum.mjs <json…>
//  획 = 판 하나의 지켜본 공격자 탭(near · lunge) / 싸움은 판 하나를 묶음으로. 탭 전부터 있던 장부(preTap — 장면이 과녁을 칼 위에 놓아 생김)는 뚫림 · 깊이 셈에서 빼고 따로 적음.
import { readFileSync } from 'node:fs';
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const cm = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) : '-');
const f3 = (x) => (Number.isFinite(x) ? x.toFixed(3) : '-');
for (const f of process.argv.slice(2)) {
  const o = JSON.parse(readFileSync(f, 'utf8'));
  const groups = new Map();
  for (const r of o.runs) { const k = `${o.scene}${r.mode ? ':' + r.mode : ''}:${r.W}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  for (const [k, runs] of groups) {
    const Ls = runs.flatMap((r) => r.ledgers.map((L) => ({ ...L, seed: r.seed })));
    const ent = Ls.filter((L) => L.entered && !L.preTap); const pre = Ls.filter((L) => L.preTap);
    const pier = ent.filter((L) => L.pierced);
    const strokesWith = (pred) => runs.filter((r) => r.ledgers.some((L) => !L.preTap && pred(L))).length;
    const wounds = runs.flatMap((r) => r.rows.filter((x) => x.cat === 'wound'));
    const zones = {}; for (const L of pier) zones[L.zone] = (zones[L.zone] || 0) + 1;
    const ends = {}; for (const L of Ls) ends[L.end ?? 'open'] = (ends[L.end ?? 'open'] || 0) + 1;
    const dep = pier.map((L) => L.LinMax); const dur = ent.map((L) => L.dur ?? NaN).filter(Number.isFinite);
    const boneStop = pier.filter((L) => L.boneHit > 0 && L.boneHit > L.boneBroke && !L.through).length;
    const t = { t1J: 0, t1T: 0, t1F: 0, t3: { pierce: 0, rigid: 0, cut: 0, secret: 0, ghost: 0 }, t4b: 0, t4s: 0, t5o: 0, t5c: 0 };
    for (const r of runs) { const c = r.chk; t.t1J = Math.max(t.t1J, c.t1MaxJ); t.t1T = Math.max(t.t1T, c.t1MaxT); t.t1F += c.t1Foreign; for (const kk in t.t3) t.t3[kk] += c.t3[kk]; t.t4b += c.t4Bad; t.t4s += c.t4Steps; t.t5o += c.t5Out; t.t5c += c.t5Closed; }
    const W = Ls.filter((L) => L.entered).map((L) => L.Wtool ?? 0); const t2bad = Ls.filter((L) => L.pierced && (L.Wtool ?? 0) > 0.05).length;
    const d12 = pier.filter((L) => !L.preTap).map((L) => Math.abs(L.LinMax - L.toolMax)); const d12b = d12.filter((x) => x > 0.02).length;
    const stuck = runs.reduce((a, r) => a + Object.values(r.stuck).reduce((b, s) => b + (o.scene === 'fight' ? s.n06 : s.maxS > 0.6 ? 1 : 0), 0), 0);
    const drops = runs.reduce((a, r) => a + r.drops, 0);
    const deaths = runs.flatMap((r) => r.deaths.map((d) => d.t));
    const typ = {}; for (const w of wounds) { const kk = `${w.type}${w.pierce ? '(새)' : ''}`; typ[kk] = (typ[kk] || 0) + 1; }
    console.log(`## ${k} · ${f.split('/').pop()} · lvl ${o.lvl ?? (o.pierce ? 'mid(칸)' : '바탕')}`);
    console.log(`  판 ${runs.length} · 문 연 장부 ${Ls.length - pre.length} (끝: ${JSON.stringify(ends)}) · 든 장부 ${ent.length} · 든 획 ${strokesWith((L) => L.entered)} · 뚫린 장부 ${pier.length} · 뚫린 획 ${strokesWith((L) => L.pierced)} · 깊은 ${pier.filter((L) => L.deep).length} / 얕은 ${pier.filter((L) => !L.deep).length} · 등으로 나감 ${pier.filter((L) => L.through).length} · 뼈에서 멎음 ${boneStop} (뼈 띠에 든 ${pier.filter((L) => L.boneHit > 0).length}) · 탭 전 장부 ${pre.length}`);
    console.log(`  부위 ${JSON.stringify(zones)} · 깊이(몸 안 칼날 · 장부) 가운데 ${cm(q(dep, 0.5))} · 90 % ${cm(q(dep, 0.9))} · 최고 ${cm(Math.max(...dep))} cm · 머문 시간 가운데 ${f3(q(dur, 0.5))} · 90 % ${f3(q(dur, 0.9))} · 최고 ${f3(Math.max(...dur))} s · 들 때 축 빠르기 가운데 ${f3(q(ent.map((L) => L.vIn).filter(Number.isFinite), 0.5))} m/s`);
    console.log(`  상처 줄 ${wounds.length} ${JSON.stringify(typ)} · 0.6 s 넘게 칼날이 몸과 겹친 ${o.scene === 'fight' ? '묶음' : '획'} ${stuck} · 칼 떨굼 ${drops}${o.scene === 'fight' ? ` · 죽음 ${deaths.length} (때 ${deaths.map((x) => x.toFixed(1)).join(' ')})` : ''}`);
    console.log(`  T1 |ΣJ| 최고 ${t.t1J.toExponential(2)} · |Στ| ${t.t1T.toExponential(2)} · 엉뚱한 몸 ${t.t1F} | T2 도구가 잰 일 최고 ${f3(Math.max(0, ...W))} J · +0.05 넘은 뚫림 ${t2bad} | T3 ${JSON.stringify(t.t3)} | T4 ${t.t4b} / ${t.t4s} | T5 열린 채 밖 ${t.t5o} · 닫힌 뒤 겹침 ${t.t5c} | T12 가운데 차 ${cm(q(d12, 0.5))} cm · 2 cm 넘는 ${d12b} / ${d12.length}`);
  }
}
