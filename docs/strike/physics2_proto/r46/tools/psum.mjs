// r46 요약 — pmeasure.mjs 의 json 을 묶음마다 (읽기만). node psum.mjs <json…>   (r44 psum 을 본뜨고 뼈 · 겉 깊이 · T3 이어짐 · T5 셋 · T13 ② · 에너지를 더함)
import { readFileSync } from 'node:fs';
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const cm = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) : '-'); const f3 = (x) => (Number.isFinite(x) ? x.toFixed(3) : '-'); const f0 = (x) => (Number.isFinite(x) ? x.toFixed(0) : '-');
const mx = (a) => (a.length ? Math.max(...a) : NaN);
for (const f of process.argv.slice(2)) {
  const o = JSON.parse(readFileSync(f, 'utf8'));
  const groups = new Map();
  for (const r of o.runs) { const k = `${o.scene}${r.mode ? ':' + r.mode : ''}:${r.W}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  for (const [k, runs] of groups) {
    const Ls = runs.flatMap((r) => r.ledgers.map((L) => ({ ...L, seed: r.seed })));
    const ent = Ls.filter((L) => L.entered && !L.preTap); const pre = Ls.filter((L) => L.preTap); const pier = ent.filter((L) => L.pierced);
    const wounds = runs.flatMap((r) => r.rows.filter((x) => x.cat === 'wound'));
    const zones = {}; for (const L of pier) zones[L.zone] = (zones[L.zone] || 0) + 1;
    const ends = {}; for (const L of Ls) ends[L.end ?? 'open'] = (ends[L.end ?? 'open'] || 0) + 1;
    const met = Ls.filter((L) => L.boneHit > 0); const brk = Ls.filter((L) => L.boneBroke > 0); const stop = met.filter((L) => !(L.boneBroke > 0)); const skip = Ls.filter((L) => L.boneSkip > 0);
    const passBad = Ls.filter((L) => L.boneShape && !(L.boneBroke > 0) && (L.bonePass ?? -1) > 0.005);
    const sdep = ent.map((L) => L.sdep ?? 0); const dur = ent.map((L) => L.dur ?? NaN).filter(Number.isFinite);
    const t = { t1J: 0, t1T: 0, t1F: 0, t3: { pierce: 0, rigid: 0, cut: 0, secret: 0, ghost: 0 }, run: { one: 0, two: 0, long: 0 }, t4b: 0, t4s: 0, t5o: 0, t5c: 0, t5l: 0, t5J: 0, close: {}, b: { mis: 0, steps: 0, keJump: 0, Wpos: 0, W: [], set: [], brk: [], drop: [], all: [] }, longL: [], misL: [] };
    for (const r of runs) { const c = r.chk; t.t1J = Math.max(t.t1J, c.t1MaxJ); t.t1T = Math.max(t.t1T, c.t1MaxT); t.t1F += c.t1Foreign; for (const kk in t.t3) t.t3[kk] += c.t3[kk]; for (const kk in t.run) t.run[kk] += c.t3Run?.[kk] ?? 0; t.t4b += c.t4Bad; t.t4s += c.t4Steps; t.t5o += c.t5Out; t.t5c += c.t5Closed; t.t5l += c.t5Line ?? 0; t.t5J = Math.max(t.t5J, c.t5ClosedJmax ?? 0); for (const kk in c.t5Close || {}) t.close[kk] = (t.close[kk] || 0) + c.t5Close[kk];
      if (c.b) { t.b.mis += c.b.mis; t.b.steps += c.b.steps; t.b.keJump = Math.max(t.b.keJump, c.b.keJump); t.b.Wpos += c.b.WbonePos; t.b.W.push(...c.b.Wbone); t.b.set.push(...c.b.dKEset); t.b.brk.push(...c.b.dKEbreak); t.b.drop.push(...c.b.dKEdrop); t.b.all.push(...(c.b.dKEall || [])); t.misL.push(...c.b.misList.map((x) => ({ seed: r.seed, ...x }))); }
      t.longL.push(...(c.t3LongList || []).map((x) => ({ seed: r.seed, ...x }))); }
    const W = Ls.filter((L) => L.entered).map((L) => L.Wtool ?? 0); const t2bad = Ls.filter((L) => L.pierced && (L.Wtool ?? 0) > 0.05).length;
    const d12 = pier.map((L) => Math.abs(L.LinMax - L.toolMax)); const d12b = d12.filter((x) => x > 0.02).length;
    const stuckL = runs.flatMap((r) => Object.entries(r.stuck).filter(([, s]) => (o.scene === 'fight' ? s.n06 > 0 : s.maxS > 0.6)).map(([a, s]) => `${r.seed}${o.scene === 'fight' ? 'x' + s.n06 : ''}`));
    const stuck = runs.reduce((a, r) => a + Object.values(r.stuck).reduce((b, s) => b + (o.scene === 'fight' ? s.n06 : s.maxS > 0.6 ? 1 : 0), 0), 0);
    const evs = runs.flatMap((r) => Object.values(r.stuck).flatMap((x) => (x.evs || []).map((e) => ({ seed: r.seed, ...e }))));
    const cls = { 장면끝: 0, 과녁이듦: 0, 친쪽이듦: 0, 그밖: 0 }; for (const e of evs) { if (e.end === 'scene') cls.장면끝++; else if (e.dT > 0.03 && e.dT >= e.dA) cls.과녁이듦++; else if (e.dA > 0.03) cls.친쪽이듦++; else cls.그밖++; }
    const drops = runs.reduce((a, r) => a + r.drops, 0); const deaths = runs.flatMap((r) => r.deaths.map((d) => d.t));
    const lens = runs.map((r) => (r.deaths.length ? Math.min(...r.deaths.map((d) => d.t)) : r.len ?? NaN));
    const typ = {}; for (const w of wounds) { const kk = `${w.type}${w.pierce ? '(새)' : ''}`; typ[kk] = (typ[kk] || 0) + 1; }
    const fF = met.map((L) => L.bFirst).filter(Number.isFinite), fM = met.map((L) => L.bMax).filter(Number.isFinite);
    const near = o.scene === 'near' ? runs.map((r) => r.dTap).filter(Number.isFinite) : [];
    console.log(`## ${k} · ${f.split('/').pop()} · bone ${o.bone ?? '-'}${near.length ? ` · 탭 때 칼끝 ↔ 겉 최소 ${cm(Math.min(...near))} cm · 5 cm 밑 ${near.filter((x) => x <= 0.05).length}` : ''}`);
    console.log(`  판 ${runs.length} · 문 연 장부 ${Ls.length - pre.length} 끝 ${JSON.stringify(ends)} · 든 ${ent.length} · 뚫림 ${pier.length} (깊은 ${pier.filter((L) => L.deep).length}) · 등으로 ${pier.filter((L) => L.through).length} · 탭 전 ${pre.length} · 부위 ${JSON.stringify(zones)}`);
    console.log(`  뼈 만남 ${met.length} · 깨짐 ${brk.length} · 멎음 ${stop.length} · 문 스텝에 지나감 ${skip.length} | 엔진 뼈 힘 첫 스텝 가운데 ${f0(q(fF, 0.5))} · 90 % ${f0(q(fF, 0.9))} · 장부 최고 가운데 ${f0(q(fM, 0.5))} · 90 % ${f0(q(fM, 0.9))} · 최고 ${f0(mx(fM))} N`);
    console.log(`  겉 깊이 가운데 ${cm(q(sdep, 0.5))} · 90 % ${cm(q(sdep, 0.9))} · 최고 ${cm(mx(sdep))} cm | 몸 안 칼날 가운데 ${cm(q(pier.map((L) => L.LinMax), 0.5))} cm | 머문 가운데 ${f3(q(dur, 0.5))} · 90 % ${f3(q(dur, 0.9))} s`);
    console.log(`  상처 ${wounds.length} ${JSON.stringify(typ)} · 0.6 s 넘음 ${stuck} [${stuckL.join(' ')}] · 갈래 ${JSON.stringify(cls)} · 떨굼 ${drops}${o.scene === 'fight' ? ` · 죽음 ${deaths.length} · 싸움 길이 ${lens.map((x) => x.toFixed(1)).join(' ')}` : ''}`);
    console.log(`  T1 ${t.t1J.toExponential(1)} · ${t.t1T.toExponential(1)} · ${t.t1F} | T2 ${f3(mx(W))} J · 넘음 ${t2bad} | T3 ${JSON.stringify(t.t3)} 이어짐 ${JSON.stringify(t.run)} | T4 ${t.t4b}/${t.t4s} | T5 ① ${t.t5o} ② ${t.t5l} ③ ${t.t5c} (J 최고 ${f3(t.t5J)}) 닫힘 ${JSON.stringify(t.close)} | T12 ${cm(q(d12, 0.5))} · ${d12b}/${d12.length}`);
    console.log(`  T13② 어긋남 ${t.b.mis} / 뼈 스텝 ${t.b.steps} · 안 깨지고 5 mm 넘게 지남 ${passBad.length} | 에너지: 만들/지울 때 순간 ΔKE 최고 ${t.b.keJump.toExponential(1)} J · 뼈 닿음 일 최고 ${f3(mx(t.b.W))} J (+0.05 넘음 ${t.b.Wpos}) · 엔진 한 스텝 ΔKE(칼+토막) 세운 뒤 최고 ${f3(mx(t.b.set))} · 깨진 뒤 ${f3(mx(t.b.brk))} · 지운 뒤 ${f3(mx(t.b.drop))} J (든 장부 모든 스텝: 99 % ${f3(q(t.b.all, 0.99))} · 최고 ${f3(mx(t.b.all))} J · ${t.b.all.length} 스텝)`);
    if (t.longL.length) console.log(`  T3 두 스텝 넘음: ${JSON.stringify(t.longL.slice(0, 5))}`);
    if (t.misL.length) console.log(`  T13② 어긋남: ${JSON.stringify(t.misL.slice(0, 5))}`);
  }
}
