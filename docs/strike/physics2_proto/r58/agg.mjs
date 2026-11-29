import { readFileSync } from 'node:fs';
const sets = process.argv.slice(2);
const rows = sets.flatMap((f) => JSON.parse(readFileSync(f))).filter((r) => r.judge);
const C = ['tilt', 'balance0', 'footing', 'sit', 'legs', 'other'];
const med = (a) => { a = a.filter((x) => x != null).sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : null; };
console.log('n', rows.length, 'allSame', rows.every((r) => r.sameUntilJudge === true), 'sameAtJudgeStep', rows.filter(r=>r.sameAtJudgeStep).length);
for (const c of C) {
  const R = rows.filter((r) => r.judge.cond === c); if (!R.length) { console.log(c, 0); continue; }
  const up = R.filter((r) => !r.judge.realAtJudge);
  const fell = up.filter((r) => r.cf.realT != null), stood = up.filter((r) => r.cf.realT == null);
  const resumed = stood.filter((r) => r.cf.clearT != null && (r.cf.attackT != null || r.cf.steps > 0));
  const resumedAtk = stood.filter((r) => r.cf.attackT != null);
  console.log(c, 'n', R.length, 'up', up.length, 'upright55', R.filter(r=>r.judge.upright).length, 'cfFell', fell.length, 'stood', stood.length, 'resumed', resumed.length, 'atk', resumedAtk.length,
    '| cfFell T', fell.map((r) => r.cf.realT + r.cf.realHow).join(' '), '| stood clear', stood.map((r) => r.cf.clearT).join(','), 'steps', stood.map(r=>r.cf.steps).join(','), 'atkT', stood.map(r=>r.cf.attackT).join(','), 'otherKO', R.filter(r=>r.otherKO).length);
  console.log('   at judge: tilt', R.map(r=>r.judge.tilt).join(','), 'pel', R.map(r=>r.judge.pelvis).join(','), 'comFoot', R.map(r=>r.judge.comFoot).join(','), 'offBal', R.map(r=>r.judge.offBal).join(','), 'foeTouch', R.filter(r=>r.judge.foeTouch>0).length, 'swing', R.filter(r=>r.judge.swinging||r.judge.stroke==='cut'||r.judge.stroke==='windup').length, 'wound', R.filter(r=>r.judge.woundRecent).length, 'heavy', R.filter(r=>r.judge.heavy).length, 'bal', R.map(r=>r.judge.bal).join(','));
  console.log('   base: realT', R.map(r=>r.base.realT).join(','), 'pelLow', R.map(r=>r.base.pelvisLowT).join(','), 'minPel', R.map(r=>r.base.minPelvis).join(','));
  console.log('   cf: minPel', R.map(r=>r.cf.minPelvis).join(','), 'maxTilt', R.map(r=>r.cf.maxTilt).join(','), 'stateEnd', R.map(r=>r.cf.stateEnd).join(','));
}
const up = rows.filter((r) => !r.judge.realAtJudge);
console.log('base pelvisLow median (upright at judge)', med(up.map((r) => r.base.pelvisLowT)), 'n reached', up.filter(r=>r.base.pelvisLowT!=null).length, '/', up.length, 'realT median', med(up.map(r=>r.base.realT)), 'reached', up.filter(r=>r.base.realT!=null).length);
for (const c of C) { const U = up.filter(r=>r.judge.cond===c); if (U.length) console.log('  ', c, 'pelLow', U.map(r=>r.base.pelvisLowT).join(','), 'med', med(U.map(r=>r.base.pelvisLowT)), 'heavy', U.filter(r=>r.judge.heavy).length); }
console.log('otherKO list', rows.filter(r=>r.otherKO).map(r=>r.seed+':'+JSON.stringify(r.otherKO)).join(' '));
