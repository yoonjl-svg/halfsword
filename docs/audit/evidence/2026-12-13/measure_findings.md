# 2026-12-13 주간 측정 (본판 262f82ad) — 재기만 함

| 항목 | 지난 감사 값 (12/09 de33a91c) | 이번 값 (12/13 262f82ad) | 판정 |
|---|---|---|---|
| 시험 | 963 / 998 통과 · 깨짐 35 | 975 / 999 통과 · 깨짐 24 | 늘어남 (시험 1개 증가 · 깨짐 11 줄어듦) |
| 아는 깨짐 대조 | 실패 35 · 목록 35 · 새로 깨짐 0 · 새로 고쳐짐 0 | 실패 24 · 목록 24 (tools/sim/known_failing.tsv) · 새로 깨짐 0 · 새로 고쳐짐 0 | 통과 (기대 24 와 같음) |
| 관문 대조 (measure.sh --check) | (12/09 에는 대본 없이 하나씩 쟀음) | GATE OK · 종료 코드 0 | 통과 |
| fights12 | d595f882 | d595f882 (기대 d595f882) | 같음 |
| live | 83f082b4 | 83f082b4 (기대 83f082b4) | 같음 |
| ft (finish_thrust --stand) | 7a04784e | 7a04784e (기대 7a04784e) | 같음 |
| ftd (finish_thrust) | ead7ada0 | ead7ada0 (기대 ead7ada0) | 같음 |
| hon (정직 심판 지문) | 1bb0d893 | 1bb0d893 (기대 1bb0d893) | 같음 |
| hon_share (밖 힘 몫) | 0.2 % | 0.2 (기대 0.2) | 같음 |
| corr | IDENTICAL 12/12 | 12/12 (기대 12/12) | 같음 |
| smoke | 82583ac6 | 34/34 · 지문 82583ac6 (기대 34/34 · 82583ac6) | 같음 |
| match_twin | d595f882 | d595f882 (기대 d595f882) | 같음 (fights12 와도 같음) |
| team_fights | eafa8b82 | eafa8b82 (기대 eafa8b82) | 같음 |
| build · namepolicy | (따로 안 적음) | 0 · 0 (기대 0 · 0) | 통과 |
| 물리 스텝 평균 (step_time 12×15 s) | head 1.007 ms · base 640eaa2c 1.019 ms | head 1.062 ms (1.04 · 1.011 · 1.136) · base de33a91c 1.047 ms (1.051 · 1.068 · 1.021) | head 가 base 보다 +1.5 % — 번 사이 흔들림(1.01 ~ 1.14) 안쪽이라 차이 없다고 봄 |
| 빌드 dist | 502 파일 · 12,110,498 B | 502 파일 · 12,111,099 B | 파일 수 같음 · +601 B |
| 처음 내려받기 | 494 파일 · 10,525,734 B | 494 파일 · 10,526,335 B | 파일 수 같음 · +601 B |
| 저장소 (tracked) | 3,471 파일 · 194,170,671 B | 3,475 파일 · 194,200,045 B | +4 파일 · +29,374 B |
| vendor/rapier3d-compat/ | 50 파일 · 7,904,568 B | 52 파일 · 7,917,168 B | +2 파일 · +12,600 B |
| tools/engine_build/ | 7 파일 · 53,960 B | 7 파일 · 53,960 B | 같음 |

## 이상한 점
- 시험이 12/09 보다 깨짐 11 줄었다(35 → 24). 대조는 새로 깨짐 · 새로 고쳐짐 0 이라, 목록 자체가 그 사이 커밋에서 줄어든 것으로 보임. 어느 시험이 목록에서 빠졌는지는 대조하지 않음(확인 못 함).
- measure.sh 가 안에서 `npm run build` 를 돌리므로 M5 는 따로 빌드하지 않고 그때 만들어진 dist 를 그대로 쟀음. dist 가 +601 B 인 까닭(코드 변화인지)은 확인 못 함. 이번엔 12/09 와 같이 `npm ci` 한 설치본이라 설치본 차이 문제는 없음.
- step_time: head 3번 중 마지막(1.136)이 튀어 평균을 끌어올림. 같은 날 base 와 견주면 차이 없음 수준.
- 시험 출력에 실패 24건의 오류 위치가 나오는데 이는 아는 깨짐 목록과 같은 24건이며 새 문제 아님.
- 새로 깨짐이 없으므로 관문 값 모두 기대값과 같음 — 12/09 에 짚은 team_fights 기대값 없음 문제는 expected.txt 가 생겨 해소됨.

## 쓴 명령 (본판 나무 = 원격 origin/main 의 262f82ad 를 떼어 만든 작업 나무)
- 준비: `git fetch -q origin main` · `git worktree add --detach <본판 나무>/wt_main origin/main` · `git worktree add --detach <본판 나무>/wt_base de33a91c` · wt_main 에서 `nice -n 10 npm ci` (wt_base 는 wt_main 의 node_modules 를 링크)
- M1: wt_main 에서 `nice -n 10 npm test` (= node tools/sim/test_known.mjs)
- M2: wt_main 에서 `nice -n 10 bash tools/gate/measure.sh --check` (안에서 fights12 · live · ft · ftd · hon · corr · smoke · match_twin · team_fights · build · name_policy 를 돌림)
- M4: docs/audit/evidence/2026-11-21/perf/step_time.mjs 의 import 경로만 각 나무로 바꾼 복사본을 `nice -n 10 node step_<나무>.mjs 12 15` 로 head · base 번갈아 3번
- M5: 별도 빌드 없음 — measure.sh 가 만든 dist 와 dist/pwa-build.json 의 파일 수 · 바이트 합
- M6: `git ls-tree -r -l origin/main` 의 파일 수 · 크기 합, 경로 접두로 vendor/rapier3d-compat/ · tools/engine_build/
- 증거 파일: npm_test_262f82ad.txt · gates_262f82ad.txt · step_time_262f82ad.txt · build_262f82ad.txt · repo_size.txt
