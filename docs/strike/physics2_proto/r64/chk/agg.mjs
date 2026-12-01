// agg.mjs <장면> — o/ 의 칸별 요약 (가운데값 · 범위 · 넘어짐 수)
import fs from 'node:fs';
const sc = process.argv[2], dir = new URL('./o/', import.meta.url).pathname;
const rows = fs.readdirSync(dir).filter((f) => f.includes(`_${sc}_`)).map((f) => JSON.parse(fs.readFileSync(dir + f, 'utf8') || '{}')).filter((o) => o.root && o.scene === sc);
const by = {}; for (const o of rows) (by[o.root + ' ' + o.weapon] ||= []).push(o);
const med = (a) => { a = a.filter((x) => x != null).sort((x, y) => x - y); return a.length ? `${a[a.length >> 1]} [${a[0]}~${a[a.length - 1]}] n${a.length}` : '-'; };
for (const [k, a] of Object.entries(by)) {
  const g = (f) => med(a.map(f));
  console.log(k, '| n', a.length, '| fell', a.filter((o) => o.fellAt != null).length, a.filter((o) => o.fellAt != null).map((o) => o.fellAt + o.fellState).join(','), '| fired', g((o) => o.fired), '| t10', g((o) => o.t10), '| d1', g((o) => o.d1), '| dx05', g((o) => o.dx05), '| vPk', g((o) => o.vPk), '| top', g((o) => o.top), '| vEnd', g((o) => o.vEnd),
    '| slip95', g((o) => o.slip?.p95), '| slipM', g((o) => o.slip?.mean), '| stance', g((o) => o.stanceShare), '| imp/Mv05', g((o) => o.mom05 && o.mom05.Mv ? +(o.mom05.pushImp / o.mom05.Mv).toFixed(2) : null), '| imp/Mv10', g((o) => o.mom10 && o.mom10.Mv ? +(o.mom10.pushImp / o.mom10.Mv).toFixed(2) : null),
    '| fs', g((o) => o.judge?.forceShare), '| ws', g((o) => o.judge?.workShare), '| pushW/(in)', g((o) => o.judge ? +(o.judge.pushWpos / Math.max(1, o.judge.insideWpos)).toFixed(3) : null),
    '| peak<=cap', a.every((o) => o.push.every((p) => p.peak <= p.cap + 1e-6)), '| app=judge=led', a.every((o) => !o.judge || (Math.abs(o.judge.Ns - o.push[0].Ns) < 0.02 && Math.abs(o.push[0].led - o.push[0].Ns) < 0.02)),
    '| leak', JSON.stringify(a.reduce((m, o) => { for (const p of o.push) for (const [c, b] of Object.entries(p.by)) if (b.Ns > 0 && c !== 'kick' && c !== 'run') m[c] = +((m[c] || 0) + b.Ns).toFixed(2); return m; }, {})),
    '| extra', JSON.stringify(a.map((o) => [o.afterNs, o.swingSteps, o.vStop, o.bargeSteps, o.foe, o.vRest, o.endState, o.startFeet].filter((x) => x != null).join('/')).slice(0, 4)));
}
