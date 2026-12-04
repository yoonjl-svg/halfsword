// 표: node sumx.mjs <출력 폴더> <칸 이름> [<칸 이름> …] — <폴더>/<동작>_<칸 이름>_<무기>.txt (walk_act_y.mjs --rows 출력)을 읽어 동작 × 무기마다 칸별 넘어진 판과 곁의 값을 한 줄씩
import fs from 'fs';
const [dir, ...cells] = process.argv.slice(2);
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const c = (a, f) => a.filter(f).length, mean = (a) => (a.length ? +(a.reduce((p, q) => p + q, 0) / a.length).toFixed(2) : null);
const keys = new Set();
for (const f of fs.readdirSync(dir)) { const m = f.match(/^([a-z]+)_(.+)_(longsword|rapier|zweihander)\.txt$/); if (m && cells.includes(m[2])) keys.add(`${m[1]} ${m[3]}`); }
for (const k of [...keys].sort()) {
  const [a, w] = k.split(' '); console.log(`\n== ${a} ${w}`);
  for (const cell of cells) {
    const f = `${dir}/${a}_${cell}_${w}.txt`; if (!fs.existsSync(f)) continue;
    const R = fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"v"')).map((l) => JSON.parse(l)); if (!R.length) continue;
    const F = R.filter((r) => r.fell);
    const cnt = (key) => { const m = {}; for (const r of F) m[r[key]] = (m[r[key]] || 0) + 1; return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([q, v]) => `${q || '-'} ${v}`).join(' · '); };
    let s = `${cell.padEnd(10)} 넘어짐 ${String(F.length).padStart(3)} /${R.length} | 밀치기 난 판 ${c(R, (r) => r.shoves > 0)} · 밀치기 ${mean(R.map((r) => r.shoves))} · 찍기 ${mean(R.map((r) => r.pom))} · 찌르기 ${mean(R.map((r) => r.thr))} · 휘두름 ${mean(R.map((r) => r.swings))} · 낸 동작 ${mean(R.map((r) => r.done))}/${mean(R.map((r) => r.asked))} · 가장 가까운 거리 가운데 ${med(R.map((r) => r.gapMin))} · 상처 받은 판 ${c(R, (r) => r.wTot > 0)}`;
    if (F.length) s += ` | 까닭 ${cnt('why')} · 상대 반대로 ${c(F, (r) => r.fv < -0.2)} · 상대 쪽 ${c(F, (r) => r.fv > 0.2)} · 넘어질 때 거리 ${med(F.map((r) => r.fd))} · 걸음 요청 뒤 0.4 s 안 ${c(F, (r) => r.sReq != null && r.sReq <= 0.4)} · 넘어진 흔듦 ${F.slice(0, 12).map((r) => r.v).join(',')}`;
    console.log(s);
  }
}
