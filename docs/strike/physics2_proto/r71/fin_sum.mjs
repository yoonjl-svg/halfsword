// 마지막 판정 탐침 모음: node sum.mjs <폴더> <본판 이름> <후보 이름> …  → 탐침 × 무기마다 넘어진 판(본판 → 후보) · 세 무기 합 · 선(합 +2 %p · 한 무기 +5 %p) · 글자까지 같은가
import fs from 'fs';
const [dir, base, ...cands] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt') && /_\d+-\d+\.txt$/.test(f));
const D = {}; // probe → weapon → cell → { falls, n, chunks, raw: {range: line} }
for (const f of files) {
  const m = f.match(/^([a-z]+)_(.+)_(longsword|rapier|zweihander)_(\d+-\d+)\.txt$/); if (!m) continue;
  const line = fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{')).pop(); if (!line) continue;
  const j = JSON.parse(line); const [, k, c, w, r] = m;
  const x = (((D[k] ||= {})[w] ||= {})[c] ||= { falls: 0, n: 0, raw: {}, ex: {} });
  x.falls += j.falls; x.n += j.n; x.raw[r] = line;
  for (const q of ['done', 'asked', 'latTop', 'lat06', 'lat12', 'vMean', 'vLow', 'bursts', 'runs']) if (typeof j[q] === 'number') { (x.ex[q] ||= []).push(j[q]); }
}
const mean = (a) => (a && a.length ? (a.reduce((p, q) => p + q, 0) / a.length).toFixed(2) : '–');
for (const c of cands) {
  console.log(`\n## ${base} → ${c} (넘어진 판 / 판 · 선: 세 무기 합 +2 %p · 한 무기 +5 %p)`);
  for (const k of Object.keys(D)) {
    let sb = 0, nb = 0, sc = 0, nc = 0; const parts = []; let worst = 0, same = true, any = false;
    for (const w of ['longsword', 'rapier', 'zweihander']) {
      const b = D[k][w]?.[base], x = D[k][w]?.[c]; if (!b || !x) continue;
      const rs = Object.keys(x.raw).filter((r) => b.raw[r]); if (!rs.length) continue; any = true;
      let fb = 0, fc = 0, n = 0; for (const r of rs) { const jb = JSON.parse(b.raw[r]), jc = JSON.parse(x.raw[r]); fb += jb.falls; fc += jc.falls; n += jb.n; if (b.raw[r] !== x.raw[r]) same = false; }
      sb += fb; nb += n; sc += fc; nc += n; const d = (fc - fb) / n * 100; worst = Math.max(worst, d);
      parts.push(`${w} ${fb} → ${fc} /${n} (${d >= 0 ? '+' : ''}${d.toFixed(1)} %p)`);
    }
    if (!any) continue;
    const dAll = (sc - sb) / nb * 100; const ok = dAll <= 2 && worst <= 5;
    const ex = k === 'side' || k === 'standside' ? ` · 츠바이핸더 옆 거리 1.2 s ${mean(D[k].zweihander?.[base]?.ex.lat12)} → ${mean(D[k].zweihander?.[c]?.ex.lat12)} · 0.6 s ${mean(D[k].zweihander?.[base]?.ex.lat06)} → ${mean(D[k].zweihander?.[c]?.ex.lat06)} · 꼭대기 ${mean(D[k].zweihander?.[base]?.ex.latTop)} → ${mean(D[k].zweihander?.[c]?.ex.latTop)}` : '';
    console.log(`${k.padEnd(10)} 합 ${sb} → ${sc} /${nb} (${dAll >= 0 ? '+' : ''}${dAll.toFixed(1)} %p) ${ok ? '안' : '**밖**'}${same ? ' [글자까지 같음]' : ''} | ${parts.join(' · ')}${ex}`);
  }
}
