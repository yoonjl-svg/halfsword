// onesum.mjs — 탭 하나 판(wt --taps=1) 묶음을 칸마다 한 줄로 (재기만)  node onesum.mjs <out 폴더> <이름…> [--cells=base,chk]
import { readFileSync, existsSync } from 'node:fs';
const argv = process.argv.slice(2); const dir = argv[0];
const cells = (argv.find((a) => a.startsWith('--cells='))?.slice(8) ?? 'base,chk').split(',');
const names = argv.slice(1).filter((a) => !a.startsWith('--'));
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? ((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(2) : '-'; };
const tot = {};
for (const name of names) for (const cell of cells) {
  const f = `${dir}/w_${name}.${cell}.json`; if (!existsSync(f)) { console.log(name, cell, '없음'); continue; }
  const P = [], T = [];
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    if (l.startsWith('#P ')) P.push(JSON.parse(l.slice(3)));
    if (l.startsWith('#T ')) { const g = (k) => { const m = l.match(new RegExp(' ' + k + '=(-?[0-9.]+)')); return m ? +m[1] : null; }; T.push({ fell: l.includes('FELL'), swap: l.includes(':swap@'), gather: l.includes('gather:'), sev: g('sev') ?? 0, hit: g('hit'), lift: g('lift'), tExt: g('tExt'), dfoe: g('dfoe'), late: (g('lift') ?? 0) > 0.6 }); }
  }
  const r = { 판: P.length, 넘어짐: P.filter((p) => p.fell).length, 상처탭: T.filter((t) => t.sev > 0.005).length, 세기합: +T.reduce((a, t) => a + t.sev, 0).toFixed(1), 맞음까지: med(T.map((t) => t.hit)), 뜸: med(T.map((t) => t.lift)), 늦은런지: T.filter((t) => t.late).length, 런지없음: T.filter((t) => t.lift == null).length, swap: T.filter((t) => t.swap).length, 모은뒤swap: T.filter((t) => t.swap && t.gather).length, 상대넘어짐: P.filter((p) => p.eDown).length, 내가다침: P.reduce((a, p) => a + p.hurtMe, 0), 탭거리: med(T.map((t) => t.dfoe)) };
  console.log(`${name}.${cell} ` + Object.entries(r).map(([k, v]) => `${k} ${v}`).join(' · '));
  const t = (tot[cell] ??= { 판: 0, 넘어짐: 0, 상처탭: 0, 세기합: 0, 늦은런지: 0, 런지없음: 0, 상대넘어짐: 0, 내가다침: 0 }); for (const k of Object.keys(t)) t[k] += +r[k];
}
for (const [c, t] of Object.entries(tot)) console.log(`합 ${c} ` + Object.entries(t).map(([k, v]) => `${k} ${typeof v === 'number' ? +v.toFixed(1) : v}`).join(' · '));
