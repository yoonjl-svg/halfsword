import fs from 'fs';
const [dir, cell] = process.argv.slice(2);
const ATK = new Set(['windup', 'cut', 'strike', 'approach', 'thrust']);
const T = {}; let fights = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith(`fall_${cell}_`) && f.endsWith('.json'))) {
  const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')); fights += j.fights;
  for (const r of j.falls) {
    const t = (T[r.weapon] ||= { all: 0, rows: [] }); t.all++; t.rows.push(r);
  }
}
const bin = (d) => (d <= 1.0 ? '≤1.0' : d <= 1.5 ? '1.0~1.5' : d <= 2.0 ? '1.5~2.0' : '>2.0');
console.log(`칸 ${cell} · 싸움 ${fights} 판`);
for (const [w, t] of Object.entries(T)) {
  const R = t.rows, atk = (r) => (r.strokeSeen || []).some((s) => ATK.has(s));
  const c = (f) => R.filter(f).length;
  const by = (A, k) => { const m = {}; for (const r of A) { const v = k(r); m[v] = (m[v] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '); };
  const ruleFall = (r) => r.why === 'footing' || r.why === 'tilt';
  const noW = R.filter((r) => r.self);
  console.log(`${w.padEnd(10)} 넘어짐 ${t.all} | 까닭 ${by(R, (r) => r.why)} | 제풀에(앞 1.5 s 상처 없음) ${noW.length}: 거리 ${by(noW, (r) => bin(r.distMin))} · 상대 칼이 몸에 닿음 ${noW.filter((r) => r.blade).length} · 상대 몸·칼 닿음 ${noW.filter((r) => r.touchSteps > 0).length} · 칼 맞댐 ${noW.filter((r) => r.bind1s).length} · 공격 단계 ${noW.filter(atk).length}`);
  const A = noW.filter((r) => ruleFall(r) && atk(r) && r.distMin <= 2.0 && (r.touchSteps > 0 || r.bind1s));
  const A2 = R.filter((r) => ruleFall(r) && atk(r) && r.distMin <= 2.0 && (r.touchSteps > 0 || r.bind1s));
  console.log(`           상처 없이 · 발 밖/기욺 · 공격 단계 · 2 m 안 · 상대 몸이나 칼에 닿음(또는 칼 맞댐): ${A.length} (판마다 ${(A.length / fights).toFixed(3)}) | 상처가 있어도: ${A2.length} | 발 밖/기욺 넘어짐 모두 ${c(ruleFall)} · 그 가운데 2 m 안 ${c((r) => ruleFall(r) && r.distMin <= 2.0)} · 공격 단계 ${c((r) => ruleFall(r) && atk(r))}`);
}
