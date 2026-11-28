// honesty 싸움 json 요약 (읽기만): 무기 · 칸마다 관절 요구 넘은 몫 · 전달 넘은 몫 평균, 손목 몫 넘음 평균 · 최고, 판 · 몸마다 줄. node hon_sum.mjs <폴더>
import { readFileSync, readdirSync } from 'node:fs';
const D = process.argv[2]; const acc = {};
for (const f of readdirSync(D).filter((x) => /^hon_.*\.json$/.test(x)).sort()) {
  const [, cell, w, sd] = f.match(/^hon_(base|new)_(\w+)_(\d+)\.json$/);
  for (const X of JSON.parse(readFileSync(`${D}/${f}`, 'utf8'))) { if (!X.joints) continue;
    const req = Object.values(X.joints).map((v) => v.overShare), meas = Object.values(X.joints).map((v) => v.measOverShare); const wr = X.swordSplit?.wrist?.overShare;
    const m = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    (acc[`${w} ${cell}`] ||= []).push({ sd, who: X.title, req: m(req), meas: m(meas), wr });
  }
}
for (const [k, L] of Object.entries(acc)) { const m = (f) => (100 * L.reduce((a, x) => a + f(x), 0)) / L.length; const wr = L.filter((x) => x.wr != null);
  console.log(`${k}: 표본 ${L.length} · 요구 넘은 몫 ${m((x) => x.req).toFixed(2)} % · 전달 ${m((x) => x.meas).toFixed(2)} % · 손목 ${wr.length ? ((100 * wr.reduce((a, x) => a + x.wr, 0)) / wr.length).toFixed(2) : '-'} % (최고 ${wr.length ? (100 * Math.max(...wr.map((x) => x.wr))).toFixed(2) : '-'}) | ` + L.map((x) => `${x.sd}${x.who.includes(' P ') ? 'P' : 'E'} ${(100 * x.req).toFixed(2)}/${(100 * x.meas).toFixed(2)}${x.wr != null ? '/' + (100 * x.wr).toFixed(2) : ''}`).join(' · ')); }
