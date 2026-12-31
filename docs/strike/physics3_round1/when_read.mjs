// when_read.mjs — 더 가르기를 미리 적은 문대로 가름(값을 보기 앞에 씀). node when_read.mjs half|read <when 폴더> <1-1 cause 폴더>
import { existsSync, readFileSync } from 'node:fs';
const [, , mode, O, C] = process.argv, GATE = { rapier: 102, uchigatana: 99 };
const load = (d, k, n) => { const F = [...Array(n).keys()].map((i) => `${d}/${k}_${i}`); if (!F.every((f) => existsSync(`${f}.json`))) return null; const J = F.map((f) => JSON.parse(readFileSync(`${f}.json`, 'utf8'))), expo = {}, pose = {};
  for (const j of J) for (const [q, v] of Object.entries(j.expo ?? {})) expo[q] = (expo[q] ?? 0) + v;
  for (const f of F) { const m = existsSync(`${f}.txt`) && readFileSync(`${f}.txt`, 'utf8').match(/^pose: (.*)$/m); if (m) for (const t of Object.values(JSON.parse(m[1]))) for (const [d2, q] of Object.entries(t)) { const p = (pose[d2] ??= {}); for (const [a, b] of Object.entries(q)) p[a] = (p[a] ?? 0) + b; } }
  return { falls: J.flatMap((j) => j.falls), expo, pose }; };
const selfOf = (x, w) => x.falls.filter((r) => r.self && r.weapon === w), back = (r) => r.vfOn < -0.3 && -r.vfOn >= Math.abs(r.vrOn);
const mins = (x, w, b) => Object.entries(x.expo).filter(([q]) => { const v = q.split('|'); return v[0] === w && +v[1] === b; }).reduce((s, [, v]) => s + v, 0);
if (mode === 'half') { const c = ['len', 'wid', 'back'].map((k) => { const x = load(O, `std_${k}`, 24); if (!x) { console.error(`안 잼 ${k}`); process.exit(3); } return [k, selfOf(x, 'rapier').length]; }).filter(([, v]) => v <= GATE.rapier).sort((a, b) => a[1] - b[1])[0]; console.log(`it:${c ? c[0] : 'stance'}h`); process.exit(0); }
const cm = (x, d, a, s) => { const q = x.pose[d]; return q ? ((q[a] / q[s]) * 100).toFixed(1) : '–'; };
const table = (title, w, forms) => { console.log(`\n## ${title} (문 ≤ ${GATE[w]})\n| 꼴 | 넘어짐 | 제풀에 | 뒤로 가던 중 | 뒤로 1 분마다 | 그 밖 1 분마다 | 다른 무기 제풀에 | 골반 cm 섬 · 앞 · 뒤 | 발 앞뒤 cm 섬 · 앞 · 뒤 | 발 좌우 cm 섬 · 앞 · 뒤 | 골반 오르내림 cm/s 섬 · 앞 · 뒤 | 가름 |\n|${'---|'.repeat(12)}`);
  for (const [t, x, g] of forms) { if (!x) { console.log(`| ${t} | 안 잼 |`); continue; } const s = selfOf(x, w), b = s.filter(back).length, D = ['섬', '앞으로', '뒤로'], P = (a, z) => D.map((d) => cm(x, d, a, z)).join(' · ');
    console.log(`| ${t} | ${x.falls.filter((r) => r.weapon === w).length} | ${s.length} | ${b} | ${(b / mins(x, w, 1)).toFixed(2)} | ${((s.length - b) / mins(x, w, 0)).toFixed(2)} | ${x.falls.filter((r) => r.self).length - s.length} | ${P('y', 's')} | ${P('len', 's2')} | ${P('wid', 's2')} | ${P('bob', 's')} | ${!g ? '적기만' : s.length <= GATE[w] ? '**까닭**' : '자 안'} |`); } };
const u = (k) => load(O, `uch_${k}`, 4), r = (k) => load(O, `std_${k}`, 24), h = ['len', 'wid', 'back', 'stance'].find((k) => existsSync(`${O}/std_${k}h_0.json`));
table('우치가타나끼리 192 판', 'uchigatana', [['그대로', u('none'), 0], ['낮은 자세 전부 독일 것(되짚기)', u('low'), 0], ['선 높이만', u('lowS'), 1], ['걷는 높이만', u('lowW'), 1], ['걷는 높이: 뒤로 갈 때만', u('lowB'), 1], ['절반: 걷는 높이 · 뒤로 갈 때만', u('lowBh'), 0], ['앞발 먼저: 뒤로 갈 때만 뺌', u('followB'), 1], ['앞발 먼저: 앞으로 갈 때만 뺌', u('followF'), 1], ['절반: 선 높이', u('lowSh'), 0], ['절반: 걷는 높이', u('lowWh'), 0], ['절반: 둘 다', u('lowh'), 0]]);
table('레이피어 표준 1152 판', 'rapier', [['그대로(1-1)', load(C, 'std_none', 24), 0], ['그대로의 자세(앞 192 판)', load(O, 'std_none', 4), 0], ['길이만', r('len'), 1], ['너비만', r('wid'), 1], ['뒤로 갈 때만 길이와 너비', r('back'), 1], [`절반: ${h}`, h ? r(`${h}h`) : null, 0]]);
