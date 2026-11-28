// rmeasure.mjs 결과 요약 (읽기만). node rsum.mjs <out 폴더>
import { readFileSync, readdirSync } from 'node:fs';
const D = process.argv[2];
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const cm = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) : '-');
const DT = 1 / 120;
for (const f of readdirSync(D).filter((x) => x.endsWith('.json') && !x.startsWith('smoke')).sort()) {
  const o = JSON.parse(readFileSync(`${D}/${f}`, 'utf8'));
  for (const W of ['rapier', 'longsword']) {
    const R = o.runs.filter((r) => r.W === W); if (!R.length) continue;
    const L = R.flatMap((r) => r.leds.map((l) => ({ ...l, seed: r.seed })));
    const ent = L.filter((l) => l.entered); const pre = ent.filter((l) => l.kFirst === 0 && l.firstLen > 0); const ent2 = ent.filter((l) => !(l.kFirst === 0 && l.firstLen > 0));
    const pier = ent2.filter((l) => l.pierced);
    const t1 = R.reduce((a, r) => ({ maxJ: Math.max(a.maxJ, r.t1.maxJ), maxT: Math.max(a.maxT, r.t1.maxT), calls: a.calls + r.t1.calls, foreign: a.foreign + r.t1.foreign, odd: a.odd + r.t1.odd }), { maxJ: 0, maxT: 0, calls: 0, foreign: 0, odd: 0 });
    const t3 = R.reduce((a, r) => { for (const k of ['stepsIn', 'pierce', 'rigid', 'cut', 'secret', 'ghost']) a[k] = (a[k] ?? 0) + r.t3[k]; return a; }, {});
    const gl = R.flatMap((r) => r.t3.ghostList);
    const t4 = R.reduce((a, r) => ({ steps: a.steps + r.t4.steps, bad: a.bad + r.t4.bad }), { steps: 0, bad: 0 });
    const Epos = ent.filter((l) => l.E > 0.05); const EposAny = ent.filter((l) => l.Epos > 0.05);
    const out2 = L.filter((l) => l.outMax > 2), out3 = L.filter((l) => l.outMax > 3);
    const ends = {}; for (const l of L) ends[l.end ?? 'open'] = (ends[l.end ?? 'open'] ?? 0) + 1;
    const closeOv = L.filter((l) => l.end && l.closeOv); const closeIn = L.filter((l) => l.end && l.closeD > 0.005);
    const nextOv = L.filter((l) => l.end && l.nextOv); const nextIn = L.filter((l) => l.end && l.nextD > 0.005);
    const d12 = ent2.filter((l) => l.ledLenMax > 0).map((l) => l.dMaxDiff); const dstep = ent2.filter((l) => l.dMed != null).map((l) => l.dMed);
    const jo = pier.filter((l) => l.Jother > 1e-6);
    const wounds = R.flatMap((r) => r.wounds.filter((w) => w.wound)); const wPre = wounds.filter((w) => w.pre);
    // 같은 장부 동안 + 닫힌 뒤 0.6 s 안 같은 부위 다른 상처 (두 번 세기 후보)
    let dbl = 0; const dblL = [];
    for (const r of R) for (const l of r.leds) { if (!l.pierced) continue; const k1 = l.kEnd ?? 1e9; const ws = r.wounds.filter((w) => w.wound && w.part === l.part && w.att === l.att && !w.pre && w.k >= (l.kPierce ?? l.kFirst) && w.k <= k1 + 72); if (ws.length) { dbl++; if (dblL.length < 8) dblL.push(`${r.seed}:${l.part}:${ws.map((w) => w.type + '@' + (w.k - (l.kPierce ?? 0))).join(',')}`); } }
    const ents = R.flatMap((r) => r.entries); const entFast = ents.filter((e) => e.sAx > 2.4);
    const entCls = (A) => ({ n: A.length, led: A.filter((e) => e.led).length, rigid: A.filter((e) => !e.led && e.rigid).length, cut: A.filter((e) => !e.led && !e.rigid && e.cut).length, none: A.filter((e) => !e.led && !e.rigid && !e.cut).length });
    const gw = {}; for (const r of R) for (const [k, v] of Object.entries(r.gateWhy)) gw[k] = (gw[k] ?? 0) + v;
    const stuck = R.reduce((a, r) => a + r.stuck06, 0), drops = R.reduce((a, r) => a + r.drops, 0);
    const down = ent.filter((l) => l.vicDown > 0).length, dead = ent.filter((l) => l.vicDead > 0).length;
    const mutual = R.reduce((a, r) => a + r.mutual, 0);
    const deaths = R.flatMap((r) => (r.deaths || []).map((d) => `${r.seed}:${d.f}@${d.t}`));
    const notEnt = L.filter((l) => !l.entered); const notEntSteps = notEnt.map((l) => (l.kEnd ?? l.kFirst) - l.kFirst + 1);
    console.log(`\n## ${f.replace('.json', '')} ${W} · 판 ${R.length}`);
    console.log(`장부 ${L.length} · 든 ${ent.length} (탭 전 ${pre.length}) · 뚫림(탭 전 뺌) ${pier.length} · 끝 ${JSON.stringify(ends)} · 안 든 장부의 닫힘까지 스텝 최고 ${Math.max(0, ...notEntSteps)}`);
    console.log(`T1 부름 ${t1.calls} · |ΣJ| ${t1.maxJ.toExponential(1)} · |Στ| ${t1.maxT.toExponential(1)} · 엉뚱한 몸 ${t1.foreign} · 홀수 ${t1.odd}`);
    console.log(`T2 든 장부 ${ent.length} 가운데 합 > +0.05 J ${Epos.length} · 도중 누적 최고 > +0.05 ${EposAny.length} · 합 최고 ${Math.max(-1e9, ...ent.map((l) => l.E)).toFixed(3)} J · 누적 최고 ${Math.max(0, ...ent.map((l) => l.Epos)).toFixed(3)} · 짝 하나 최고 ${Math.max(0, ...ent.map((l) => l.maxImpE)).toExponential(2)} · 처음 본 칼끝 > 5 mm 든 장부 ${ent.filter((l) => l.firstTipD > 0.005).length}`);
    console.log(`T3 중심선 안 >5mm 스텝 ${t3.stepsIn}: 장부 ${t3.pierce} · 굳은 ${t3.rigid} · 옛 가름 ${t3.cut} · 비기 ${t3.secret} · 유령 ${t3.ghost} ${gl.length ? JSON.stringify(gl.slice(0, 4)) : ''}`);
    console.log(`T4 옆 > 0.05 스텝 ${t4.steps} · 옆 충격량 0 ${t4.bad}`);
    console.log(`T5 열린 채 안 겹침 >2 스텝 ${out2.length} · >3 스텝 ${out3.length} · 닫힐 때 겹침 ${closeOv.length} (중심선 >5mm ${closeIn.length}) [${closeOv.map((l) => l.seed + ':' + l.end).join(' ')}] · 다음 스텝 겹침 ${nextOv.length} (중심선 >5mm ${nextIn.length}) [${nextOv.map((l) => `${l.seed}:${l.part}:${l.end}:re${l.reopen ? 1 : 0}:sc${l.nextRigid}`).join(' ')}]`);
    console.log(`T6 1 cm 넘게 0.6 s 넘음 ${stuck} · 떨굼 ${drops}`);
    console.log(`T12 장부 최고 대 100 점 최고 차 가운데 ${cm(q(d12, 0.5))} · 90 % ${cm(q(d12, 0.9))} · > 2 cm ${d12.filter((x) => x > 0.02).length}/${d12.length} · 스텝 차 가운데의 가운데 ${cm(q(dstep, 0.5))}`);
    console.log(`흠3 뚫린 장부 ${pier.length} 가운데 다른 토막 엔진 충격량 > 0 ${jo.length} · 최고 ${Math.max(0, ...pier.map((l) => l.Jother)).toFixed(3)} N·s · 합 가운데 ${q(jo.map((l) => l.Jother), 0.5)?.toFixed?.(3)}`);
    console.log(`상처 ${wounds.length} (장부 ${wPre.length} · 옛 길 ${wounds.length - wPre.length}: 찌름 ${wounds.filter((w) => !w.pre && w.type === 'stab').length} · 벰 ${wounds.filter((w) => !w.pre && w.type === 'cut').length}) · 장부 중 · 뒤 0.6 s 같은 부위 다른 상처 ${dbl} ${dblL.join(' ')}`);
    console.log(`칼끝 새로 듦 ${JSON.stringify(entCls(ents))} · 축 > 2.4 m/s ${JSON.stringify(entCls(entFast))} · 문 이유 ${JSON.stringify(gw)}`);
    console.log(`쓰러진 몸 장부 ${down} · 죽은 몸 장부 ${dead} · 서로 장부 스텝 ${mutual} · 죽음 ${deaths.join(' ')}`);
  }
}
