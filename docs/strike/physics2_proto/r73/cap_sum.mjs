// cap_sum.mjs — 걷는 한도 1.2 를 지금 본판 위에서 다시 잰 값의 표 (재기만)
//  node cap_sum.mjs duel <꼬리표=폴더:칸[:old|new]> …   (첫 꼬리표가 기준) — duel_tally 출력 dt_<칸>_<씨앗>.txt
//  node cap_sum.mjs wt <꼬리표=폴더:칸> …               — wt_game 출력 wt_<칸>_<무기>_<거리>_<흔듦>.txt
import fs from 'fs';
const [mode, ...args] = process.argv.slice(2);
const W = ['longsword', 'rapier', 'zweihander'], WK = { longsword: '긴칼', rapier: '레이피어', zweihander: '츠바이핸더' };
const pct = (a, b) => (b ? `${a >= b ? '+' : ''}${((a / b - 1) * 100).toFixed(1)} %` : '–');
if (mode === 'duel') {
  const sets = args.map((a) => { const [tag, spec] = a.split('='); const [dir, cell, part] = spec.split(':'); const files = fs.readdirSync(dir).filter((f) => new RegExp(`^dt_${cell}_\\d+\\.txt$`).test(f)).filter((f) => { const s = +f.match(/_(\d+)\.txt$/)[1]; return !part || (part === 'old' ? s < 10000 : s >= 10000); }); const rows = files.flatMap((f) => fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l))); return { tag, files: files.length, rows }; });
  const tab = (rows) => { const o = Object.fromEntries(W.map((w) => [w, { n: 0, died: 0, killed: 0, downs: 0, wounds: 0, sev: 0 }])); for (const r of rows) for (const [me, m, f] of [[r.wP, 'P', 'E'], [r.wE, 'E', 'P']]) { const x = o[me]; x.n++; if (r['dead' + m]) x.died++; if (r['dead' + f]) x.killed++; x.downs += r['downs' + m]; x.wounds += r['wounds' + m]; x.sev += r['sev' + m]; } return o; };
  const T = sets.map((s) => ({ ...s, o: tab(s.rows), downs: s.rows.reduce((a, r) => a + r.downsP + r.downsE, 0), wounds: s.rows.reduce((a, r) => a + r.woundsP + r.woundsE, 0), dead: s.rows.filter((r) => r.deadP || r.deadE).length }));
  const B = T[0];
  // 두 몫의 차 z (같은 판 수)
  const z = (a, b, n) => { const p = (a + b) / (2 * n); return p > 0 && p < 1 ? ((a - b) / n / Math.sqrt(2 * p * (1 - p) / n)).toFixed(1) : '–'; };
  for (const t of T) {
    const same = t.rows.length === B.rows.length && t !== B;
    console.log(`■ ${t.tag}: 묶음 ${t.files} · 판 ${t.rows.length} · 죽음이 난 판 ${t.dead} · 넘어짐 ${t.downs}${same ? ` (${pct(t.downs, B.downs)})` : ''} · 받은 상처 ${t.wounds}${same ? ` (${pct(t.wounds, B.wounds)})` : ''}`);
    for (const w of W) { const x = t.o[w], b = B.o[w]; console.log(`   ${WK[w].padEnd(6)} 판 ${x.n} · 죽인 ${x.killed}${same ? ` (${pct(x.killed, b.killed)} · z ${z(x.killed, b.killed, x.n)})` : ''} · 죽은 ${x.died}${same ? ` (${pct(x.died, b.died)} · z ${z(x.died, b.died, x.n)})` : ''} · 죽인/죽은 ${(x.killed / x.died).toFixed(2)} · 넘어짐 ${x.downs}${same ? ` (${pct(x.downs, b.downs)})` : ''} · 받은 상처 ${x.wounds} (세기 ${x.sev.toFixed(0)})`); }
  }
}
if (mode === 'wt') {
  for (const a of args) {
    const [tag, spec] = a.split('='); const [dir, cell] = spec.split(':');
    const files = fs.readdirSync(dir).filter((f) => f.startsWith(`wt_${cell}_`));
    const tot = { 판: 0, 넘어짐: 0, 탭: 0, 상처탭: 0, 세기합: 0, 내가다침: 0, 상대넘어짐: 0 }; const ext = []; const perW = {};
    for (const f of files) {
      const w = f.split('_')[2]; const q = (perW[w] ||= { 판: 0, 탭: 0, 상처탭: 0, 세기합: 0, 내가다침: 0, ext: [] });
      for (const l0 of fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n')) {
        if (l0.startsWith('#P ')) { const p = JSON.parse(l0.slice(3)); tot.판++; q.판++; if (p.fell) tot.넘어짐++; if (p.eDown) tot.상대넘어짐++; tot.내가다침 += p.hurtMe; q.내가다침 += p.hurtMe; }
        if (l0.startsWith('#T ')) { const i = l0.indexOf(' D='); const l = i < 0 ? l0 : l0.slice(0, i); const g = (k) => { const m = l.match(new RegExp(' ' + k + '=(-?[0-9.]+)')); return m ? +m[1] : null; }; const sev = g('sev') ?? 0; tot.탭++; q.탭++; if (sev > 0.005) { tot.상처탭++; q.상처탭++; } tot.세기합 += sev; q.세기합 += sev; const e = g('tExt'); if (e != null) { ext.push(e); q.ext.push(e); } }
      }
    }
    const mean = (v) => (v.length ? (v.reduce((p, c) => p + c, 0) / v.length).toFixed(3) : '–');
    console.log(`■ ${tag}: 파일 ${files.length} · 판 ${tot.판} · 넘어짐 ${tot.넘어짐} · 탭 ${tot.탭} · 상처 낸 탭 ${tot.상처탭} · 세기 합 ${tot.세기합.toFixed(1)} · 내가 다침 ${tot.내가다침} · 상대 넘어짐 ${tot.상대넘어짐} · 탭 → 다 뻗음 평균 ${mean(ext)} s (${ext.length} 탭)`);
    for (const w of W) if (perW[w]) { const q = perW[w]; console.log(`   ${WK[w].padEnd(6)} 판 ${q.판} · 상처 낸 탭 ${q.상처탭} · 세기 합 ${q.세기합.toFixed(1)} · 내가 다침 ${q.내가다침} · 다 뻗음 ${mean(q.ext)} s`); }
  }
}
