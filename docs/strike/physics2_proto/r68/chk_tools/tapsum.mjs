// tapsum.mjs — wt 의 탭 줄(#T)을 칸마다 모아 견줌 (재기만)  node tapsum.mjs <out 폴더> <이름> [--k=0] [--bins=1.6,2.0,2.4,2.8]
import { readFileSync } from 'node:fs';
const [dir, name, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return [m[1], m[2] ?? true]; }));
const bins = String(args.bins ?? '1.6,2.0,2.4,2.8').split(',').map(Number);
const med = (a) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? +((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(2) : null; };
const read = (cell) => {
  const T = [], P = [];
  for (const l of readFileSync(`${dir}/w_${name}.${cell}.json`, 'utf8').split('\n')) {
    if (l.startsWith('#P ')) P.push(JSON.parse(l.slice(3)));
    if (!l.startsWith('#T ')) continue;
    const w = l.split(' '); const r = { v: +w[1], k: +w[2], fell: l.includes('FELL'), swap: l.includes(':swap@'), gather: l.includes('gather:'), frontF: l.includes(' Ffront ') };
    for (const x of w) { const m = x.match(/^([a-zA-Z0-9]+)=(-?[0-9.]+|-)(?:@(-?[0-9.]+|-))?$/); if (m) { r[m[1]] = m[2] === '-' ? null : +m[2]; if (m[3] !== undefined) r[m[1] + 'T'] = m[3] === '-' ? null : +m[3]; } }
    T.push(r);
  }
  return { T, P };
};
const sum = (T) => ({ n: T.length, hit: T.filter((r) => r.hit != null).length, sev: +T.reduce((a, r) => a + (r.sev || 0), 0).toFixed(2), sevPos: T.filter((r) => r.sev > 0.005).length, sevMed: med(T.filter((r) => r.sev > 0.005).map((r) => r.sev)), tHit: med(T.map((r) => r.hit)), lift: med(T.map((r) => r.lift)), tExt: med(T.map((r) => r.tExt)), swap: T.filter((r) => r.swap).length, gather: T.filter((r) => r.gather).length, fell: T.filter((r) => r.fell).length, dMin: med(T.map((r) => r.dMin)), tDMin: med(T.map((r) => r.dMinT)) });
for (const cell of ['base', 'chk']) {
  let D; try { D = read(cell); } catch { console.log(name, cell, '없음'); continue; }
  let T = D.T; if (args.k != null) T = T.filter((r) => r.k === +args.k);
  console.log(`[${name}.${cell}] 판 ${D.P.length} · 넘어진 판 ${D.P.filter((p) => p.fell).length} · 상대 넘어짐 ${D.P.filter((p) => p.eDown).length} · 상대 밀림 가운데 ${med(D.P.map((p) => p.eMoved))} · 내가 다침 ${D.P.reduce((a, p) => a + p.hurtMe, 0)} · 끝에 F 앞 ${D.P.filter((p) => p.endFrontF).length}`);
  console.log('   모두 ' + JSON.stringify(sum(T)));
  if (T.some((r) => r.dfoe != null)) {
    let lo = -Infinity;
    for (const hi of [...bins, Infinity]) { const B = T.filter((r) => r.dfoe > lo && r.dfoe <= hi); if (B.length) console.log(`   거리 ${lo === -Infinity ? '' : lo}~${hi === Infinity ? '' : hi}: ` + JSON.stringify(sum(B))); lo = hi; }
  }
  if (args.byFront) for (const ff of [true, false]) console.log(`   ${ff ? 'F 앞' : 'B 앞'}: ` + JSON.stringify(sum(T.filter((r) => r.frontF === ff))));
}
