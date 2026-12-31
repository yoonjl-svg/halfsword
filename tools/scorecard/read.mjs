// read.mjs — 잰 파일에서 줄의 값을 읽는 함수들 (rows.mjs 의 read 가 이름으로 부름). 인자 = (그 묶음의 파일들, …read 의 나머지). 못 읽으면 던진다 — card.mjs 가 '안 잼'으로 적는다.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const txt = (f) => readFileSync(f, 'utf8');
const json = (f) => JSON.parse(txt(f));
const lines = (f, re) => txt(f).split('\n').filter((l) => re.test(l));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => { if (!a.length) throw new Error('빈 값'); return sum(a) / a.length; };
const med = (a) => { if (!a.length) throw new Error('빈 값'); const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r = (x, n = 2) => +x.toFixed(n);
const hit = (m, what) => { if (!m) throw new Error(`${what} 못 읽음`); return m; };
const memo = new Map(); // 같은 파일을 여러 줄이 읽음
const all = (F, key, fn) => { const k = key + F[0] + F.length; if (!memo.has(k)) memo.set(k, F.map(fn)); return memo.get(k); };

/** fall_context.mjs --json : 넘어짐 (what = all · self 제풀에 · getupSit 일어선 직후 주저앉음 / 무기) */
export function falls(F, what = 'all', weapon = null) {
  return sum(all(F, 'fall', json).map((j) => j.falls.filter((x) => (!weapon || x.weapon === weapon) && (what === 'all' || (what === 'self' ? x.self : what === 'other' ? !x.self : x.afterGetup && x.why === 'sit'))).length));
}
/** walk_act · walk_near · walk_tap 의 끝 JSON 줄 */
const actEnd = (f) => JSON.parse(hit(lines(f, /^\{"(act|weapon)"/).at(-1), f));
export const actFalls = (F) => sum(F.map((f) => actEnd(f).falls));
/** walk_tap.mjs --rows : 상처 낸 탭(판) · 세기 합 */
export function tap(F, what) {
  const T = all(F, 'tap', (f) => { const e = actEnd(f), P = lines(f, /^#P /).map((l) => JSON.parse(l.slice(3))); if (P.length !== e.n) throw new Error(`${f}: 판 ${P.length} ≠ ${e.n}`); return { hurt: P.filter((p) => p.wounds > 0).length, sev: e.sev }; });
  return r(sum(T.map((t) => t[what])), 1);
}
/** circle.mjs : '0.5+: 0/16 v0.26 · …' */
const circ = (f) => [...hit(lines(f, /\d+\/16 v/).at(-1), f).matchAll(/([\d.]+)([+-]): (\d+)\/16 v([\d.]+)/g)].map((m) => ({ mag: m[1], side: m[2], n: +m[3], v: +m[4] }));
export const circleFalls = (F) => { const c = F.flatMap(circ); if (c.length !== 6 * F.length) throw new Error('돌기 칸 수'); return sum(c.map((x) => x.n)); };
export const circleSpeed = (F, mag) => r(mean(F.flatMap(circ).filter((x) => x.mag === mag).map((x) => x.v)), 3);
/** push.mjs : '앞1 0.940+0.810' (which 0 = 민 거리 · 1 = 놓은 뒤 흐른 거리) */
export const push = (F, key, which) => r(mean(F.map((f) => +hit(txt(f).match(new RegExp(`(?:\\| |· )${key.replace('.', '\\.')} ([\\d.]+)\\+([\\d.]+)`)), f)[1 + which])), 3);
/** player_gait_feel.mjs 의 표('켬' 줄): 무기 | 켬 | 다가가기 | 뒤 | 앞 | 왼 | 오른 | … */
export function feel(F, what) {
  const T = lines(F[0], /\| 켬 \|/).map((l) => l.split('|').map((x) => x.trim())); if (T.length !== 6) throw new Error('무기 여섯이 아님');
  if (what === 'approach') return r(mean(T.map((c) => +c[3])), 3);
  return r(mean(T.flatMap((c) => [c[5], c[7]].map((x) => +x.split('·')[1]))), 3); // 뒤집은 두 칸(앞 · 오른)의 0.8 s 거리
}
export const dig = (F) => +hit(hit(lines(F[0], /^dig /)[0], '파고들기 줄').match(/· 1\.0 s ([\d.-]+) m/), '1.0 s')[1];
export const slip = (F) => r(JSON.parse(hit(lines(F[0], /^\{"scene"/).at(-1), F[0])).slipPerStep * 1000, 1);
/** thrust_motion.mjs 의 표: | 유파:무기 | 획 · 거리 | 수 | 칼끝 | 손 | 빠름 | 그때 | 몸 닿음까지 s(– = 안 닿음) | … — 씨앗 하나짜리로만 부름(수 = 1) */
const reach = (F) => all(F, 'reach', (f) => lines(f, /^\| \w+:\w+ \| (cut|tap|stich) · /).map((l) => { const c = l.split('|').map((x) => x.trim()), [kind, gap] = c[2].split(' · '); if (c[3] !== '1') throw new Error(`${f}: 씨앗이 하나가 아님`); return { cell: c[1], kind, gap: +gap, tip: +c[6], hit: c[8] !== '–' }; })).flat();
export const reachHit = (F, kind) => { const a = reach(F).filter((x) => x.kind === kind); if (a.length !== 5 * F.length) throw new Error(`획 수 ${a.length}`); return a.filter((x) => x.hit).length; };
export const reachTip = (F, kind) => { const a = reach(F).filter((x) => x.kind === kind && Number.isFinite(x.tip)); if (a.length !== 5 * F.length) throw new Error(`획 수 ${a.length}`); return r(mean(a.map((x) => x.tip)), 2); };
export function reachFar(F, kind, cell = null) {
  const a = reach(F).filter((x) => x.kind === kind), S = cell ? [cell] : [...new Set(a.map((x) => x.cell))];
  return r(mean(S.map((s) => Math.max(0, ...a.filter((x) => x.cell === s && x.hit).map((x) => x.gap)))), 3);
}
export const sidetapHold = (F) => sum(F.map((f) => +hit(txt(f).match(/머묾 (\d+)\/24/), f)[1]));
export const approachMiss = (F) => sum(F.map((f) => { const j = JSON.parse(hit(lines(f, /^\{"lag"/).at(-1), f)); return j.n - j.reached; }));
/** duel_tally.mjs : 판마다 JSON 한 줄 (무기마다 죽인 · 죽은 · 넘어짐 / 죽음이 난 판 · 첫 죽음 · 세기 합) */
export function duel(F, what, w = null) {
  const D = all(F, 'duel', (f) => { const L = lines(f, /^\{/).map((l) => JSON.parse(l)), n = +basename(f).match(/\d+/)[0]; if (L.length !== 48 || L[0].seed !== n) throw new Error(`${f}: 판 ${L.length}`); return L; }).flat();
  if (what === 'kills') return sum(D.map((d) => (d.wP === w && d.deadE ? 1 : 0) + (d.wE === w && d.deadP ? 1 : 0)));
  if (what === 'deaths') return sum(D.map((d) => (d.wP === w && d.deadP ? 1 : 0) + (d.wE === w && d.deadE ? 1 : 0)));
  if (what === 'downs') return sum(D.map((d) => (d.wP === w ? d.downsP : 0) + (d.wE === w ? d.downsE : 0)));
  const dead = D.filter((d) => d.deadP || d.deadE);
  if (what === 'fatal') return dead.length;
  if (what === 'firstDeath') return r(med(dead.map((d) => Math.min(d.tP ?? 99, d.tE ?? 99))), 1);
  return Math.round(sum(D.map((d) => d.sevP + d.sevE)));
}
/** close_cells.mjs : 칸마다 JSON 한 줄 */
const cellJ = (F) => all(F, 'cell', (f) => JSON.parse(hit(lines(f, /^\{/).at(-1), f)));
export const cell = (F, key) => sum(cellJ(F).map((j) => j[key]));
export const cellShare = (F) => r(100 * sum(cellJ(F).map((j) => j.closeS)) / sum(cellJ(F).map((j) => j.simS)));
/** speed_table · stop_table : 판마다 JSON 한 줄 */
const jl = (F) => all(F, 'jl', (f) => lines(f, /^\{/).map((l) => JSON.parse(l))).flat();
export const speed = (F, name, w) => r(mean(jl(F).filter((x) => x.name === name && x.w === w).map((x) => x.v36)), 3);
export const speedFalls = (F) => jl(F).filter((x) => x.fell).length;
export const stop = (F, name) => r(mean(jl(F).filter((x) => x.name === name && x.w !== 'uchigatana' && x.tStop != null).map((x) => x.tStop)));
/** honesty.mjs : 몸마다 '선 힘 몫(밖 …) N %' */
const honV = (F) => F.flatMap((f) => { const a = [...txt(f).matchAll(/선 힘 몫\([^)]*\)\s+([\d.]+) %/g)].map((m) => +m[1]); if (!a.length) throw new Error(f); return a; });
export const honMax = (F) => Math.max(...honV(F));
export const honMean = (F) => r(mean(honV(F)));
/** cut_parity.mjs run --json : 판마다 한 줄 */
export function bot(F, what) {
  const G = all(F, 'bot', (f) => lines(f, /^\{/).map((l) => JSON.parse(l))).flat(); if (G.length !== 11 * F.length) throw new Error(`판 ${G.length}`);
  if (what === 'falls') return r(mean(G.map((g) => g.falls.P)));
  if (what === 'fallsN') return sum(G.map((g) => g.falls.P));
  const pts = G.map((g) => 100 * (g.win && !g.lose ? 1 : g.win === g.lose ? 0.5 : 0));
  if (what === 'score') return r(mean(pts), 1);
  if (what === 'sd') { const m = mean(pts); return r(Math.sqrt(mean(pts.map((x) => (x - m) ** 2))), 1); }
  return `${mean(G.map((g) => g.dealt)).toFixed(2)} · ${mean(G.map((g) => g.recv)).toFixed(2)}`;
}
export const shake = (F) => { const L = lines(F[0], /^push-chest/).map((l) => hit(l.match(/push-chest\s+(\d+) (de|jp)\s+넘어짐 (\d+)\/8/), l)); return ['de', 'jp'].map((w) => L.filter((m) => m[2] === w).map((m) => m[3]).join(' · ')).join(' / '); };
export function bind(F, key) { const A = F.map((f) => JSON.parse(hit(lines(f, /"pair":"ALL"/).at(-1), f))); return r(sum(A.map((a) => a[key] * a.n)) / sum(A.map((a) => a.n))); }
export function leth(F, what) { const G = F.flatMap(json); return what === 'draws' ? G.filter((g) => g.loser == null || g.loser < 0).length : r(med(G.filter((g) => g.loser != null && g.loser >= 0).map((g) => g.endT)), 1); }
/** 시험 · 관문 */
export const suite = (F) => +hit(txt(F[0]).match(/새로 깨짐 (\d+)/), '아는 깨짐 대조')[1];
export const gate = (F, key) => { const v = hit(txt(F[0]).match(new RegExp(`^${key} (.+)$`, 'm')), key)[1].trim(); return Number.isNaN(+v) ? v : +v; };
export const gateKeys = (F) => txt(F[0]).split('\n').filter((l) => /^\w+ [0-9a-f]{8}$/.test(l)).sort().join(' · ');
/** 밸런스 (ai_ring_measure · prof_gap_measure 의 --json = 판 줄의 배열) */
const table = (S) => Object.entries(S).sort().map(([k, a]) => `${k} ${Math.round(100 * mean(a))}`).join(' · ');
const pt = (g) => (g.win ? 1 : g.lose ? 0 : 0.5);
export function ring(F) { const S = {}; for (const g of F.flatMap(json)) { (S[g.a] ??= []).push(pt(g)); (S[g.b] ??= []).push(1 - pt(g)); } return table(S); }
export function gap(F) { const S = {}; for (const g of F.flatMap(json)) (S[`${g.lo}:${g.hi}`] ??= []).push(g.result === 'hi' ? 1 : g.result === 'draw' ? 0.5 : 0); return table(S); }
/** 동방 거울 2:6 : 높은 쪽 점수 % · 높은 쪽이 목으로 진 판 */
const g26 = (F) => { const G = F.flatMap(json).filter((g) => g.lo === 2 && g.hi === 6); if (G.length !== 432) throw new Error(`판 ${G.length}`); return G; };
export const gapShare = (F) => r(100 * mean(g26(F).map((g) => (g.result === 'hi' ? 1 : g.result === 'draw' ? 0.5 : 0))), 1);
export const gapNeck = (F) => g26(F).filter((g) => g.result === 'lo' && /neck|목/.test(String(g.hiCause))).length;
