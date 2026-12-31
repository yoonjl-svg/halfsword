// cause_read.mjs — 걸음 1-1 의 원본(cause_jobs.sh)을 읽어 설계 4 절의 문대로 가름. node cause_read.mjs <원본 폴더>
import { existsSync, readFileSync } from 'node:fs';
import { upLimit, downLimit } from '../../../tools/scorecard/card.mjs';
const O = process.argv[2], seq = (n) => [...Array(n).keys()];
const load = (k, n) => { const F = seq(n).map((i) => `${O}/${k}_${i}.json`); if (!F.every(existsSync)) return null; const J = F.map((f) => JSON.parse(readFileSync(f, 'utf8'))); const expo = {}; for (const j of J) for (const [a, b] of Object.entries(j.expo)) expo[a] = (expo[a] ?? 0) + b; const falls = J.flatMap((j) => j.falls); return { falls, self: falls.filter((r) => r.self), min: J.reduce((q, j) => q + j.bodyMin.stand, 0), expo }; };
const row = (n, x) => `| ${n} | ${x.falls.length} | ${x.self.length} | ${x.falls.length - x.self.length} | ${x.min.toFixed(0)} | ${(x.self.length / x.min).toFixed(3)} |`;
const better = (a) => 2 * a - upLimit(a) - 1; // 자 밖으로 나아진 가장 큰 값
const OFF = { back0: '뒤로 가는 조종 0', clash0: '칼끼리 안 부딪힘', arm05: '올릴 때 되미는 몫 절반' };
for (const [k, n, name] of [['std', 24, '표준 1152 판'], ['uch', 4, '우치가타나끼리 192 판']]) {
  const B = load(`${k}_none`, n); if (!B) { console.log(`${name}: 안 잼`); continue; }
  console.log(`\n## ${name}\n| 꼴 | 넘어짐 | 제풀에 | 남 탓 | 선 시간(분) | 제풀에 ÷ 분 | 가름 |\n|---|---|---|---|---|---|---|\n${row('그대로', B)} 자 밖 = ${better(B.self.length)} 이하 |`);
  for (const [c, t] of Object.entries(OFF)) { const x = load(`${k}_${c}`, n); if (!x) { console.log(`| ${t} | 안 잼 |`); continue; } const s = x.self.length, a = B.self.length; console.log(`${row(t, x)} ${s <= better(a) ? '**뿌리**' : s > upLimit(a) ? '자 밖으로 늚' : '자 안'} |`); }
  console.log('\n잦기(제풀에 ÷ 그 상태로 선 시간 · 평소 = 모두):\n| 상태 | 제풀에 | 시간(분) | 분마다 | 평소의 몇 배 |\n|---|---|---|---|---|');
  const st = (r) => [r.weapon, r.vfOn < -0.3 && -r.vfOn >= Math.abs(r.vrOn) ? 1 : 0, r.strokeOnset === 'windup' ? 1 : 0, r.bindBefore ? 1 : 0], all = B.self.length / B.min;
  const say = (t, f) => { const m = Object.entries(B.expo).filter(([q]) => f(q.split('|').map((v, i) => (i ? +v : v)))).reduce((q, [, v]) => q + v, 0), c = B.self.filter((r) => f(st(r))).length, x = c / m / all; console.log(`| ${t} | ${c} | ${m.toFixed(1)} | ${(c / m).toFixed(3)} | ${x.toFixed(2)}${x > 1.5 ? ' · 의심' : ''} |`); };
  say('뒤로', (s) => s[1]); say('올림', (s) => s[2]); say('맞댐', (s) => s[3]); say('셋 다 아님', (s) => !s[1] && !s[2] && !s[3]);
  say('뒤로만', (s) => s[1] && !s[2] && !s[3]); say('올림만', (s) => !s[1] && s[2] && !s[3]); say('맞댐만', (s) => !s[1] && !s[2] && s[3]); say('둘 이상', (s) => s[1] + s[2] + s[3] > 1);
  if (k === 'std') for (const w of ['longsword', 'rapier', 'zweihander']) say(w, (s) => s[0] === w);
  const by = (f) => { const m = {}; for (const r of B.self) { const q = f(r); m[q] = (m[q] ?? 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).map((q) => q.join(' ')).join(' · '); };
  console.log(`\n넘어진 까닭: ${by((r) => r.why)} | 시작 때 칼: ${by((r) => r.strokeOnset)} | 시작 때 뜬 발: ${by((r) => r.swingAt ?? '두 발')}`);
}
console.log('\n## 칼 × 걸음 (192 판씩)\n| 칸 | 넘어짐 | 제풀에 | 남 탓 | 선 시간(분) | 제풀에 ÷ 분 |\n|---|---|---|---|---|---|');
const C = { '우치가타나 · 일본 걸음(그대로)': 'uch_none', '우치가타나 · 독일 걸음': 'uch_gde', '긴칼 · 독일 걸음(그대로)': 'ls_none', '긴칼 · 일본 걸음': 'ls_gjp' }, V = Object.fromEntries(Object.entries(C).map(([t, k]) => [k, [t, load(k, 4)]]));
for (const [t, x] of Object.values(V)) console.log(x ? row(t, x) : `| ${t} | 안 잼 |`);
const gone = (a, b) => (b < downLimit(a) || b > upLimit(a) ? '자 밖' : '자 안'), q = (k) => V[k][1]?.self.length;
if (Object.values(V).every((v) => v[1])) console.log(`\n걸음을 바꾸면: 우치가타나 ${q('uch_none')} → ${q('uch_gde')}(${gone(q('uch_none'), q('uch_gde'))}) · 긴칼 ${q('ls_none')} → ${q('ls_gjp')}(${gone(q('ls_none'), q('ls_gjp'))}) | 칼을 바꾸면: 일본 걸음 ${q('uch_none')} → ${q('ls_gjp')}(${gone(q('uch_none'), q('ls_gjp'))}) · 독일 걸음 ${q('uch_gde')} → ${q('ls_none')}(${gone(q('uch_gde'), q('ls_none'))})`);
if (existsSync(`${O}/steady.txt`)) console.log(`\n## 버티기 (가슴 밀침 · 여덟 쪽)\n${readFileSync(`${O}/steady.txt`, 'utf8').trim()}`);
