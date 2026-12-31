// 성적표 틀(tools/scorecard)이 지켜야 할 것 (물리 3.0 · 덩이 7): 찾은 씨앗으로 가르지 않음 · 자의 식 · 아는 판정(덩이 6 의 셋) · 안 잰 문이 있으면 섬이라 하지 않음 · 설정이 없는 열쇠면 멈춤
//  게임을 돌리지 않는다(1 초 안). 고장 내 본 값: LEAN 이나 자의 식을 바꾸면 둘째 · 셋째가, 빠른 층의 씨앗을 7000 대로 옮기면 첫째가 깨짐.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, JOBS, ROWS } from '../scorecard/rows.mjs';
import * as READ from '../scorecard/read.mjs';
import { byRank, downLimit, judge, judgeRow, layerPrint, mismatch, upLimit } from '../scorecard/card.mjs';

test('성적표: 빠른 층과 온 층 · 지켜보는 줄은 씨앗이 안 겹치고, 줄마다 읽을 묶음과 읽는 함수가 있다', () => {
  for (const other of ['full', 'watch']) for (const p of JOBS.fast) for (const q of JOBS[other]) {
    if (!p.seeds || !q.seeds || p.seeds[0] !== q.seeds[0]) continue;
    assert.ok(p.seeds[2] < q.seeds[1] || q.seeds[2] < p.seeds[1], `${p.f} (${p.seeds}) 와 ${other} ${q.f} (${q.seeds})`);
  }
  for (const [layer, rows] of Object.entries(ROWS)) {
    assert.equal(new Set(rows.map((r) => r.id)).size, rows.length, `${layer}: 같은 이름의 줄`);
    assert.equal(new Set(JOBS[layer].map((j) => j.f)).size, JOBS[layer].length, `${layer}: 같은 이름의 파일`);
    for (const r of rows) { assert.equal(typeof READ[r.read[0]], 'function', r.id); for (const g of [r.g].flat()) assert.ok(JOBS[layer].some((j) => j.g === g), `${layer} ${r.id}: 묶음 ${g}`); }
  }
});

test('성적표: 자의 식 = 덩이 6 의 문(늘면 나쁜 셈 · 줄면 나쁜 셈) · 기움은 판정을 안 바꿈', () => {
  assert.deepEqual([472, 173, 9, 0, 5].map(upLimit), [535, 212, 19, 4, 13]);
  assert.deepEqual([377, 355, 825, 22, 30].map(downLimit), [325, 304, 746, 11, 17]);
  const row = { rule: ['up'] };
  assert.deepEqual([[173, 192], [173, 193], [173, 212], [173, 213]].map(([a, b]) => { const j = judgeRow(row, a, b); return [j.state, j.lean]; }), [['섬', false], ['섬', true], ['섬', true], ['안 섬', false]]);
  assert.equal(judgeRow({ goal: 'less', unit: 0.2 }, 3.65, 3.25).gain.toFixed(2), '2.00');
});

test('성적표: 덩이 6 의 아는 판정 셋을 다시 낸다 · 안 잰 문이 하나라도 있으면 섬이 아니다', () => {
  // 바탕 e68509ea 의 값(그때 잰 것) — 여기 없는 문은 바탕 = 후보로 둔다
  const base = Object.fromEntries(ROWS.full.map((r) => [r.id, r.rule?.[0] === 'same' ? '같음' : r.rule?.[0] === 'zero' ? 0 : 10]));
  Object.assign(base, { 가1: 472, 가2: 173, 나2_rapier: 102, 나_zweihander: 72, 다2: 5, 마2_zweihander: 182, 바2: 14, 사: 9, 러1: 825 });
  const J = (o) => judge('full', base, { ...base, ...o });
  const go2 = J({ 가1: 514, 가2: 213, 바2: 28, 사: 53 }), go = J({ 가1: 550, 가2: 245, 나2_rapier: 143, 나_zweihander: 103, 다2: 23, 마2_zweihander: 220, 러1: 922 }), side = J({ 가1: 476, 가2: 198, 나2_rapier: 120, 다2: 7, 러1: 837 });
  assert.deepEqual([go2, go, side].map((j) => [j.verdict, j.fails, j.leans]), [['안 섬', 3, 1], ['안 섬', 7, 0], ['섬', 0, 2]]);
  assert.match(J({ 사: null }).verdict, /^아직 모름/);
  assert.deepEqual([{ n: 1, fails: 0, missing: 0, leans: 1, better: 3, gain: 9 }, { n: 2, fails: 1, missing: 0, leans: 0, better: 9, gain: 9 }, { n: 3, fails: 0, missing: 0, leans: 0, better: 0, gain: 0 }].sort(byRank).map((x) => x.n), [3, 1, 2]);
});

test('성적표: 못박은 과녁은 자 밖으로 나아진 값과 못박은 수 가운데 작은 쪽 · 점수의 자는 두 평균의 차의 표준오차 두 배', () => {
  const row = { rule: ['up'], goal: 'less', aim: 156 }, bot = { ...row, aim: 141 };
  assert.deepEqual([156, 157].map((b) => judgeRow(row, 198, b).hit), [true, false]);
  assert.deepEqual([judgeRow(bot, 199, 141).aim, judgeRow(bot, 160, 141).aim, judgeRow(bot, 160, 141).hit], [141, 122, false]); // 바탕이 낮으면 141 은 잡음 안
  assert.equal(judgeRow(row, 198, 240).state, '안 섬'); // 과녁은 판정을 안 바꿈
  const se = { rule: ['se2down', 352, 'sd'] }, A = { sd: 37.5 }; // 2 × √2 × 37.5 ÷ √352 = 5.65
  assert.deepEqual([[65, 59.4], [65, 59.3]].map(([a, b]) => judgeRow(se, a, b, A).state), ['섬', '안 섬']);
  assert.throws(() => judgeRow(se, 65, 65, {}), /흩어짐/);
});

test('성적표: 바탕은 못박은 본판의 설정 없는 몸만 · 다른 목록 · 다른 층으로 잰 폴더와는 안 견줌 · 셈이 안 된 값은 안 잰 것', () => {
  const m = (o = {}) => ({ layer: 'fast', src: BASE.src, cfg: '', jobs: layerPrint('fast'), ...o }), cand = m({ cfg: 'GAIT.goAccel=3' });
  assert.equal(mismatch(m(), cand), null);
  assert.match(mismatch(m({ cfg: 'GAIT.goAccel=2' }), cand), /^바탕/); // 설정은 src 지문에 안 잡힘 — 나쁜 후보끼리 견주면 '섬'이 나왔음(12/30 반박)
  assert.match(mismatch(m({ src: '0'.repeat(12) }), cand), /^바탕/); assert.equal(mismatch(m({ src: '0'.repeat(12) }), cand, true), null);
  assert.match(mismatch(m(), m({ jobs: 'x' }), true), /목록/); assert.match(mismatch(m({ layer: 'full', jobs: layerPrint('full') }), cand, true), /층/);
  for (const rule of [['up'], ['down'], ['pct', 0.2]]) for (const [a, b] of [[NaN, 1], [1, NaN]]) assert.equal(judgeRow({ rule }, a, b).state, '안 잼');
});

test('성적표: 설정 앞머리는 값을 정말 바꾸고, 없는 열쇠면 멈춘다', () => {
  const root = fileURLToPath(new URL('../..', import.meta.url)), env = (c) => ({ ...process.env, SCORE_ROOT: root, SCORE_CFG: c, NODE_OPTIONS: `--import ${pathToFileURL(root + 'tools/scorecard/cfg.mjs').href}` });
  const go = (c) => spawnSync(process.execPath, ['--input-type=module', '-e', `import { GAIT } from ${JSON.stringify(pathToFileURL(root + 'src/config.js').href)}; console.log(GAIT.goAccel)`], { env: env(c), encoding: 'utf8' });
  assert.equal(go('GAIT.goAccel=2.25').stdout.trim(), '2.25');
  assert.equal(go('GAIT.noSuchKey=1').status, 3);
});
