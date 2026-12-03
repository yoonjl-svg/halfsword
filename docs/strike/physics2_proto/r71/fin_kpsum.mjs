// kpsum.mjs — 옆 박차기 판정 탐침(r71/kp.mjs --rows) 출력을 칸끼리 흔듦마다 짝지어 견줌
//  node kpsum.mjs <출력 폴더> <본판 이름> <칸 이름…>   (파일 이름 <탐침>_<칸>_<블록>.txt)
//  줄: 탐침 · 판 수 · 넘어진 판 · 누른 뒤 1.2 s 에 간 거리(모든 판 평균 / 둘 다 선 판끼리 평균과 그 차의 표준오차) · 박찬 걸음 · 내가 다친 수 · 맞은 판 · 다친 크기 · 죽음
import { readdirSync, readFileSync } from 'node:fs';
const [dir, base, ...cands] = process.argv.slice(2);
const load = (probe, cell) => { const m = new Map(); for (const f of readdirSync(dir)) { const q = f.match(/^(\w+?)_(\w+)_(\d+-\d+)\.txt$/); if (!q || q[1] !== probe || q[2] !== cell) continue; const L = readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{"v"')); if (!readFileSync(`${dir}/${f}`, 'utf8').includes('{"probe"')) continue; for (const l of L) { const r = JSON.parse(l); m.set(r.v, r); } } return m; };
const probes = [...new Set(readdirSync(dir).map((f) => f.match(/^(\w+?)_/)?.[1]).filter(Boolean))].sort();
const sum = (a, f) => a.reduce((s, r) => s + (f(r) || 0), 0), avg = (a, f) => (a.length ? sum(a, f) / a.length : NaN), f3 = (x) => (Number.isFinite(x) ? x.toFixed(3) : '-');
const z2 = (a, b, n) => { const p = (a + b) / (2 * n); const se = Math.sqrt(2 * p * (1 - p) / n); return se > 0 ? ((b - a) / n / se).toFixed(1) : '0'; };
for (const p of probes) {
  const B = load(p, base); if (!B.size) continue;
  for (const c of cands) {
    const C = load(p, c); const vs = [...B.keys()].filter((v) => C.has(v)); if (!vs.length) continue;
    const b = vs.map((v) => B.get(v)), k = vs.map((v) => C.get(v)), n = vs.length;
    const both = vs.filter((v) => !B.get(v).fell && !C.get(v).fell && B.get(v).lat12 != null && C.get(v).lat12 != null);
    const d = both.map((v) => C.get(v).lat12 - B.get(v).lat12), md = avg(d, (x) => x), sd = Math.sqrt(avg(d, (x) => (x - md) ** 2) / Math.max(1, d.length - 1));
    const mb = avg(both.map((v) => B.get(v)), (r) => r.lat12), mc = avg(both.map((v) => C.get(v)), (r) => r.lat12);
    const fb = sum(b, (r) => +r.fell), fc = sum(k, (r) => +r.fell), hb = sum(b, (r) => +(r.hits > 0)), hc = sum(k, (r) => +(r.hits > 0));
    console.log(`${p} ${base}→${c} (${n} 판): 넘어진 판 ${fb} → ${fc} (z ${z2(fb, fc, n)}) · lat12 모든 판 ${f3(avg(b, (r) => r.lat12))} → ${f3(avg(k, (r) => r.lat12))} · 둘 다 선 ${both.length} 판 ${f3(mb)} → ${f3(mc)} (${mb ? ((mc / mb - 1) * 100).toFixed(0) : '-'} % · 차 ${f3(md)} ± ${f3(sd)}) · latTop ${f3(avg(b, (r) => r.latTop))} → ${f3(avg(k, (r) => r.latTop))} · 박찬 걸음 ${f3(avg(b, (r) => r.bursts))} → ${f3(avg(k, (r) => r.bursts))} (옛 ${sum(k, (r) => r.old)} · 캡처 ${sum(k, (r) => r.cap)} · 걷다 건 ${sum(k, (r) => r.dash)}) · 다친 수 ${sum(b, (r) => r.hits)} → ${sum(k, (r) => r.hits)} · 맞은 판 ${hb} → ${hc} (z ${z2(hb, hc, n)}) · 크기 ${sum(b, (r) => r.sev).toFixed(1)} → ${sum(k, (r) => r.sev).toFixed(1)} · 죽음 ${sum(b, (r) => +r.dead)} → ${sum(k, (r) => +r.dead)}`);
  }
}
