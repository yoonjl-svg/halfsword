import fs from 'fs';
const [b, c] = process.argv.slice(2);
const pre = ['mix', 'ls5', 'lsd', 'rap', 'zw', 'uch'];
const keys = ['fights','simS','closeS','eps','press','windows','mord','shoves','falls','fallsIn','fallsAfter','deaths','atkThrust','wStab','atkSwing','hiltHead','hiltNeck','hiltOther'];
function load(d, p) {
  const fl = fs.readdirSync(d).filter(f => f.startsWith(p + '_h0_') && f.endsWith('.json'));
  const t = { files: fl.length }; const per = [];
  for (const f of fl) {
    const j = JSON.parse(fs.readFileSync(d + '/' + f, 'utf8').split('\n').filter(l => l.startsWith('{'))[0]);
    const r = {};
    for (const k of Object.keys(j)) if (typeof j[k] === 'number') { t[k] = (t[k] || 0) + j[k]; r[k] = j[k]; }
    if (j.hilt) for (const h of ['head','neck','other']) { const k = 'hilt' + h[0].toUpperCase() + h.slice(1); t[k] = (t[k] || 0) + j.hilt[h]; }
    per.push([f.replace(/.*_h0_/, ''), r]);
  }
  return { t, per: Object.fromEntries(per) };
}
const tag = (a, x) => Math.abs(a - x) > 2 * Math.sqrt(a + x) ? (x > a ? '늚' : '줆') : '—';
for (const p of pre) {
  const B = load(b, p), C = load(c, p);
  if (!B.t.files || !C.t.files) { console.log(p, '없음', B.t.files, C.t.files); continue; }
  const out = [`${p} (묶음 ${B.t.files}/${C.t.files} · 판 ${B.t.fights}/${C.t.fights})`];
  out.push(`붙은 비율 ${(100 * B.t.closeS / B.t.simS).toFixed(2)} → ${(100 * C.t.closeS / C.t.simS).toFixed(2)} %`);
  for (const k of ['eps','press','windows','mord','shoves','falls','deaths','atkThrust','wStab','hiltHead','hiltNeck','hiltOther']) if (k in B.t || k in C.t) out.push(`${k} ${B.t[k] ?? '-'} → ${C.t[k] ?? '-'} ${tag(B.t[k] || 0, C.t[k] || 0)}`);
  const fo = t => t.falls - t.fallsIn - t.fallsAfter, os = t => t.simS - t.closeS;
  out.push(`① 밖 넘어짐/100초 ${(100 * fo(B.t) / os(B.t)).toFixed(2)} → ${(100 * fo(C.t) / os(C.t)).toFixed(2)} (${fo(B.t)} → ${fo(C.t)} ${tag(fo(B.t), fo(C.t))})`);
  const ia = t => t.fallsIn + t.fallsAfter;
  out.push(`② 안+뒤 ${ia(B.t)} → ${ia(C.t)} ${tag(ia(B.t), ia(C.t))} · ÷붙은 횟수 ${(ia(B.t) / B.t.eps).toFixed(3)} → ${(ia(C.t) / C.t.eps).toFixed(3)} · ÷붙은 초 ${(ia(B.t) / B.t.closeS).toFixed(3)} → ${(ia(C.t) / C.t.closeS).toFixed(3)}`);
  // 묶음마다 방향(넘어짐 · 죽음)
  let up = 0, dn = 0, eq = 0, same = 0;
  for (const s of Object.keys(B.per)) { const x = B.per[s], y = C.per[s]; if (!y) continue; if (y.falls > x.falls) up++; else if (y.falls < x.falls) dn++; else eq++; if (JSON.stringify(x) === JSON.stringify(y)) same++; }
  out.push(`묶음 넘어짐 방향 ↑${up} ↓${dn} =${eq} · 글자까지 같은 묶음 ${same}`);
  console.log(out.join('\n  '));
}
