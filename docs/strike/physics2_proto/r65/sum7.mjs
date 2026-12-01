// 선임의 가름 — 한도 1.4 에서 느는 넘어짐은 어떤 넘어짐인가: 792 판의 넘어짐 줄을 갈래마다 세어 바탕과 견줌 (읽기만)
import fs from 'fs';
const R = process.argv[2];
const sets = [['out2', 9760], ['out3', 9930], ['out5', 9100], ['out5', 9200], ['out5', 9300], ...[9000, 9050, 9150, 9250, 9350, 9400, 9450, 9550, 3000, 3100, 3200, 3300].map(o => ['out6', o])];
const F = { base: [], c14: [] }; let fights = 0; const mins = { base: 0, c14: 0 };
for (const [d, o] of sets) for (const c of ['base', 'c14']) { const j = JSON.parse(fs.readFileSync(`${R}/${d}/fall_${c}_${o}.json`, 'utf8')); F[c].push(...j.falls); if (c === 'base') fights += j.fights; mins[c] += j.bodyMin.stand; }
console.log(`판 ${fights} · 넘어짐 ${F.base.length} → ${F.c14.length} · 몸이 선 시간 ${mins.base.toFixed(0)} → ${mins.c14.toFixed(0)} 분 · 선 1 분마다 ${(F.base.length / mins.base).toFixed(2)} → ${(F.c14.length / mins.c14).toFixed(2)}`);
const tab = (name, key, order) => { const m = {}; for (const c of ['base', 'c14']) for (const f of F[c]) { const k = String(key(f)); (m[k] ??= { base: 0, c14: 0 })[c]++; }
  const ks = Object.keys(m).sort((a, b) => (m[b].base + m[b].c14) - (m[a].base + m[a].c14)).slice(0, 12);
  console.log(`\n[${name}]`); for (const k of ks) console.log(`  ${k.padEnd(22)} ${String(m[k].base).padStart(4)} → ${String(m[k].c14).padStart(4)}  (${m[k].c14 - m[k].base >= 0 ? '+' : ''}${m[k].c14 - m[k].base})`); };
const b = (v, edges) => { if (v == null) return '없음'; for (const e of edges) if (v < e) return '<' + e; return '≥' + edges[edges.length - 1]; };
tab('까닭', f => f.why);
tab('스스로 / 맞거나 밀려', f => f.self ? '스스로' : '맞거나 밀려');
tab('무기', f => f.weapon);
tab('걷는 중', f => f.walking);
tab('움직임 mv', f => typeof f.mv === 'object' ? JSON.stringify(f.mv) : f.mv);
tab('시작 때 빠르기 vOn (m/s)', f => b(f.vOn, [0.3, 0.6, 0.9, 1.2, 1.5]));
tab('시작 때 앞뒤 빠르기 vfOn', f => b(f.vfOn, [-0.9, -0.3, 0.3, 0.9, 1.2]));
tab('시작 때 옆 빠르기 |vrOn|', f => b(f.vrOn == null ? null : Math.abs(f.vrOn), [0.3, 0.6, 0.9]));
tab('치는 중(시작 때 stroke)', f => f.strokeOnset);
tab('기술 tech', f => f.tech);
tab('1 s 안에 맞음 hit1s', f => !!f.hit1s);
tab('1 s 안에 묶임 bind1s', f => !!f.bind1s);
tab('일어선 뒤 얼마 만에 sinceStand (s)', f => b(f.sinceStand, [1, 3, 6, 12]));
tab('무거운 넘어짐 heavy', f => f.heavy);
tab('탈진 exh', f => f.exh);
tab('휘두르는 다리 swingLeg', f => f.swingLeg);
tab('상대와 거리 distFall (m)', f => b(f.distFall, [0.6, 0.9, 1.2, 1.8, 2.4]));
console.log('\n보기:', JSON.stringify(F.c14.find(f => f.self)).slice(0, 900));
