// rows.mjs — 성적표의 '줄의 목록' 하나 (선언만 · 셈은 read.mjs · 판정은 card.mjs)
//  여기 적힌 자(rule)와 씨앗은 값을 보기 앞에 정한 것이다. 값을 본 뒤 옮기지 않는다 — 고칠 일이 생기면 새 바퀴를 열기 앞에 고치고 까닭을 적는다.
//
//  자 (a = 바탕 값 · b = 후보 값)
//   up        늘면 나쁜 셈      : b ≤ ⌊a + 2 + 2√(2a + 1)⌋   (|a − b| ≤ 2√(a + b) 와 같은 것 — 덩이 6 의 자)
//   down      줄면 나쁜 셈      : 위 식을 거꾸로 (up(b) ≥ a 인 가장 작은 b 이상)
//   both      두 쪽 다          : down ≤ b ≤ up
//   zero      0 이어야 함
//   absup x · absdown x · abs x : b ≤ a + x · b ≥ a − x · 둘 다        pct x · pctdown x : ± x 몫 · −x 몫까지만
//   same      글자까지 같음
//   se2down n id : 판 점수(0 · 50 · 100)의 평균이 줄면 나쁨 : b ≥ a − 2 × √2 × sd ÷ √n (두 평균의 차의 표준오차 두 배 · sd = 바탕의 id 줄 · n = 판 수)
//  기움: 섰어도 나쁜 쪽으로 테두리까지의 절반을 넘게 갔으면(|b − a| > |테두리 − a| × LEAN) '기움' — 판정은 안 바꾸고 차례와 적기에만 쓴다.
//  과녁(goal more|less): 나아진 크기를 자의 단위로 잰다 = 좋은 쪽 바뀜 ÷ unit (unit 이 없으면 테두리까지의 거리). 1 을 넘으면 '자 밖으로 나아짐'.
//  못박은 과녁(aim · 1 바퀴 12/31): '자 밖으로 나아진 가장 큰 값'(2a − 위 테두리 − 1)과 aim 의 수 가운데 작은 쪽 이하면 '과녁 닿음'. 판정(섬 / 안 섬)은 안 바꾼다.
export const LEAN = 0.5;
/** 못박은 본판 — 판정과 차례의 바탕은 늘 이 몸 하나 (src = src/ 파일 모두의 지문 앞 12 자 · card.mjs id 로 봄). 본판이 바뀌면 여기를 고치고 바탕을 다시 잰다. */
export const BASE = { commit: '물리 3.0 2 바퀴(01/02)', src: 'fefc1f9cab1b' };

const seq = (a, n, step = 1) => Array.from({ length: n }, (_, i) => +(a + i * step).toFixed(3));
const FW = ['longsword', 'rapier', 'zweihander'];
const WALK4 = [['german', 'longsword'], ['italian', 'rapier'], ['iberian', 'zweihander'], ['japanese', 'uchigatana']];
const TIRED = 'STAMINA.max=10,STAMINA.aiRestAt=-65,STAMINA.aiAggressiveRestAt=-65,STAMINA.aiResumeAt=-30';

// ── 일 (부르는 도구 · 인자 · 씨앗) ────────────────────────────────────────────
//  { g 묶음, f 낼 파일, sim|probe|sh 도구(sim = 재는 칸의 tools/sim · probe = 이 폴더의 probes/), a 인자, out 인자로 파일을 받는 도구, seeds [집안, 처음, 끝], cfg 이 일에만 거는 설정, env, t 코어 초 어림 }
//  {root} = 재는 칸 뿌리 · {out} = 낼 파일. 씨앗의 집안이 같은 일끼리는 빠른 층과 온 층에서 겹치지 않는다(tools/sim/scorecard.test.mjs 가 지킴).
const fall = (g, dir, name, off, n, cfg, t = 4.6) => ({ g, f: `${dir}/${name}_${off}.json`, sim: 'fall_context', a: [`--fights=${n}`, `--offset=${off}`, '--rows', '--all', '--json={out}'], out: true, seeds: ['ai30', off + 1, off + n], cfg, t: n * t });
const cells = (g, f, w, a, n, env, t) => ({ g, f: `cells/${f}_h0_${a}.json`, probe: 'close_cells', a: ['{root}', w, w, a, a + n - 1], env, seeds: [w === 'x' ? 'ai30' : `ai40-${w}${env?.P5 ? '-p5' : ''}`, a, a + n - 1], t: n * t });
const act = (g, f, w, name, v0, n, more = [], near = false, t = 8) => ({ g, f, probe: near ? 'walk_near' : 'walk_act', a: ['--root={root}', `--weapon=${w}`, `--act=${name}`, ...more, `--variants=${v0}-${v0 + n - 1}`], seeds: ['walk', v0, v0 + n - 1], t: n * t });
const tap = (g, f, w, foe, v0, n) => ({ g, f, probe: 'walk_tap', a: ['--root={root}', `--weapon=${w}`, `--variants=${v0}-${v0 + n - 1}`, `--foe=${foe}`, '--taps=1', '--stopAfter=1.0', '--secs=6', '--settle=3.0,0.013,576', '--game', '--rows'], seeds: ['walk', v0, v0 + n - 1], t: n * 3.5 });
const hon = (g, f, scene, seed, cfg) => ({ g, f: `hon/${f}.txt`, sim: 'honesty', a: [`--scene=${scene}`, '--aids', ...(seed ? [`--seed=${seed}`] : [])], ...(seed ? { seeds: ['hon', seed, seed] } : {}), cfg, t: 12 });

/** 빠른 층 — 찾을 때 후보마다 (4 나란히 15 분 안 · 새 씨앗만) */
const fast = [
  ...seq(6000, 12, 20).map((o) => fall('std', 'std', 'fall', o, 20)),
  ...seq(832, 8, 8).map((v) => act('zwside', `pr/side_zw_${v}.txt`, 'zweihander', 'side', v, 8, ['--rows'], false, 8.9)),
  ...[['japanese', 'uchigatana'], ['italian', 'rapier'], ['chinese', 'qinggang']].map(([s, w]) => ({ g: `circle_${w}`, f: `pr/circle_${w}.txt`, probe: 'circle', a: ['{root}', s, w, 101, 0.05], seeds: ['circle', 101, 116], t: 75 })),
  ...WALK4.map(([s, w]) => ({ g: 'push', f: `pr/push_${w}.txt`, probe: 'push', a: ['{root}', s, w, 101, 0.02], seeds: ['push', 101, 106], t: 25 })),
  { g: 'feel', f: 'pr/feel.txt', sim: 'player_gait_feel', a: [], t: 60 },
  { g: 'dig', f: 'pr/dig.txt', sim: 'de_dig_feel', a: ['--dur=1.5'], t: 4 },
  ...['walk', 'back'].map((s) => ({ g: `slip_${s}`, f: `pr/slip_${s}.txt`, sim: 'foot_slip', a: [`--scene=${s}`, '--variants=16-23'], seeds: ['slip', 16, 23], t: 14 })),
  ...seq(1.45, 7, 0.2).map((m) => ({ g: 'reach', f: `pr/reach_${m.toFixed(2)}.txt`, sim: 'thrust_motion', a: ['--kinds=cut,tap', '--seeds=101', `--gap=${m}`], seeds: ['reach', 101, 101], t: 6 })),
  ...[['german', 'longsword'], ['german', 'zweihander'], ['iberian', 'zweihander'], ['iberian', 'rapier'], ['italian', 'rapier'], ['japanese', 'uchigatana']].map(([s, w]) => ({ g: 'sidetap', f: `pr/sidetap_${s}_${w}.txt`, probe: 'side_tap', a: ['{root}', s, w, 101, 0.05], seeds: ['sidetap', 101, 101], t: 14 })),
  ...seq(101, 4).map((s) => ({ g: 'bot', f: `bot/p4_${s}.jsonl`, sim: 'cut_parity', a: ['run', `--seeds=${s}`, '--json={out}'], out: true, env: { SB_FOE_PROF: '4' }, seeds: ['bot', s, s], t: 55 })),
  { g: 'shake', f: 'pr/shake.txt', sim: 'steady_check', a: ['shake', '--who=de,jp', '--kinds=push-chest', '--push=120,160'], t: 17 },
  ...seq(101, 2, 2).map((s) => ({ g: 'bind', f: `bind/${s}.txt`, sim: 'bind_on_measure', a: ['ai', '--pairs=longsword:longsword,rapier:rapier,zweihander:zweihander', `--seeds=${s}-${s + 1}`, '--dur=40'], seeds: ['bind', s, s + 1], t: 31 })),
  ...seq(101, 2).map((s) => ({ g: 'leth', f: `leth/${s}.json`, sim: 'lethality_study', a: ['run', '--prof=4', `--seeds=${s}`, '--json={out}'], out: true, seeds: ['leth', s, s], t: 107 })),
  ...seq(1001, 6, 8).map((s) => cells('ls5', 'ls5', 'longsword', s, 8, { P5: '1' }, 5)),
  ...seq(1001, 4, 16).map((s) => cells('uch', 'uch', 'uchigatana', s, 16, undefined, 4)),
  hon('honwalk', 'walk', 'walk'), hon('honwalk', 'walkstop', 'walkstop'),
];

/** 온 층 — 덩이 6 의 문 열여덟 그대로 (가름에만 · 파일 이름도 그때의 원본과 같아 옛 원본을 그대로 읽는다) + 사람 몸의 줄(적기만) */
const STD = [...seq(7000, 20, 50), ...seq(8600, 4, 50)];
const SCR = [['standside', 'side', ['--stick=0,0', '--rows']], ['side', 'side', ['--rows']], ['backburst', 'backburst', ['--period=3.2']], ['runwalk', 'runwalk', ['--secs=14']], ['runstop', 'runstop', ['--hold=1.2', '--secs=14']], ['runthrust', 'runthrust', ['--secs=14']], ['turn', 'runstop', ['--stick=1,0', '--hold=1.2', '--secs=14']], ['stop', 'stop', ['--hold=1.2', '--period=2.4']], ['reverse', 'reverse', ['--hold=1.8', '--period=4.5']], ['dig', 'dig', ['--period=3.2']], ['thrust', 'thrust', []], ['cut', 'cut', []], ['cutcombo', 'cutcombo', []], ['block', 'block', []], ['thrustnear', 'thrustnear', ['--secs=5', '--rows'], true], ['cutnear', 'cutnear', ['--secs=5', '--rows'], true], ['bump', 'bump', ['--secs=5', '--rows'], true]];
const full = [
  ...STD.map((o) => fall('std', 'std', 'fall_aid', o, 48)),
  ...[...seq(9581, 8, 48), ...seq(10001, 28, 48)].map((s) => ({ g: 'duel', f: `std/dt_aid_${s}.txt`, probe: 'duel_tally', a: ['{root}', s, s + 47], seeds: ['ai30', s, s + 47], t: 48 * 5.7 })),
  ...seq(7000, 4, 50).map((o) => fall('tired1', 'ti1', 'f', o, 48, TIRED, 6.2)),
  ...seq(7000, 4, 50).map((o) => fall('tired2', 'ti2', 'f', o, 48, `${TIRED},STAMINA.severeAt=0`, 6.2)),
  ...seq(576, 4, 64).map((v) => act('zwside', `pr/side_zw_${v}.txt`, 'zweihander', 'side', v, 64, ['--rows'], false, 8.9)),
  act('runwalk', 'pr/runwalk_rap.txt', 'rapier', 'runwalk', 576, 64, ['--secs=14'], false, 9.6),
  act('runstop', 'pr/runstop_rap.txt', 'rapier', 'runstop', 576, 64, ['--hold=1.2', '--secs=14'], false, 9.6),
  ...[['japanese', 'uchigatana'], ['japanese', 'monohoshizao'], ['italian', 'rapier'], ['chinese', 'qinggang']].map(([s, w]) => ({ g: `circle_${w}`, f: `pr/circle_${w}.txt`, probe: 'circle', a: ['{root}', s, w], seeds: ['circle', 1, 16], t: 75 })),
  ...[['longsword', 2.9, 576], ['longsword', 2.9, 640], ['zweihander', 2.9, 576], ['zweihander', 2.9, 640], ...['3.0', 3.3, 3.5, 3.7, '4.0'].map((d) => ['rapier', d, 576])].map(([w, d, v]) => tap('tap', `pr/tap_${w}_${d}_${v}.txt`, w, d, v, 64)),
  ...[['german', 'longsword'], ['german', 'zweihander'], ['iberian', 'zweihander'], ['iberian', 'rapier'], ['italian', 'rapier'], ['japanese', 'uchigatana']].map(([s, w]) => ({ g: 'sidetap', f: `pr/sidetap_${s}_${w}.txt`, probe: 'side_tap', a: ['{root}', s, w], seeds: ['sidetap', 1, 1], t: 14 })),
  ...['longsword', 'rapier', 'zweihander', 'uchigatana'].flatMap((w) => ['0', '0.2'].map((lag) => ({ g: 'approach', f: `ab/${w}_${lag}.txt`, probe: 'approach_bind', a: ['{root}', '7-7', '1.3:3.0:0.05', w, lag], seeds: ['approach', 7, 7], t: 36 }))),
  ...seq(1.4, 13, 0.1).map((m) => ({ g: 'reach', f: `pr/reach_${m.toFixed(1)}.txt`, sim: 'thrust_motion', a: ['--kinds=cut,tap', '--seeds=1', `--gap=${m.toFixed(1)}`], seeds: ['reach', 1, 1], t: 6 })),
  ...['longsword', 'rapier', 'zweihander', 'uchigatana'].flatMap((w) => [{ g: 'speed', f: `sp/${w}.jsonl`, probe: 'speed_table', a: ['{root}', w, 'all', 6], t: 51 }, { g: 'stop', f: `stp/${w}.jsonl`, probe: 'stop_table', a: ['{root}', w, 'fwd,back,tire1,tire2,plate', 6], t: 30 }]),
  ...[['ls5', 'longsword', { P5: '1' }], ['lsd', 'longsword'], ['rap', 'rapier'], ['zw', 'zweihander'], ['uch', 'uchigatana']].flatMap(([f, w, env]) => seq(1, 12, 16).map((s) => cells(f, f, w, s, 16, env, 4))),
  ...[...seq(7001, 20, 50), ...seq(8601, 4, 50)].map((s) => cells('mix', 'mix', 'x', s, 48, { MIX: '1' }, 3)),
  ...FW.flatMap((w) => SCR.map(([f, a, more, near]) => act('scr', `scr/${f}_aid_${w}.txt`, w, a, 576, 8, more, near, 5))),
  ...['longsword', 'zweihander'].map((w) => tap('scr', `scr/wt_aid_${w}_2.9.txt`, w, 2.9, 576, 8)),
  ...['3.0', 3.3, 3.5, 3.7, '4.0', 4.5].map((d) => tap('scr', `scr/wt_aid_rapier_${d}.txt`, 'rapier', d, 576, 8)),
  ...['fight', 'walk', 'walkstop', 'back', 'school'].flatMap((s) => [hon('hontable', s, s), hon('hontable', `${s}_tire`, s, null, 'STAMINA.max=-5')]),
  ...seq(101, 16).map((s) => hon('hon16', `f16_${s}`, 'fight', s)),
  ...WALK4.map(([s, w]) => ({ g: 'push', f: `pr/push_${w}.txt`, probe: 'push', a: ['{root}', s, w], seeds: ['push', 1, 6], t: 25 })),
  ...seq(1, 8).map((s) => ({ g: 'bot', f: `bot/p4_${s}.jsonl`, sim: 'cut_parity', a: ['run', `--seeds=${s}`, '--json={out}'], out: true, env: { SB_FOE_PROF: '4' }, seeds: ['bot', s, s], t: 55 })),
  ...[2, 5, 6].flatMap((p) => seq(1, 8).map((s) => ({ g: `bot${p}`, f: `bot/p${p}_${s}.jsonl`, sim: 'cut_parity', a: ['run', `--seeds=${s}`, '--json={out}'], out: true, env: { SB_FOE_PROF: String(p) }, seeds: ['bot', s, s], t: 62 }))),
  ...[1, 2, 3, 4].map((i) => ({ g: 'cn26', f: `bal/cn26_${i}.json`, sim: 'prof_gap_measure', a: ['--schools=chinese', '--pairs=2:6', '--seeds=13-120', `--shard=${i}/4`, '--json={out}'], out: true, seeds: ['gap', 13, 120], t: 700 })),
  { g: 'suite', f: 'gate/suite.txt', sh: 'npm test', last: true, t: 460 },
  { g: 'gate', f: 'gate/got.txt', sh: 'bash tools/gate/measure.sh', last: true, t: 700 },
];

/** 지켜보는 줄 — 따로 부름. 판정 · 차례에 안 들어간다 */
const shard4 = [1, 2, 3, 4];
const watch = [
  ...[2, 4, 6].flatMap((p) => seq(1, 4, 3).map((s) => ({ g: `ring${p}`, f: `bal/ring_p${p}_${s}.json`, sim: 'ai_ring_measure', a: [`--prof=${p}`, `--seeds=${s}-${s + 2}`, '--json={out}'], out: true, seeds: ['ring', s, s + 2], t: 600 }))),
  ...shard4.map((i) => ({ g: 'gap', f: `bal/gap_${i}.json`, sim: 'prof_gap_measure', a: ['--pairs=2:4,4:6,2:6', '--seeds=1-12', `--shard=${i}/4`, '--json={out}'], out: true, seeds: ['gap', 1, 12], t: 1000 })),
  { g: 'bind', f: 'bind/1.txt', sim: 'bind_on_measure', a: ['ai', '--pairs=longsword:longsword,rapier:rapier,zweihander:zweihander', '--seeds=1-8', '--dur=40'], seeds: ['bind', 1, 8], t: 125 },
  ...seq(1, 2).map((s) => ({ g: 'leth', f: `leth/${s}.json`, sim: 'lethality_study', a: ['run', '--prof=4', `--seeds=${s}`, '--json={out}'], out: true, seeds: ['leth', s, s], t: 107 })),
  { g: 'shake', f: 'pr/shake.txt', sim: 'steady_check', a: ['shake', '--who=de,jp', '--kinds=push-chest', '--push=80,120,160,200'], t: 34 },
];
export const JOBS = { fast, full, watch };

// ── 줄 ───────────────────────────────────────────────────────────────────────
//  { id, sheet 운동|타격|정직|시험, body 사람|AI|각본, name, g 읽는 묶음, read [read.mjs 의 함수, 인자 …], rule 문의 자(없으면 문 아님), goal more|less · unit 과녁, 문 = 덩이 6 의 문 이름 }
const R = (id, sheet, body, name, g, read, o = {}) => ({ id, sheet, body, name, g, read, ...o });
const BOT4 = ['bot2', 'bot', 'bot5', 'bot6'];
const up = { rule: ['up'] }, down = { rule: ['down'] };
export const ROWS = {
  fast: [
    R('falls', '운동', 'AI', '표준 싸움 240 판 넘어짐', 'std', ['falls'], { ...up }),
    R('self', '운동', 'AI', '그중 제풀에', 'std', ['falls', 'self'], { ...up }),
    R('getup', '운동', 'AI', '그중 일어선 직후 주저앉음', 'std', ['falls', 'getupSit'], { ...up }),
    R('zwside', '운동', '각본', '츠바이핸더 걷다 옆 누름 64 판 넘어짐', 'zwside', ['actFalls'], { ...up }),
    ...['uchigatana', 'rapier', 'qinggang'].map((w) => R(`circle_${w}`, '운동', '사람', `상대 곁 옆으로 돌기 96 판 넘어짐 — ${w}`, `circle_${w}`, ['circleFalls'], { rule: ['zero'] })),
    R('circle_v', '운동', '사람', '상대 곁 옆걸음 빠르기 m/s(스틱 끝까지 · 세 무기 좌우 평균)', ['circle_uchigatana', 'circle_rapier', 'circle_qinggang'], ['circleSpeed', '1'], { goal: 'more', unit: 0.05 }),
    R('go1', '운동', '사람', '서서 앞 1 s 간 거리 m(네 무기 평균)', 'push', ['push', '앞1', 0], { goal: 'more', unit: 0.05 }),
    R('drift', '운동', '사람', '톡 밀고(0.35 s) 놓은 뒤 흘러간 거리 m(네 무기 평균)', 'push', ['push', '앞0.35', 1], { rule: ['absup', 0.1] }),
    R('approach', '운동', '사람', '5.6 m 에서 다가가기 s(여섯 무기 평균)', 'feel', ['feel', 'approach'], { goal: 'less', unit: 0.2 }),
    R('flip', '운동', '사람', '뒤집고 0.8 s 뒤 간 거리 m(앞 · 오른 열두 칸 평균)', 'feel', ['feel', 'flip'], { goal: 'more', unit: 0.05 }),
    R('dig1', '운동', '사람', '독일 파고들기 1.0 s 거리 m', 'dig', ['dig'], { goal: 'more', unit: 0.05 }),
    R('slip_walk', '운동', '사람', '앞걸음 미끄럼 mm / 걸음', 'slip_walk', ['slip'], {}),
    R('slip_back', '운동', '사람', '뒷걸음 미끄럼 mm / 걸음', 'slip_back', ['slip'], {}),
    R('reach_cut', '타격', '사람', '몸에 닿은 베기 / 35 획', 'reach', ['reachHit', 'cut'], { ...down }),
    R('reach_tap', '타격', '사람', '몸에 닿은 탭 / 35 획', 'reach', ['reachHit', 'tap'], { ...down }),
    R('far_cut', '타격', '사람', '베기가 닿는 가장 먼 거리 m(다섯 유파 평균)', 'reach', ['reachFar', 'cut'], { goal: 'more', unit: 0.1 }),
    R('far_tap', '타격', '사람', '탭이 닿는 가장 먼 거리 m(다섯 유파 평균)', 'reach', ['reachFar', 'tap'], { goal: 'more', unit: 0.1 }),
    R('sidetap', '타격', '사람', '옆걸음 뒤 탭이 0.3 s 넘게 머문 장면 / 144', 'sidetap', ['sidetapHold'], { ...up }),
    R('bot_fall', '운동', '사람 봇', '봇이 넘어진 횟수(판마다 · AI 숙련 4 · 44 판)', 'bot', ['bot', 'falls'], {}),
    R('bot_win', '타격', '사람 봇', '봇 점수 %(이김 + 비김 ½)', 'bot', ['bot', 'score'], {}),
    R('bot_sev', '타격', '사람 봇', '봇이 준 · 받은 심각도(판마다)', 'bot', ['bot', 'sev'], {}),
    R('shake', '타격', '선 몸', '가슴 밀침에 넘어짐 / 8 (독일 120 · 160 / 일본 120 · 160 N·s)', 'shake', ['shake'], {}),
    R('stagger', '타격', 'AI', '휘청임(판마다 · 거울 12 판)', 'bind', ['bind', 'staggers'], {}),
    R('bindT', '타격', 'AI', '칼이 붙어 있던 시간 s(판마다)', 'bind', ['bind', 'touch'], {}),
    R('leth_draw', '타격', 'AI', '60 s 에 안 끝난 판 / 40', 'leth', ['leth', 'draws'], {}),
    R('leth_t', '타격', 'AI', '끝난 판의 끝 시각 가운데 s', 'leth', ['leth', 'median'], {}),
    R('press', '타격', 'AI', '누르기 수(긴칼 숙련 5 끼리 48 판)', 'ls5', ['cell', 'press'], {}),
    R('uch_f', '운동', 'AI', '우치가타나끼리 64 판 넘어짐', 'uch', ['cell', 'falls'], { ...up }),
    R('uch_s', '운동', 'AI', '그중 제풀에', 'uch', ['cell', 'fallsSelf'], { ...up }),
    R('honwalk', '정직', '사람', '밖 힘 몫 %(걷기 · 걷다 서기 가운데 큰 것)', 'honwalk', ['honMax'], { rule: ['absup', 0.5] }),
  ],
  full: [
    R('가1', '운동', 'AI', '표준 1152 판 넘어짐', 'std', ['falls'], { ...up }),
    R('가2', '운동', 'AI', '그중 제풀에', 'std', ['falls', 'self'], { ...up, goal: 'less', aim: 156 }),
    R('가3', '운동', 'AI', '그중 남 탓(맞고도 안 넘어지는 몸이 되지 않게 두 쪽 다 봄)', 'std', ['falls', 'other'], { rule: ['both'] }),
    ...FW.flatMap((w) => [R(`나_${w}`, '운동', 'AI', `넘어짐 — ${w}`, 'std', ['falls', 'all', w], { ...up }), R(`나2_${w}`, '운동', 'AI', `제풀에 — ${w}`, 'std', ['falls', 'self', w], { ...up })]),
    R('다1', '운동', 'AI', '츠바이핸더끼리 192 판 제풀에', 'zw', ['cell', 'fallsSelf'], { ...up }),
    R('다2', '운동', 'AI', '표준에서 일어선 직후 주저앉음', 'std', ['falls', 'getupSit'], { ...up }),
    R('라1', '운동', 'AI', '우치가타나끼리 192 판 넘어짐', 'uch', ['cell', 'falls'], { ...up }),
    R('라2', '운동', 'AI', '그중 제풀에', 'uch', ['cell', 'fallsSelf'], { ...up, goal: 'less', aim: 179 }),
    R('봇1', '운동', '사람 봇', '봇이 넘어진 횟수(상대 숙련 2 · 4 · 5 · 6 · 352 판)', BOT4, ['bot', 'fallsN'], { ...up, goal: 'less', aim: 141 }),
    R('봇2', '타격', '사람 봇', '봇 점수 %(352 판)', BOT4, ['bot', 'score'], { rule: ['se2down', 352, '봇sd'] }),
    R('봇sd', '타격', '사람 봇', '그 판 점수의 흩어짐 sd', BOT4, ['bot', 'sd'], {}),
    R('동1', '타격', 'AI', '동방 거울 2:6 — 높은 쪽 점수 %(432 판)', 'cn26', ['gapShare'], { rule: ['absdown', 5] }),
    R('동2', '타격', 'AI', '그중 높은 쪽이 목으로 진 판', 'cn26', ['gapNeck'], { ...up }),
    ...FW.flatMap((w) => [R(`마1_${w}`, '타격', 'AI', `결투 1728 판에서 죽인 수 — ${w}`, 'duel', ['duel', 'kills', w], { rule: ['pct', 0.2] }), R(`마2_${w}`, '타격', 'AI', `죽은 수 — ${w}`, 'duel', ['duel', 'deaths', w], { rule: ['pct', 0.2] }), R(`마3_${w}`, '운동', 'AI', `결투에서 넘어짐 — ${w}`, 'duel', ['duel', 'downs', w], { ...up })]),
    R('바1', '운동', 'AI', '지친 몸 192 판 넘어짐', 'tired1', ['falls'], { ...up }),
    R('바2', '운동', 'AI', '크게 지친 몸 192 판 넘어짐', 'tired2', ['falls'], { ...up }),
    R('사', '운동', '각본', '츠바이핸더 걷다 옆 누름 256 판 넘어짐', 'zwside', ['actFalls'], { ...up }),
    R('아1', '운동', '각본', '레이피어 뛰기 64 판 넘어짐', 'runwalk', ['actFalls'], { ...up }),
    R('아2', '운동', '각본', '레이피어 뛰다 서기 64 판 넘어짐', 'runstop', ['actFalls'], { ...up }),
    ...['uchigatana', 'monohoshizao', 'rapier', 'qinggang'].map((w) => R(`자_${w}`, '운동', '사람', `상대 곁 옆으로 돌기 96 판 넘어짐 — ${w}`, `circle_${w}`, ['circleFalls'], { rule: ['zero'] })),
    R('차1', '타격', '사람', '상대 앞 탭 576 판에서 상처 낸 탭', 'tap', ['tap', 'hurt'], { ...down }),
    R('차2', '타격', '사람', '그 세기 합', 'tap', ['tap', 'sev'], { rule: ['pctdown', 0.1] }),
    R('카', '타격', '사람', '옆걸음 뒤 탭이 0.3 s 넘게 머문 장면 / 144', 'sidetap', ['sidetapHold'], { ...up }),
    R('타', '운동', '각본', '마주 걸어 들어가기 280 판에서 끝내 못 붙은 판', 'approach', ['approachMiss'], { ...up }),
    R('파', '타격', 'AI', '누르기 수(긴칼 숙련 5 끼리 192 판)', 'ls5', ['cell', 'press'], { ...down }),
    ...['fwd', 'back'].flatMap((d) => [...FW, 'uchigatana'].map((w) => R(`하_${d}_${w}`, '운동', '각본', `걷는 끝 빠르기 m/s — ${d === 'fwd' ? '앞' : '뒤'} · ${w}`, 'speed', ['speed', d, w], { rule: ['abs', 0.05] }))),
    R('하0', '운동', '각본', '빠르기 표 240 판 넘어짐', 'speed', ['speedFalls'], { rule: ['zero'] }),
    R('거', '정직', 'AI', '관문 장면의 밖 힘 몫 %', 'gate', ['gate', 'hon_share'], { rule: ['absup', 0] }),
    ...['cut', 'tap'].flatMap((k) => [R(`더_${k}`, '타격', '사람', `몸에 닿은 ${k === 'cut' ? '베기' : '탭'} / 65 획`, 'reach', ['reachHit', k], { ...down }), ...['german:longsword', 'italian:rapier', 'iberian:zweihander', 'japanese:uchigatana', 'chinese:hwando'].map((s) => R(`더_${k}_${s.split(':')[0]}`, '타격', '사람', `${k === 'cut' ? '베기가' : '탭이'} 닿는 가장 먼 거리 m — ${s}`, 'reach', ['reachFar', k, s], { rule: ['absdown', 0.2] }))]),
    ...['cut', 'tap'].map((k) => R(`더v_${k}`, '타격', '사람', `칼끝 가장 빠름 m/s — ${k === 'cut' ? '베기' : '탭'}(65 획 평균)`, 'reach', ['reachTip', k], { rule: ['pctdown', 0.05] })),
    R('러1', '타격', 'AI', '결투 1728 판에서 죽음이 난 판', 'duel', ['duel', 'fatal'], { rule: ['both'] }),
    R('러2', '타격', 'AI', '첫 죽음까지 가운데 s', 'duel', ['duel', 'firstDeath'], { rule: ['abs', 2] }),
    R('러3', '타격', 'AI', '결투의 상처 세기 합', 'duel', ['duel', 'sev'], { rule: ['pct', 0.1] }),
    R('너1', '시험', '', '새로 깨진 시험', 'suite', ['suite', 'fresh'], { rule: ['zero'] }),
    R('너2', '시험', '', 'corr', 'gate', ['gate', 'corr'], { rule: ['same'] }), R('너3', '시험', '', 'smoke', 'gate', ['gate', 'smoke'], { rule: ['same'] }),
    R('너4', '시험', '', '빌드', 'gate', ['gate', 'build'], { rule: ['zero'] }), R('너5', '시험', '', '이름 검사', 'gate', ['gate', 'namepolicy'], { rule: ['zero'] }),
    R('keys', '시험', '', '관문 열쇠(지문)', 'gate', ['gateKeys'], {}),
    ...['lsd', 'rap', 'mix'].flatMap((k) => [R(`${k}_f`, '운동', 'AI', `칸 ${k} 넘어짐`, k, ['cell', 'falls'], {}), R(`${k}_s`, '운동', 'AI', `칸 ${k} 제풀에`, k, ['cell', 'fallsSelf'], {}), R(`${k}_d`, '타격', 'AI', `칸 ${k} 죽음`, k, ['cell', 'deaths'], {})]),
    R('close', '타격', 'AI', '붙은 시간 몫 %(긴칼 숙련 5 끼리)', 'ls5', ['cellShare'], {}),
    R('scr', '운동', '각본', '동작 59 가지 × 8 판 넘어짐', 'scr', ['actFalls'], {}),
    R('stop_t', '운동', '각본', '앞걸음에서 놓고 서는 때 s(세 무기 평균)', 'stop', ['stop', 'fwd'], {}),
    R('hon16', '정직', 'AI', '밖 힘 몫 %(싸움 16 씨앗 평균)', 'hon16', ['honMean'], {}),
    R('hontable', '정직', '사람', '밖 힘 몫 %(장면 다섯 × 성한 · 지친 몸 평균)', 'hontable', ['honMean'], {}),
    R('go1', '운동', '사람', '서서 앞 1 s 간 거리 m(네 무기 평균)', 'push', ['push', '앞1', 0], { rule: ['absdown', 0.05] }),
    R('drift', '운동', '사람', '톡 밀고(0.35 s) 놓은 뒤 흘러간 거리 m(네 무기 평균)', 'push', ['push', '앞0.35', 1], { rule: ['absup', 0.1] }),
    R('bot_fall', '운동', '사람 봇', '봇이 넘어진 횟수(판마다 · AI 숙련 4 · 88 판)', 'bot', ['bot', 'falls'], {}),
    R('bot_win', '타격', '사람 봇', '봇 점수 %(이김 + 비김 ½)', 'bot', ['bot', 'score'], {}),
    R('bot_sev', '타격', '사람 봇', '봇이 준 · 받은 심각도(판마다)', 'bot', ['bot', 'sev'], {}),
  ],
  watch: [
    ...[2, 4, 6].map((p) => R(`ring${p}`, '타격', 'AI', `유파 고리 · 숙련 ${p} — 유파마다 점수 %`, `ring${p}`, ['ring'], {})),
    R('gap', '타격', 'AI', '숙련 격차 — 높은 쪽 점수 %(2:4 · 4:6 · 2:6)', 'gap', ['gap'], {}),
    R('stagger', '타격', 'AI', '휘청임(판마다 · 거울 24 판)', 'bind', ['bind', 'staggers'], {}),
    R('bindT', '타격', 'AI', '칼이 붙어 있던 시간 s(판마다)', 'bind', ['bind', 'touch'], {}),
    R('leth_draw', '타격', 'AI', '60 s 에 안 끝난 판 / 40', 'leth', ['leth', 'draws'], {}),
    R('leth_t', '타격', 'AI', '끝난 판의 끝 시각 가운데 s', 'leth', ['leth', 'median'], {}),
    R('shake', '타격', '선 몸', '가슴 밀침에 넘어짐 / 8 (독일 80 ~ 200 / 일본 80 ~ 200 N·s)', 'shake', ['shake'], {}),
  ],
};
