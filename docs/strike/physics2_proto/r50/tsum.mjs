// 시간 표 요약: 첫 바퀴(0) 버림 · 칸마다 가운데 값 · 최소~최대 · 짝지은 차(같은 바퀴 it4 − 칸)의 가운데
import { readFileSync } from 'node:fs';
const R = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.round > 0);
const med = (a) => { const b = [...a].sort((x, y) => x - y); const n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
const f = (x) => x.toFixed(3);
console.log('칸 | n | 전체 가운데 (최소~최대) | 엔진 | 몸 구동 | 조종 | 그 밖 | it4−칸 전체(가운데·최소~최대) | it4−칸 엔진 | 끝 상태');
for (const c of ['it4', 'it3', 'it2']) {
  const X = R.filter((x) => x.root === c);
  const d = X.map((x) => R.find((y) => y.root === 'it4' && y.round === x.round)).map((b, i) => b.total - X[i].total);
  const de = X.map((x) => R.find((y) => y.root === 'it4' && y.round === x.round)).map((b, i) => b.eng - X[i].eng);
  const k = (key) => `${f(med(X.map((x) => x[key])))}`;
  console.log(`${c} | ${X.length} | ${k('total')} (${f(Math.min(...X.map((x) => x.total)))}~${f(Math.max(...X.map((x) => x.total)))}) | ${k('eng')} (${f(Math.min(...X.map((x) => x.eng)))}~${f(Math.max(...X.map((x) => x.eng)))}) | ${k('drive')} | ${k('ai')} | ${k('other')} | ${f(med(d))} (${f(Math.min(...d))}~${f(Math.max(...d))}) | ${f(med(de))} | ${[...new Set(X.map((x) => x.end))].join(',')}`);
}
