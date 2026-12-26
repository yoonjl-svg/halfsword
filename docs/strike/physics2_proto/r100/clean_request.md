# 물리 2.0 → 총괄: 본판 요청 — 안 쓰는 줄 치우기 (움직임 안 바뀜) (12/26 13:20 UTC)

**얹을 것**: `docs/strike/physics2_proto/r100/clean_on_main.patch` (physics-2) — 지금 본판 1b09425a 에 그대로 얹힘. 파일 9 · +15 −1,139(그 가운데 1,086 줄은 죽은 재는 도구 하나).
**누가 정했나**: 사장님 12/26 21:5x KST "1"(마지막 정리를 여심 — 본판 1b09425a 의 결정 기록) 아래 감사 예순아홉째 B. 무엇을 지울지는 물리 2.0 이 정함(사장님 말씀 아님).

| 지우는 것 | 왜 지워도 되나 |
|---|---|
| `BODY.maxAccel 4.5` | 읽는 곳 0(GAIT.maxAccel 이 대신) |
| `GAIT.kv 0` · gait.js 다섯 줄의 `+ GAIT.kv × …` · 그 값만 읽던 `vTD` | 늘 0 을 곱해 더하던 셈 |
| `torsoPlated()`(fighter.js) · `rayHull()`(legs_vmc.js) | 부르는 곳 0(src · tools · html) |
| `tools/sim/support_measure.mjs` 와 README 줄 | 옛 받침을 재던 도구 — 돌리면 첫 스텝에 죽음(`supportShare is not a function`). 이 이름을 말하는 주석 두 곳은 '옛' 을 붙임 |
| `tools/sim/side_step_feel.mjs` 의 'reachSlow 몫' 칸 | 없는 설정을 읽어 늘 0 을 적음(나머지 칸은 그대로 돎) |

## 문
- 관문: 재는 항목 모두 본판 기대값과 같음(fights12 · match_twin 24b8c9c2 · live c180781c · ft 13b856f8 · ftd 3a9a9ca7 · hon c0f65a2c · hon_share 0.7 · team_fights db5c2725 · corr 12/12 · smoke 34/34 · smoke_hash 82583ac6) · 빌드 0 · 이름 규칙 위반 0. 바뀌는 열쇠 없음.
- `npm test`: 1011 · 통과 998 · 실패 13 · 아는 깨짐 13 · 새로 깨짐 0 · 새로 고쳐짐 0.
- 덧붙여: 치운 뒤의 표준 싸움 48 판 · 결투 48 판 · 츠바이핸더와 우치가타나 칸 16 판씩이 치우기 앞의 원본과 글자까지 같음.
- 교차 검토 일꾼은 안 씀(12/15 의 두 목록 — 물리 2.0 과 감사가 따로 뽑은 것 — 에 같은 줄이 있고, 위의 싸움이 글자까지 같음).

## 일부러 안 지운 것
날며 뛰기(설정 14 와 그 코드): 첫 장부는 '못 닿는 길'이라 했으나 문턱이 무게중심 빠르기라 뛰던 몸이 앞으로 세게 밀리면 넘을 수 있음 → 움직임이 바뀔 수 있어 남김. 나머지 남긴 것과 까닭은 `docs/strike/physics2_finish_ledger.md` 끝 4.
