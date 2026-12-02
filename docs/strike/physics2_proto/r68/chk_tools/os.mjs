// os.mjs — 탭 하나 판 묶음(wt · wt2 출력 파일들)을 파일마다 한 줄로 (재기만)  node os.mjs <파일…>
import { readFileSync, existsSync } from 'node:fs';
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? ((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(2) : '-'; };
for (const f of process.argv.slice(2)) {
  if (!existsSync(f)) { console.log(f, '없음'); continue; }
  const P = [], T = [];
  for (const l0 of readFileSync(f, 'utf8').split('\n')) {
    if (l0.startsWith('#P ')) P.push(JSON.parse(l0.slice(3)));
    if (l0.startsWith('#T ')) { const i = l0.indexOf(' D='); const l = i < 0 ? l0 : l0.slice(0, i); const g = (k) => { const m = l.match(new RegExp(' ' + k + '=(-?[0-9.]+)')); return m ? +m[1] : null; }; T.push({ fell: l.includes('FELL'), swap: l.includes(':swap@'), gather: l.includes('gather:'), sev: g('sev') ?? 0, hit: g('hit'), lift: g('lift'), dfoe: g('dfoe'), late: (g('lift') ?? 0) > 0.6 }); }
  }
  const r = { 판: P.length, 넘어짐: P.filter((p) => p.fell).length, 탭: T.length, 상처탭: T.filter((t) => t.sev > 0.005).length, 세기합: +T.reduce((a, t) => a + t.sev, 0).toFixed(1), 맞음까지: med(T.map((t) => t.hit)), 뜸: med(T.map((t) => t.lift)), 늦은런지: T.filter((t) => t.late).length, 런지없음: T.filter((t) => t.lift == null).length, swap: T.filter((t) => t.swap).length, 모은뒤swap: T.filter((t) => t.swap && t.gather).length, 상대넘어짐: P.filter((p) => p.eDown).length, 내가다침: P.reduce((a, p) => a + p.hurtMe, 0), 넘어진판: P.filter((p) => p.fell).map((p) => p.v).join(',') };
  console.log(f.split('/').pop().replace('.json', '') + ' ' + Object.entries(r).map(([k, v]) => `${k} ${v}`).join(' · '));
}
