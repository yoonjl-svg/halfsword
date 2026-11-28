// r46 읽는 쪽 요약 — rmeasure json 묶음마다 줄 값. node rsum.mjs <json…>
import { readFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const o = JSON.parse(readFileSync(f, 'utf8')); const name = f.split('/').pop().replace('.json', '');
  for (const W of [...new Set(o.runs.map((r) => r.W))]) {
    const R = o.runs.filter((r) => r.W === W); const S = (fn) => R.reduce((a, r) => a + (fn(r) || 0), 0); const L = R.flatMap((r) => r.leds.map((l) => ({ ...l, seed: r.seed })));
    const runs = { one: S((r) => r.t3.runs.one), two: S((r) => r.t3.runs.two), long: S((r) => r.t3.runs.long) };
    const ent = L.filter((l) => l.entered); const d = ent.map((l) => l.dMed).filter((x) => x != null).sort((a, b) => a - b);
    const st = R.flatMap((r) => r.stuck06.map((e) => ({ ...e, seed: r.seed })));
    const bone = L.filter((l) => l.boneMet); const br = bone.filter((l) => l.broke);
    const B = (k) => S((r) => r.b?.[k]);
    console.log(`[${name} ${W}] 판 ${R.length} · dTap 최소 ${Math.min(...R.map((r) => r.dTap ?? 9)).toFixed(3)}`);
    console.log(`  T1 부름 ${S((r) => r.t1.calls)} · 엉뚱한 몸 ${S((r) => r.t1.foreign)} · |ΣJ| 최고 ${Math.max(0, ...R.map((r) => r.t1.maxJ)).toExponential(1)} | 판정 안 몸 쓰기 ${JSON.stringify(R.reduce((a, r) => { for (const k in r.writes) a[k] = (a[k] ?? 0) + r.writes[k]; return a; }, {}))}`);
    console.log(`  T3 중심선 5mm 안 스텝 ${S((r) => r.t3.stepsIn)} · 장부 ${S((r) => r.t3.pierce)} · 굳은 ${S((r) => r.t3.rigid)} · 옛 가름 ${S((r) => r.t3.cut)} · 비기 ${S((r) => r.t3.secret)} · 유령 ${S((r) => r.t3.ghost)} (이어짐 1/2/2넘음 = ${runs.one}/${runs.two}/${runs.long}) ${JSON.stringify(R.flatMap((r) => r.t3.list)).slice(0, 300)}`);
    console.log(`  T4 ${S((r) => r.t4.bad)}/${S((r) => r.t4.steps)} | T5 ① ${S((r) => r.t5.open3)} ② ${S((r) => r.t5.closedIn)} ③ 겹침 ${S((r) => r.t5.nextOv)} (엔진이 민 것 ${S((r) => r.t5.nextOvPushed)} · 최고 ${Math.max(0, ...R.map((r) => r.t5.nextOvJmax)).toFixed(3)} N·s) ${JSON.stringify(R.flatMap((r) => [...r.t5.closedInList, ...r.t5.nextList])).slice(0, 400)}`);
    console.log(`  T6 0.6s 넘음 ${st.length} (뼈 깨진 판 ${st.filter((e) => e.broke).length}) · 최고 ${Math.max(0, ...R.map((r) => r.stuckMax)).toFixed(2)} s · 떨굼 ${S((r) => r.drops)} · 상처 ${S((r) => r.wounds)} | dA/dT ${st.filter((e) => e.dA != null).map((e) => `${e.seed}:${(e.dA * 100).toFixed(0)}/${(e.dT * 100).toFixed(0)}`).join(' ')}`);
    console.log(`  T12 든 장부 ${ent.length} · 가운데 차 ${d.length ? (d[d.length >> 1] * 100).toFixed(2) : '-'} cm · 90% ${d.length ? (d[Math.floor(d.length * 0.9)] * 100).toFixed(2) : '-'} · 2cm 넘은 장부 ${ent.filter((l) => l.dMed > 0.02).length}/${ent.length}`);
    if (o.hasEng) {
      console.log(`  T13② 뼈 사건(힘>0 또는 깨짐) 스텝 ${B('ev')} · 어긋남(날 힘) ${B('mis')} · 어긋남(고친 힘 ×6/7) ${B('misCorr')} · 안 깨지고 뼈 겉 5mm 넘게 지남 ${B('passNoBreak')} · 장부: 만남 ${bone.length} 깨짐 ${br.length} · 만난 첫 힘 가운데 ${bone.length ? bone.map((l) => l.Fmax).sort((a, b) => a - b)[bone.length >> 1].toFixed(0) : '-'} N · 안 깨진 장부 지남 최고 ${Math.max(0, ...bone.filter((l) => !l.broke).map((l) => l.passMax)).toFixed(4)} m ${JSON.stringify(R.flatMap((r) => [...r.b.misList, ...r.b.passList])).slice(0, 300)}`);
      const BZ = { chest: [0.025, 0.01], head: [0.006, 0.007] }; const sk = L.filter((l) => BZ[l.zone0] && l.tip0 != null && l.tip0 > BZ[l.zone0][0] + BZ[l.zone0][1]);
      console.log(`  건너뜀: 뼈 zone 장부의 첫 스텝에 칼끝이 이미 뼈 깊이+두께를 지남 ${sk.length} (게임 셈 boneSkip ${L.filter((l) => l.skipG).length}) · 그 칼끝 축 빠르기 ${sk.map((l) => l.sAx0?.toFixed(2) + 'm/s@' + (l.tip0 * 100).toFixed(1) + 'cm ' + l.zone0).join(' ')} · 뼈 zone 장부 첫 축 빠르기 가운데 ${(() => { const a = L.filter((l) => BZ[l.zone0] && l.sAx0 != null).map((l) => l.sAx0).sort((x, y) => x - y); return a.length ? a[a.length >> 1].toFixed(2) : '-'; })()} m/s`);
      console.log(`  숨은: 질량·관성 바뀜(모양 단 몸) ${B('massBad')} · (모든 몸 · 다른 까닭 포함) ${B('massChgAll')} · 다른 것과 닿음 ${B('foreign')} (${S((r) => r.b.foreignJ).toFixed(3)} N·s) · 닫힌 장부의 모양 ${B('staleOpen')} · 끈 모양이 닿음 무리 남음 ${B('trashLive')} · 끈 모양 수명 최고 ${Math.max(0, ...R.map((r) => r.b.trashMax))} 스텝 · 깨진 다음 스텝 그 칼 ↔ 과녁 충격량 최고 ${Math.max(0, ...R.map((r) => r.b.afterBreakJ)).toFixed(3)} N·s (그 토막 ${Math.max(0, ...R.map((r) => r.b.abSeg ?? 0)).toFixed(3)} · 다른 토막 ${Math.max(0, ...R.map((r) => r.b.abOther ?? 0)).toFixed(3)} · 끈 모양 ${Math.max(0, ...R.map((r) => r.b.abTrash ?? 0)).toFixed(3)})`);
      console.log(`  뼈 닿음 일: 최고 ${Math.max(-99, ...R.map((r) => r.b.Wmax ?? -99)).toFixed(3)} J · +0.05 J 넘은 스텝 ${B('Wpos')} · 튐(갈라짐 > 0.05 m/s) ${B('bounce')} · 떨림(닿음 끊겼다 다시) ${B('toggles')} · 쓰러진 몸 닿음 스텝 ${B('downSteps')} · 두 부위 뼈 ${B('twoSeg')} · 서로 뼈 ${B('mutual')} ${JSON.stringify(R.flatMap((r) => r.b.Wlist)).slice(0, 300)}\n  고친 힘 어긋남 ${JSON.stringify(R.flatMap((r) => r.b.misCList ?? []))}\n  튐 ${JSON.stringify(R.flatMap((r) => r.b.bList ?? [])).slice(0, 500)}\n  깨진 뒤 그 토막 ${JSON.stringify(R.flatMap((r) => r.b.abList ?? [])).slice(0, 500)}`);
    }
  }
}
