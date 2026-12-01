import fs from 'fs';
const [O1, O2] = process.argv.slice(2);
const rd = f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"seed"')).map(l => JSON.parse(l));
for (const [tag, fb, fc] of [['앞(본 판)', `${O1}/cc_base.txt`, `${O1}/cc_c14.txt`], ['안 본 판', `${O2}/cc_base_9801.txt`, `${O2}/cc_c14_9801.txt`]]) {
  const B = rd(fb), C = rd(fc);
  console.log(tag, '씨앗', B[0].seed, '~', B[B.length - 1].seed, '판', B.length, C.length);
  console.log('  바탕 판마다 밀치기:', B.map(r => r.shove).join(' '), '합', B.reduce((a, r) => a + r.shove, 0));
  console.log('  1.4  판마다 밀치기:', C.map(r => r.shove).join(' '), '합', C.reduce((a, r) => a + r.shove, 0));
  console.log('  1 m 안 시간 합: 바탕', B.reduce((a, r) => a + r.near1, 0).toFixed(1), '1.4', C.reduce((a, r) => a + r.near1, 0).toFixed(1), '· 넘어짐 바탕', B.reduce((a, r) => a + r.downs, 0), '1.4', C.reduce((a, r) => a + r.downs, 0));
}
for (const f of fs.readdirSync(O2).filter(x => x.startsWith('sp_') && x.endsWith('.txt')).sort()) {
  const t = fs.readFileSync(O2 + '/' + f, 'utf8').split('\n').find(l => l.startsWith('{'));
  if (!t) { console.log(f.replace('.txt', ''), '(재는 중)'); continue; }
  const j = JSON.parse(t);
  console.log(f.replace('.txt', ''), '빠르기', j.vMean, '꼭대기', j.vTop, '넘어짐', j.falls + '/' + j.n, '걸음', j.stride, '박자', j.cad, '뛴 빠르기', j.vRun, '엉덩 · 무릎 · 발목 한도 넘음', j.hip, j.knee, j.ankle);
}
