// 무기끼리 판을 짝마다: 레이피어가 낸 상처 · 죽인 판 · 상대가 넘어진 수 · 죽인 판에서 상대가 넘어진 적이 있었나
import fs from 'fs';
const load = (g) => g.split(',').flatMap((p) => fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
const sets = process.argv.slice(2).map((a) => { const [t, f] = a.split('='); return [t, load(f)]; });
for (const [tag, R] of sets) {
  console.log(`■ ${tag}`);
  for (const me of ['rapier', 'longsword', 'zweihander']) for (const foe of ['longsword', 'rapier', 'zweihander']) {
    if (me === foe) continue;
    let n = 0, kills = 0, dealtW = 0, dealtS = 0, foeDowns = 0, killAfterDown = 0, myDowns = 0, died = 0, tk = [];
    for (const r of R) {
      let m, f; if (r.wP === me && r.wE === foe) { m = 'P'; f = 'E'; } else if (r.wE === me && r.wP === foe) { m = 'E'; f = 'P'; } else continue;
      n++; if (r['dead' + f]) { kills++; if (r['downs' + f] > 0) killAfterDown++; tk.push(r['t' + f]); } if (r['dead' + m]) died++;
      dealtW += r['wounds' + f]; dealtS += r['sev' + f]; foeDowns += r['downs' + f]; myDowns += r['downs' + m];
    }
    if (!n) continue; tk.sort((a, b) => a - b);
    console.log(`   ${me.padEnd(10)} 대 ${foe.padEnd(10)} 판 ${n} · 죽인 ${kills} (상대가 넘어진 적 있는 판 ${killAfterDown}) · 죽은 ${died} · 낸 상처 ${dealtW} (세기 ${dealtS.toFixed(0)}) · 상대 넘어짐 ${foeDowns} · 내 넘어짐 ${myDowns} · 죽인 때 가운데 ${tk.length ? tk[tk.length >> 1] : '-'}`);
  }
}
