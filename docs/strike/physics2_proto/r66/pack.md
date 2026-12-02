# 이탈리아 찌르기 약화 배율 0.8 만 없앰 — 본판 요청 꾸림 (r66 · 12/02)

바탕 = 본판 ea1bada2 · 고친 칸 `$S/r66/repo` · 값만 바꾼 칸 `$S/r66/one`(config 의 0.8 → 1 한 줄) · 깨끗한 칸 `$S/r66/clean` · 결과 `$S/r66/out/` · 패치 `mul08.patch`(이 폴더 · 색인에 올린 채 `$S/r66/g` · 커밋 안 함).

| 줄 | 값 | 판정 |
|---|---|---|
| N1 바뀌는 것이 0.8 뿐 | 걸어 들어오는 상대를 찌른 보통 찌르기 × 1.3 · 그 밖 보통 찌르기 × 1 · 비껴서며 찌르기 0.5 / 맞박자 0.65 · 칸 I12 를 끈 사람은 걸어 들어와도 × 1 · AI 는 늘 · 리솔루토 0.5 는 세 칸 같은 값 [잰] · 칼 우위 · physK 길은 손대지 않음 [읽은] | 섬 |
| N2 고친 나무 = 값만 1 인 나무 | 탭 200 줄 JSON 글자까지 같음 · AI 싸움 24 판 넘어짐 줄(txt · json) 글자까지 같음 [잰] | 섬 |
| N3 곁탈 없음 | `# 아는 깨짐 대조: 실패 35 · 목록 35 · 새로 깨짐 0 · 새로 고쳐짐 0` · 이름 규칙 '위반 0' [잰] · 켜고 끄는 값 새로 없음(config 는 한 칸이 줄기만) [읽은] | 섬 |

## 잰 값
- N1 AI 레이피어 대 AI 장검 · 씨앗 101-104 (`stop_probe` · 이탈리아가 낸 찌른 상처 12): 걸어옴 보통 × 1.3 넷(AI 찌르기 3 · 빼서 찌르기 1) · 그 밖 보통 × 1 셋 · 비껴서며 걸어옴 × 0.65 둘 · 그 밖 × 0.5 셋. 본판은 1.04 · 0.8 · 0.65 · 0.5.
- N1 사람 레이피어(서서 탭) 대 걸어 들어오는 AI 장검 · 씨앗 101-108 (`i12_probe` · 판정마다): 칸을 모두 연 몸 = 서 있는 상대 × 1 (59) · 걸어옴 × 1.3 (22) / 칸 I12 만 끈 몸 = 걸어옴에도 × 1 (17) · 1.3 은 0 번 / 몫 없는 몸 = 연 몸과 같음. 본판은 연 몸 0.8 (50) · 1.04 (13) / 끈 몸 0.8 (57).
- N1 리솔루토 (`riso_probe` · 지어낸 같은 맞음 8 m/s): 판정 에너지 39.51 = 79.02 × 0.5 · physE 79.02 · 걸어 들어와도 같음 — 본판 · 두 칸 모두 같은 값. 보통 찌르기 같은 맞음은 본판 63.22(physE 79.02) → 79.02(physE 없음) · 걸어옴 82.18 → 102.73.
- N2 탭 (`f1` 씨앗 1-200): 두 칸 md5 88173c6a 로 같음 · 맞음 83 줄 · 상처 67 · 세기 합 20.90 (본판 75 · 59 · 13.16).
- N2 넘어짐 (`fall_context --fights=24 --offset=0`): 두 칸 txt md5 ce12a882 · json 8a9fe070 으로 같음 · 넘어짐 28 · 스스로 8 (본판 29 · 9). `stop_probe` · `i12_probe` · `riso_probe` 출력도 두 칸이 글자까지 같음.
- N3 `test_known`: 시험 983 · 통과 948 · 실패 35 · 끝 코드 0. 이름 규칙은 칸에 .git 이 없어 못 돎(git ls-files 를 씀) → 색인에 올린 사본 `$S/r66/g` 에서 돌려 '위반 0'. 저장소에서도 '위반 0' — 다만 이 폴더의 새 두 파일은 색인 밖이라 검사기가 안 봄 → 같은 낱말 목록으로 따로 훑어 걸림 0.

## 바뀐 파일 (+ / −) — `git diff --cached --stat`: 8 파일 · +159 / −95
src/combat.js 4/4 (주석만) · src/config.js 1/3 · src/italian_outbox.js 12/13 · tools/sim/it_outbox.mjs 18/22 · it_outbox.test.mjs 80/12 · it_tone.test.mjs 8/1 · known_failing.tsv 0/2 · thrust_stuck.test.mjs 36/38. 패치는 본판과 physics-2 머리(c199f324)에 `git apply --check` 깨끗 · 얹은 나무 = 고친 칸 [잰]. node_modules · 임시 파일 없음.

## 지운 것 · 둔 것
- 지움: config `IT_OUTBOX.thrustMul` · `itThrust` 가 그 값을 읽던 곳(보통 찌르기는 이제 상수 1) · 재기 칸 `thrustHits`(약해진 찌르기 맞음 셈 — 판정엔 안 쓰임).
- 둠(본판 그대로): `IT_OUTBOX.stop` 0.3 · `foeWalkingIn` · 몫 열쇠 `itTempo` 문 · 재기 칸 `stopHits` · `inqMul` 0.5 · 칼 우위 · physK · physE · 기술 칸 I12 와 화면 글.
- `itThrust` 가 돌려주는 꼴은 값만 1 인 나무와 같게 둠: 보통 찌르기는 맞박자일 때만 객체(k 1.3), 아니면 null → 맞음 기록 `itThrust` 칸과 `itOnStrike` 의 갈래 다시 읽기가 그 나무와 같음 [읽은 · N2 로 잰].
- `thrustHits` 를 읽던 곳: 시험 한 줄(it_outbox '3 칼 우위')은 '칸이 없음'으로 고침 · 도구 둘(it_outbox.mjs · it_tone_measure.mjs)은 `?? 0` 으로 읽어 깨지지 않아 그대로 둠(새로 돌리면 0 · 옛 기록을 모을 때만 값) · 화면에서 읽는 곳은 없음 [읽은].
- 고친 주석: italian_outbox.js 머리글(1 은 없앰 · 맞박자 셈 1.3 · 0.65 로 — 앞 글의 '비껴서며 찌르기 = 1 × (1 + stop)'도 틀려 있었음) · `itThrust` 설명 · config 머리 줄(없는 beat · on 도 뺌) · combat.js 세 곳.

## 고친 시험과 까닭
- it_outbox '기본값': 0.8 단언 → 그 칸이 config 에 없음을 단언(맞박자 0.3 · 칼 우위 · I12 단언은 그대로).
- it_outbox '1 찌르기 배율 = 판정 에너지 자리'(에너지 × 0.8 을 못박음) → 둘로: '1 · 2 찌르기 판정 배율'(다섯 갈래 서 있음 = null · 걸어옴 = 1.3 · 비껴서며 0.5 / 0.65 · 비기 · 베기 · 다른 유파 = null · 걸어 들어옴 조건 다섯 · I12 켬 · 끔 · AI 세 갈래) · '판정 자리'(같은 맞음에서 맞박자 = 에너지 × 1.3 · physE 없음 / 비껴서며 = × 0.5 · physE = 배율 전 에너지). 본판에는 맞박자를 직접 보는 시험이 없었음 — 이번에 생김.
- it_outbox '3 칼 우위': `thrustHits 1` → 탭 찌르기 배율 null · 셈 칸 없음 · 맞박자 맞음은 `stopHits 1`.
- it_tone '비껴서며 찌르기 배율': 이름의 'thrustMul 그대로' → 다른 찌르기는 이 배율을 안 받음, 그 단언(0.65 · 1.3 · null)을 더함.
- thrust_stuck '약화 배율(0.8) 찌르기는 physE …': 지킬 0.8 이 없어지고 본판에서도 깨져 있던 시험(목록 '가름 전') → 남은 약화 배율(비껴서며 찌르기 0.5)의 strike 길 시험으로 바꿈: 판정 문턱 · 박힘을 physE 로 셈(4 m/s 는 판정 에너지 5.5 < 문턱 6 이어도 판정이 남 · 8 m/s 는 39.5 ≤ 45 여도 안 박힘). 쓰는 곳이 없어진 장면 함수 tapScene 은 지움.
- 시험이 정말 보는지(사본 `$S/r66/chk/m` 에서 src 만 바꿈) [잰]: 본판 src(0.8) → 여섯 깨짐 · physK 를 1 로 → 둘 · I12 문을 뺌 → 하나 · 맞박자 곱을 뺌 → 셋 · 값만 1 인 src → 칸이 없음을 보는 둘만.

## 목록(known_failing.tsv)에서 뺀 두 줄 — 커밋 글에 적을 까닭
- cavazione_tap '① 내려 찌르기 닿게 (씨앗 1 · 서 있는 상대): 찌른 상처가 남' — 0.8 이 상처를 문턱 밑으로 깎던 것 · 고친 칸과 값만 1 인 칸 모두 10/10 통과 [잰].
- thrust_stuck '약화 배율(0.8) 찌르기는 physE …' — 위처럼 다른 이름의 시험으로 바꿈(새 시험은 통과).

## 재는 도구 tools/sim/it_outbox.mjs
- 고치기 앞: 넘어지지는 않으나 m07 과 m09 판이 같은 판을 냄(씨앗 1-2 · 판 이름만 다름) [잰] — 없는 칸을 덮어써 조용히 × 1 로 돎.
- 가장 작게 고침: 약화 배율 갈래 다섯(m07 · m08 · m09 · all07 · all09)을 지우고 남은 판에서 죽은 열쇠를 뺌 · 머리글 한 줄. 고친 뒤 `ai --presets=fin,stop` 돎 · 지운 판 이름은 오류로 멈춤 · `agg` 는 옛 기록도 그대로 모음 [잰].

## 다시 돌리기 (칸에 `$S/r65/base/tools/sim/wb_measure.mjs` 를 tools/sim 에 베껴 넣고 — 패치에는 없음)
- `node $S/r62/tools/f1.mjs --root=<칸> --seeds=1-200 --json=<out>` · 요약 `node $S/r66/tools/f1sum.mjs <json…>` · 칸 안에서 `node tools/sim/fall_context.mjs --fights=24 --offset=0 --rows --all --mech --json=<out>`
- `node $S/r62/tools/stop_probe.mjs --root=<칸> --seeds=101-104` · `node $S/r66/tools/i12_probe.mjs --root=<칸> --seeds=101-108 --kit=on|off|none` · `node $S/r66/tools/riso_probe.mjs <칸>`
- 칸 안에서 `node tools/sim/test_known.mjs` · `$S/r66/g` 에서 `node tools/text/name_policy.mjs | tail -1`(node_modules 를 잠깐 걸고)
- 패치 만들기: 이 기계에 rsync 가 없어 `$S/r66/g` 를 비우고 tar 로 고친 칸을 옮긴 뒤 `git add -A && git diff --cached`.

## 걸리는 것
- 놀이가 바뀜(뜻한 바): 가까운 레이피어 탭의 세기 합이 1.59 배 [잰]. 선임이 안 본 판(9701-9740)은 규칙대로 돌리지 않음.
- tools/sim/thrust_stuck.mjs 의 판 mul1 · devmul1 은 없는 칸을 1 로 덮어씀 — 이제 main · dev 판과 같은 판(배율이 늘 1)이라 틀린 값은 아니어서 그대로 둠 [읽은]. 이 두 도구는 본판에서도 없는 칸(on · beat · beatHuman 등)을 덮고 있음.
- docs 의 확인표 등은 0.8 을 지금 값처럼 적은 곳이 있을 수 있음 [어림 — 12/01 검사 메모가 짚은 곳] · 플레이어 알림 글(update_notes.js)은 더하지 않음 — 선임이 가름.
