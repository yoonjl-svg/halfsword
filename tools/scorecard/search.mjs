// search.mjs — 찾는 손잡이: 설정 후보마다 빠른 층을 돌려 차례표를 낸다. 끊기면 같은 부름으로 이어 돎(끝난 일은 건너뜀).
//  node tools/scorecard/search.mjs --out=<폴더> --grid=GAIT.goAccel=1.5,2,3 [--grid=GAIT.stopDecel=2,2.67,4 …] [--list=<후보를 한 줄에 하나씩 적은 파일>] [--root=<칸>] [--jobs=4] [--top=2] [--table]
//   --grid 를 여럿 주면 모든 짝 · --table 은 돌리지 않고 이미 잰 것으로 표만. 바탕은 늘 못박은 본판(rows.mjs BASE)의 설정 없는 몸 하나 — 앞 후보를 바탕으로 삼지 않는다.
//  차례: 안 선 문의 수 → 기운 문의 수 → 자 밖으로 나아진 과녁 줄의 수 → 과녁 바뀜의 합(자의 단위). 윗자리는 고른 것이 아니라 '온 층으로 가를 것'이다.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, ROWS } from './rows.mjs';
import { bodyId, byRank, judge, mismatch, read, rowsPrint, run } from './card.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2);
const get = (k, d = null) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const out = get('out'), root = realpathSync(resolve(get('root', join(HERE, '../..')))), jobs = +get('jobs', 4), top = +get('top', 2), tableOnly = argv.includes('--table');
let cand = [''];
for (const g of argv.filter((a) => a.startsWith('--grid=')).map((a) => a.slice(7))) { const at = g.indexOf('='); cand = cand.flatMap((c) => g.slice(at + 1).split(',').map((v) => [c, `${g.slice(0, at)}=${v}`].filter(Boolean).join(','))); }
if (get('list')) cand = [...cand.filter(Boolean), ...readFileSync(get('list'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))];
cand = cand.filter(Boolean);
if (!out || !cand.length) { console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 4).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
const id = bodyId(root); if (id.src !== BASE.src) throw new Error(`재는 칸(src ${id.src})이 못박은 본판(${BASE.commit} · ${BASE.src})이 아님`);
const dirOf = (c) => join(resolve(out), c ? c.replace(/[^\w.=,-]/g, '_') : 'base');
if (!tableOnly) for (const c of ['', ...cand]) await run({ layer: 'fast', out: dirOf(c), root, cfg: c, jobs });
const base = read(dirOf('')), A = base.vals;
const T = cand.filter((c) => existsSync(join(dirOf(c), 'meta.json'))).map((c) => { const B = read(dirOf(c)), no = mismatch(base.meta, B.meta); if (no) throw new Error(`${c}: ${no}`); return { c, ...judge('fast', A, B.vals) }; }).sort(byRank);
const goals = ROWS.fast.filter((r) => r.goal);
console.log([`# 차례표 — 빠른 층 · 후보 ${T.length}`, `- 바탕: 못박은 본판 ${BASE.commit} · src 지문 ${BASE.src} · 줄의 목록 지문 ${rowsPrint()}`, '',
  `| 차례 | 후보 | 안 선 문 | 기운 문 | 자 밖으로 나아진 과녁 | 과녁 바뀜의 합 | 안 선 · 기운 줄 (바탕 → 후보) | ${goals.map((r) => r.id).join(' · ')} |`, '|---|---|---|---|---|---|---|---|',
  ...T.map((t, i) => `| ${i + 1} | ${t.c} | ${t.fails}${t.missing ? ` (+안 잼 ${t.missing})` : ''} | ${t.leans} | ${t.better} | ${t.gain} | ${t.rows.filter((x) => x.state === '안 섬' || x.lean).map((x) => `${x.lean ? '기움 ' : ''}${x.row.id} ${x.a}→${x.b}`).join(' · ') || '없음'} | ${t.rows.filter((x) => x.gain != null).map((x) => x.b).join(' · ')} |`),
  '', '온 층으로 가를 윗자리:', ...T.slice(0, top).map((t) => `  node tools/scorecard/card.mjs run --layer=full --root=${root} --cfg=${t.c} --out=<폴더> && node tools/scorecard/card.mjs judge --base=<바탕 온 층 폴더> --out=<폴더>`)].join('\n'));
