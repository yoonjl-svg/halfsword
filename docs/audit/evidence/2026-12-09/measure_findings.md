# 2026-12-09 주간 측정 (본판 de33a91c) — 재기만 함

| 항목 | 지난 감사 값 (11/29 640eaa2c) | 이번 값 | 판정 |
|---|---|---|---|
| 시험 | 945 / 982 통과 · 깨짐 37 | 963 / 998 통과 · 깨짐 35 | 늘어남 (시험 16개 증가 · 깨짐 2 줄어듦) |
| 아는 깨짐 대조 | 목록 37 | 실패 35 · 목록 35 (tools/sim/known_failing.tsv) · 새로 깨짐 0 · 새로 고쳐짐 0 | 통과 |
| fights12 | 41fc5e4d | d595f882 | 기록값(12/05)과 같음 |
| ft (finish_thrust --stand) | d9c41207 | 7a04784e | 기록값과 같음 |
| ftd (finish_thrust) | c05791e8 | ead7ada0 | 기록값과 같음 |
| live_battery | 83f082b4 | 83f082b4 | 같음 |
| weapon_smoke | 82583ac6 | 82583ac6 | 같음 |
| match_twin | 41fc5e4d (fights12 와 같아야 함) | d595f882 (fights12 와 같음) | 같음 |
| corr_s0 | IDENTICAL 12줄 | IDENTICAL 12/12 · 동일성 모두 통과 | 같음 (출력에 초 단위 시간이 들어 해시는 매번 다름) |
| team_fights | 51dd245d | eafa8b82 | 달라짐 — 걸음 고침 뒤 예상된 변화로 보이나 기록된 기대값은 없음. 640eaa2c 로 다시 재면 51dd245d 가 나와 재현은 됨 |
| 정직 심판 (honesty --scene=fight) | 지문 1bb0d893 · 밖 힘 몫 0.2 % | 지문 1bb0d893 · 밖 힘 몫 0.2 % · 일 몫 4.3 % · 선언 도움 스텝 최고 yaw 100 · 기울기 80 | 통과 (exit 0 · 같음) |
| 물리 스텝 평균 (step_time 12×15 s) | 기준 d6ea393c 0.971 → 640eaa2c 1.189 ms | head 1.007 ms · base 640eaa2c 1.019 ms (3번씩 번갈아) | head 는 base 와 차이 없음(-1 %). 단 base 값이 지난번 1.189 보다 15 % 낮음 = 기계 속도 차이 |
| 빌드 dist | 502 파일 · 12,221,548 B | 502 파일 · 12,110,498 B | 파일 수 같음 · -111,050 B |
| 처음 내려받기 | 494 파일 · 10,636,784 B | 494 파일 · 10,525,734 B | 파일 수 같음 · -111,050 B |
| 저장소 (tracked) | 3,407 파일 · 186,032,012 B | 3,471 파일 · 194,170,671 B | +64 파일 · +8,138,659 B |
| vendor/rapier3d-compat/ | (따로 안 적음) | 50 파일 · 7,904,568 B | 늘어난 몫의 거의 전부 (최상위 vendor +7,904,568 B) |
| tools/engine_build/ | (따로 안 적음) | 7 파일 · 53,960 B | — |

## 이상한 점
- 스텝 시간: base(640eaa2c)가 지난번 1.189 ms 인데 이번엔 1.019 ms. 같은 코드가 15 % 빨리 나옴 → 기계 차이. 그래서 지난 값과 직접 견주지 말고 같은 날 head 대 base 만 볼 것. 그 견줌에서는 head 가 더 느려지지 않음. 각 번 사이 흔들림은 0.99 ~ 1.06 ms.
- 처음엔 공유 node_modules(11/21 설치본)를 걸어 빌드하려다 `@supabase/supabase-js` 를 못 찾아 실패. 그 폴더가 package.json 보다 낡았다는 뜻. wt_main 에서 `npm ci` 한 뒤 빌드 성공. 시험(M1)은 낡은 공유 node_modules 로 돌았고 시험 결과엔 영향 없어 보임(통과 963). 기준 나무(wt_base)도 같은 낡은 폴더로 step_time 만 잼.
- 번들 크기: 낡은 node_modules 로 실패 직전 찍힌 main 청크는 3,727.95 kB(지난 감사와 같음), `npm ci` 뒤 성공한 빌드의 가장 큰 청크는 3,616,596 B. 의존 패키지 버전에 따라 번들이 110 KB 가량 달라짐 — 위 dist 감소(-111,050 B)는 코드 변화가 아니라 설치본 차이일 가능성이 큼(확인 못 함: 같은 의존 버전으로 640eaa2c 를 다시 빌드해 견주지 않음).
- 지난 감사 대비 시험 16개 늘고 깨짐 목록이 37 → 35 로 줄었는데, 어느 시험이 고쳐졌는지는 이번에 대조하지 않음(확인 못 함). 대조 결과 새로 깨짐 · 새로 고쳐짐은 0.
- team_fights 해시는 12/05 관문 값 기록(fights12 · ft · ftd · live · hon · 밖 힘 몫 · corr · smoke)에 들어 있지 않아 기대값과 견주지 못함.
- 저장소가 8.1 MB 커진 것은 거의 vendor/rapier3d-compat/ 가 새로 들어온 탓.

## 쓴 명령 (본판 나무 = 원격 origin/main 의 de33a91c 를 떼어 만든 작업 나무)
- 준비: `git fetch -q origin main` · `git worktree add --detach <본판 나무>/wt_main origin/main` · `git worktree add --detach <본판 나무>/wt_base 640eaa2c` · node_modules 는 저장소 것을 링크(빌드 때만 wt_main 에서 `npm ci`)
- M1: `nice -n 10 npm test` (= node tools/sim/test_known.mjs)
- M2: wt_main 에서 `nice -n 10 node tools/sim/fights12.mjs` · `finish_thrust.mjs 1 --stand` · `finish_thrust.mjs 1` · `live_battery.mjs` · `corr_s0.mjs --limits=on,off` · `weapon_smoke.mjs` · `match_twin.mjs` · `team_fights.mjs 6 60 --modes=2v2,3v3,2v1 --jobs=1` ; 값은 stdout 의 sha256 앞 8자 (docs/audit/evidence/2026-11-22-w/tools/gates.sh 와 같음)
- M3: `nice -n 10 node tools/sim/honesty.mjs --scene=fight` (관문 일곱째 값 hon)
- M4: docs/audit/evidence/2026-11-21/perf/step_time.mjs 의 import 경로만 각 나무로 바꾼 복사본을 `nice -n 10 node step_<나무>.mjs 12 15` 로 head · base 번갈아 3번
- M5: `nice -n 10 npm ci && nice -n 10 npm run build` 뒤 dist 파일 수 · 바이트 합과 dist/pwa-build.json
- M6: `git ls-tree -r -l origin/main` 의 파일 수 · 크기 합, 경로 접두로 vendor/rapier3d-compat/ · tools/engine_build/
- 증거 파일: npm_test_de33a91c.txt · gates_de33a91c.txt · referee_fight_de33a91c.txt · step_time_de33a91c.txt · build_de33a91c.txt · repo_size.txt
