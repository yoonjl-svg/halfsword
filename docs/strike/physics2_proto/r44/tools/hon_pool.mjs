// r44 T7 묶음: honesty 싸움 json 을 무기 · 몸(P/E)마다 맞대고, 관절 '요구 넘은 몫' · '전달 넘은 몫'의 평균과 칼 관절 손목 몫 넘음을 바탕 대 새로 (읽기만). node hon_pool.mjs <hon 폴더>
import { readFileSync, readdirSync } from 'node:fs';
const D = process.argv[2]; const acc = {};
for (const f of readdirSync(D).filter((x) => /^hon_.*\.json$/.test(x))) {
  const [, cell, w, sd] = f.match(/^hon_(base|new)_(\w+)_(\d+)\.json$/);
  for (const S of JSON.parse(readFileSync(`${D}/${f}`, 'utf8'))) { if (!S.joints) continue; const who = S.title.includes(' P ') ? 'P' : 'E';
    const k = `${w}`; acc[k] ||= { base: { req: [], meas: [], wrist: [], force: [] }, new: { req: [], meas: [], wrist: [], force: [] } }; const A = acc[k][cell];
    for (const v of Object.values(S.joints)) { A.req.push(v.overShare); A.meas.push(v.measOverShare); }
    if (S.swordSplit?.wrist?.overShare != null) A.wrist.push(S.swordSplit.wrist.overShare); A.force.push(S.forceShare); }
}
const m = (a) => (a.length ? (100 * a.reduce((x, y) => x + y, 0)) / a.length : NaN);
for (const [k, v] of Object.entries(acc)) console.log(`${k}: 관절 요구 넘은 몫 평균 ${m(v.base.req).toFixed(2)} → ${m(v.new.req).toFixed(2)} % · 전달 넘은 몫 평균 ${m(v.base.meas).toFixed(2)} → ${m(v.new.meas).toFixed(2)} % · 손목 몫(두 손 칼) 넘음 평균 ${m(v.base.wrist).toFixed(2)} → ${m(v.new.wrist).toFixed(2)} % (최고 ${(100 * Math.max(...v.base.wrist, 0)).toFixed(2)} → ${(100 * Math.max(...v.new.wrist, 0)).toFixed(2)}) · 몸 밖 힘 몫 평균 ${m(v.base.force).toFixed(2)} → ${m(v.new.force).toFixed(2)} %`);
