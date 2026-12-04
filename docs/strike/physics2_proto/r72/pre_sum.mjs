import fs from 'fs';
const dir = process.argv[2];
const CELLS = [['p3', '본판'], ['mM', '다치는 상대'], ['xF', '칼–몸 닿음 끔'], ['xG', '박힘 끔'], ['yB', '본판(까닭 적음)'], ['yF', '상대 칼 없음'], ['yM', '제 칼 없음'], ['yN', '밀치기·찍기 없음'], ['xA', '묶임 없음'], ['xB', '찍기 제자리'], ['xC', '찍기 없음'], ['xD', '다리 밀기 0'], ['xE', '밀치기 없음']];
const PW = [['thrustnear', 'rapier'], ['cutnear', 'zweihander'], ['cutnear', 'rapier'], ['thrustnear', 'longsword'], ['bump', 'zweihander'], ['bump', 'rapier'], ['bump', 'longsword']];
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const c = (a, f) => a.filter(f).length, mean = (a) => (a.length ? +(a.reduce((p, q) => p + q, 0) / a.length).toFixed(2) : null);
for (const [a, w] of PW) {
  console.log(`\n== ${a} ${w}`);
  for (const [cell, name] of CELLS) {
    const f = `${dir}/${a}_${cell}_${w}.txt`; if (!fs.existsSync(f)) continue;
    const R = fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"v"')).map((l) => JSON.parse(l)); if (!R.length) continue;
    const F = R.filter((r) => r.fell);
    const cnt = (k, A = F) => { const m = {}; for (const r of A) m[r[k]] = (m[r[k]] || 0) + 1; return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k || '-'} ${v}`).join(' · '); };
    let s = `${name.padEnd(10)} 넘어짐 ${String(F.length).padStart(3)} /${R.length} | 밀치기 난 판 ${c(R, (r) => r.shoves > 0)} · 찍기 ${mean(R.map((r) => r.pom))} · 찌르기 ${mean(R.map((r) => r.thr))} · 휘두름 ${mean(R.map((r) => r.swings))} · 가장 가까운 거리 가운데 ${med(R.map((r) => r.gapMin))} · 상대가 넘어진 판 ${c(R, (r) => r.foeDown != null)}`;
    if (F.length) s += ` | 상대 반대로 ${c(F, (r) => r.fv < -0.2)} · 상대 쪽 ${c(F, (r) => r.fv > 0.2)} · 넘어질 때 거리 ${med(F.map((r) => r.fd))} · 걸음 요청 뒤 0.4 s 안 ${c(F, (r) => r.sReq != null && r.sReq <= 0.4)}`;
    if (cell === 'mM') s += ` | 넘어진 판 가운데 상대가 먼저 넘어진 판 ${c(F, (r) => r.foeDown != null && r.foeDown < r.tFall)} · 상대가 서 있던 판의 넘어짐 ${c(F, (r) => r.foeDown == null || r.foeDown >= r.tFall)} · 상대가 넘어진 때 가운데 ${med(R.map((r) => r.foeDown))}`;
    if (F.length && F[0].why !== undefined) s += ` | 까닭 ${cnt('why')} · 상처 받은 판(넘어지기 앞 1.5 s) ${c(F, (r) => r.wn > 0)} · 균형 0.5 s 앞 가운데 ${med(F.map((r) => r.bal05))} · 발 밖 시간 가운데 ${med(F.map((r) => r.koff))} · 기욺 가운데 ${med(F.map((r) => r.ktilt))}°`;
    if (R[0].wTot !== undefined) s += ` | 상처 받은 판(모든 판) ${c(R, (r) => r.wTot > 0)}`;
    console.log(s);
  }
}
