// 선임의 가름 — 반사실(판마다 첫 판정): 판정을 2 s 버렸을 때 선 몫을 조건마다 · 바탕과 한도 1.4
// 선 것의 잣대는 §7 의 반박이 쓴 것: 골반이 0.475 m 밑으로 안 가고 땅에 닿은 곳이 없음(가슴 75° 기욺만으로는 쓰러짐으로 안 셈)
import fs from 'fs';
const O = process.argv[2];
const fj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const hows = new Set();
for (const c of ['base', 'c14']) {
  const rows = [...fj(`${O}/cf_${c}_9760.json`), ...fj(`${O}/cf_${c}_9930.json`)];
  const J = rows.filter(r => r.judge);
  console.log(`\n== ${c}: 판 ${rows.length} · 첫 판정 ${J.length} · 판정 앞까지 두 갈래가 같음 ${J.filter(r => r.sameUntilJudge === true).length}/${J.length}`);
  const by = {};
  for (const r of J) { const k = r.judge.cond; (by[k] ??= []).push(r); hows.add(r.cf?.realHow); hows.add(r.base?.realHow); }
  for (const [k, a] of Object.entries(by)) {
    const standAt = a.filter(r => r.judge.realAtJudge == null);
    const stood = standAt.filter(r => r.cf && r.cf.pelvisLowT == null && !/ground|touch|땅/.test(String(r.cf.realHow)) );
    const stoodStrict = standAt.filter(r => r.cf && r.cf.realT == null);
    const self = a.filter(r => !r.judge.woundRecent && !r.judge.foeTouch).length;
    console.log(`  ${k}: 판정 ${a.length} · 그때 서 있음 ${standAt.length} · 판정을 버리면 섬 ${stood.length}/${standAt.length} (가슴 75° 도 쓰러짐으로 세면 ${stoodStrict.length}) · 골반 낮은 값 가운데 ${stood.length ? stood.map(r => r.cf.minPelvis).sort()[Math.floor(stood.length / 2)] : '-'} · 맞지도 닿지도 않은 판정 ${self}`);
    if (k === 'tilt') for (const r of a) console.log(`     씨앗 ${r.seed} ${r.w.join('/')} who ${r.judge.who} t ${r.judge.t} 기욺 ${r.judge.tilt} 골반 ${r.judge.pelvis} 치는 중 ${r.judge.swinging}/${r.judge.stroke} 맞은 뒤 ${r.judge.woundRecent} 닿음 ${r.judge.foeTouch} | 버리면: 쓰러짐 ${r.cf?.realT}/${r.cf?.realHow} 골반 낮음 ${r.cf?.pelvisLowT} 풀림 ${r.cf?.clearT} 골반 최저 ${r.cf?.minPelvis} 기욺 최고 ${r.cf?.maxTilt} 다시 침 ${r.cf?.attackT}`);
  }
}
console.log('\nrealHow 값:', [...hows].join(', '));
