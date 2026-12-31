// split_read.mjs — 걸음 1-2 앞의 가르기를 미리 적은 문대로 가름(값을 보기 앞에 씀). node split_read.mjs <split 폴더> <1-1 cause 폴더>
import { existsSync, readFileSync } from 'node:fs';
import { upLimit } from '../../../tools/scorecard/card.mjs';
const [, , O, C] = process.argv, better = (a) => 2 * a - upLimit(a) - 1, back = (r) => r.vfOn < -0.3 && -r.vfOn >= Math.abs(r.vrOn);
const load = (d, k, n) => { const F = [...Array(n).keys()].map((i) => `${d}/${k}_${i}.json`); if (!F.every(existsSync)) return null; const J = F.map((f) => JSON.parse(readFileSync(f, 'utf8'))); const falls = J.flatMap((j) => j.falls), expo = {}; for (const j of J) for (const [q, v] of Object.entries(j.expo)) expo[q] = (expo[q] ?? 0) + v; return { all: falls, self: falls.filter((r) => r.self), expo }; };
const mins = (x, w, b) => Object.entries(x.expo).filter(([q]) => { const v = q.split('|'); return v[0] === w && (b == null || +v[1] === b); }).reduce((s, [, v]) => s + v, 0);
const table = (title, w, n, base, forms) => {
  const S = (x) => x.self.filter((r) => r.weapon === w), a = S(base).length;
  console.log(`\n## ${title}\n| 꼴 | 넘어짐 | 제풀에 | 뒤로 가던 중 | 뒤로 1 분마다 | 그 밖 1 분마다 | 그 판의 다른 무기 제풀에 | 가름(자 밖 = ${better(a)} 이하) |\n|---|---|---|---|---|---|---|---|`);
  for (const [t, x, g] of [['그대로', base, 0], ...forms]) { if (!x) { console.log(`| ${t} | 안 잼 |`); continue; } const s = S(x), b = s.filter(back).length;
    console.log(`| ${t} | ${x.all.filter((r) => r.weapon === w).length} | ${s.length} | ${b} | ${(b / mins(x, w, 1)).toFixed(2)} | ${((s.length - b) / mins(x, w, 0)).toFixed(2)} | ${x.self.length - s.length} | ${!g ? '' : s.length <= better(a) ? '**까닭**' : s.length > upLimit(a) ? '자 밖으로 늚' : '자 안'} |`); }
};
table('레이피어 (표준 1152 판)', 'rapier', 24, load(C, 'std_none', 24), [['ㄱ 독일 걸음 전부', 'all'], ['ㄴ 짝걸음만 뺌', 'pair'], ['ㄷ 박자 걸음만 뺌', 'rhythm'], ['ㄹ 자세 너비와 길이만', 'stance']].map(([t, k]) => [t, load(O, `std_${k}`, 24), 1]));
table('우치가타나끼리 (192 판)', 'uchigatana', 4, load(C, 'uch_none', 4), [['ㅁ 베며 내딛기와 끌어붙임만 뺌', 'cut'], ['ㅂ 자세 고쳐 딛기만 뺌', 'settle'], ['ㅅ 낮은 자세만', 'low'], ['ㅇ 앞발 먼저 차례만 뺌', 'follow']].map(([t, k]) => [t, load(O, `uch_${k}`, 4), 1]));
table('긴칼끼리 (192 판 · 적기만)', 'longsword', 4, load(C, 'ls_none', 4), [['이탈리아 걸음', load(O, 'ls_it', 4), 0], ['일본 걸음(1-1)', load(C, 'ls_gjp', 4), 0]]);
