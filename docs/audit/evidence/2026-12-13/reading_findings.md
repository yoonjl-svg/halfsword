# 2026-12-13 주간 읽기 (본판 262f82ad) — 감사가 직접 읽고 돌린 것

## 1. 거둔 주장이 본판에 까닭으로 남은 곳

- 명령: `git grep -n '옆으로 밀려' origin/main -- docs/decisions tools/sim`
- 나온 것: `docs/decisions/2026-12.md:15` · `tools/sim/mordschlag.test.mjs:140` (커밋 `262f82ad` 의 글에도 같은 말)
- 거둔 근거: physics-2 `docs/strike/physics2_notes/r55_goals.md` 1241 ~ 1243줄 — 긴칼 대 긴칼 · 붙으려는 몸 48판 · 붙은 동안 옆으로 옮겨진 거리 옛 몸 0.17 m → 본판 0.12 m · 누르기 1.5 s를 채운 수 9 → 9 · 폼멜 16 → 8. 세운 장면은 칼 · 팔이 처음부터 상대 몸에 겹쳐 있었음.
- AI 몫 시험의 장면: `tools/sim/mordschlag.test.mjs` 141줄부터 — `gap: 0.7` 로 세움 · `ai.moveFeet` 를 0으로 · `E.barge = { phase: 'press' }` 를 손으로 걸음.

## 2. 시험 페이지의 바탕과 본판의 차이

- 본판의 고정 커밋: `.github/workflows/deploy.yml` 42줄 `ref: 553127935e8311e2a5f6e6fadc73ede2a7ccafdc`
- `git diff --stat 55312793 origin/main -- src` → `src/gait.js` 7줄 · `src/secret_instant.js` 29줄 (두 파일)
- 걷는 한도 패치가 지금 본판에 붙는가: 패치(physics-2 `55312793` 의 `docs/strike/physics2_proto/r73/cap12_try.patch`)에서 `src/` 몫만 떼어, 본판 나무를 임시 색인에 읽어 들인 뒤(`GIT_INDEX_FILE=<임시> git read-tree origin/main`) `git apply --cached --check` → 종료 코드 0.
- 본판을 품은 physics-2 커밋: `d2da6dd6` (`a988fb0f` 가 본판 `262f82ad` 를 합침).

## 3. 본판 코드가 가리키는데 본판에 없는 길 (N-047 ④)

- 명령: 본판의 `src` · `.github` · `tools/gate` · `tools/pwa` · `vite.config.js` 에서 `(docs|tools)/….(md|mjs|js|sh|json|patch|tsv|txt)` 꼴을 모아(341개) 하나씩 `git cat-file -e origin/main:<길>`.
- 없는 것 11개 가운데 `tools/physics2_page/build.mjs` 는 일부러 physics-2에 둔 것(배포가 그 가지에서 받음)이라 뺌 → 10개 · 가리키는 줄 16줄.

| 길 | 다른 가지 | 본판에서 가리키는 줄 |
|---|---|---|
| `docs/strike/physics2_h1_first_2026-11-24.md` | physics-2에 있음 | 1 |
| `docs/strike/physics2_legs_notes.md` | physics-2에 있음 | 1 |
| `docs/strike/physics2_notes/r28_thrust.md` | physics-2에 있음 | 1 |
| `docs/strike/physics2_notes/r35_ai_tip.md` | physics-2에 있음 | 3 |
| `docs/strike/physics2_notes/r4_balance.md` | physics-2에 있음 | 2 |
| `docs/strike/physics2_notes/r4_run.md` | physics-2에 있음 | 2 |
| `docs/strike/physics2_notes/r5_e2.md` | physics-2에 있음 | 3 |
| `docs/design/kusanagi_20261021/measured.json` | 어디에도 없음 | 1 |
| `tools/audio/slash_draw_candidate.mjs` | 어디에도 없음 | 1 |
| `tools/sim/gilmok_pair_probe.mjs` | 어디에도 없음 | 1 |

## 4. 요청 1 · 2가 본판에 든 꼴

- 요청 1 (`702196df`): 패치(physics-2 `88f9dcd1` 의 `r74/request1_tests.patch`)가 건드리는 파일은 `tools/sim/` 넷(`burst_whiff.test.mjs` · `druid_whip.test.mjs` · `kote_pickup.test.mjs` · `known_failing.tsv`). 굳음 시험은 `BURST_WHIFF.stiff` 1.2 · `drag` 0.6을 그대로 재고 가슴 사이를 1.6 하나에서 1.64 · 1.68 · 1.72 셋으로. 채찍은 씨앗 13 하나에서 13 ~ 18로. 줍기는 "골반이 칼 쪽으로 0.15 m 넘게" 대신 "내디딘 발 0.2 m 넘게 + 무게중심 0.08 m 넘게"(0.85 m에서 시작하는 것 · 손이 칼자루 위 · 칼 순간이동 없음은 그대로).
- 요청 2 (`2ab9bf29` · `e3b8edec`): `src/gait.js` 828줄 `const pl = !f.aiControlled` 는 전부터 있던 줄 · 928 ~ 929줄의 `backBurstDue` 는 930줄의 거는 조건 여섯을 다시 적음 · 1265줄에서 고쳐 딛기 조건에 `!backBurstDue` 하나를 더함. `src/secret_instant.js` 의 `mordClipPlan` 은 사람 · AI를 가르는 줄 없이 앞걸음 크기와 앞 한도를 바꿈(새 설정값 없음).
- 결정 기록 `docs/decisions/2026-12.md` 13줄: 사장님의 12/11 말씀이 원문 그대로이고 "[감사가 정함 · 감사 세션이 전함 · 12/11 하루의 위임]"으로 표시됨. 15줄: 폼멜 앞걸음 한도의 뜻 바뀜에 "확인 전 — 그 한도가 실제로 걸리는 0.3 ~ 0.5 m 장면은 안 잼"이라 적힘.

## 5. 그 밖

- 맞춤 엔진 폴더: `vendor/rapier3d-compat/LICENSE`(전문) · `MODIFICATIONS.md`(윗물 커밋 `0fd32c1c…` · 더한 부름 하나 · 다시 짓는 법은 `tools/engine_build/README.md`). 윗물에 NOTICE 파일은 없다고 적혀 있음(감사는 윗물을 직접 열어 보지 않음).
- 아는 깨짐 목록(24): 되살릴 과녁 18 · 되살릴 과녁(큰 짓기 · 뒤로) 1 · 다시 못박음 5.
- 원격 가지: `git ls-remote --heads origin | wc -l` → 268.
- 사람 쪽 몸을 가리키는 표시가 둘: `aiControlled` 57곳(18 파일) · `humanInput` 25곳(9 파일). 뜻이 조금 다르다(앞은 "AI가 몰지 않음", 뒤는 "사람 입력이 몲") — 이번에는 권고로 올리지 않고 적어만 둠.

## 바로잡음 (12/13 10:40) — 3의 표

위 표의 "10개"는 길이 본판에 있는지만 센 수다. 가리키는 줄을 읽으면 physics-2 글 일곱은 이미 "physics-2 가지의 …"라고 적혀 있고(`src/config.js` 360 · 784줄), `tools/sim/gilmok_pair_probe.mjs` 는 지운 커밋 `84c6a85d` 가 적혀 있다(`src/fighter.js` 3976줄). 설명 없이 가리키던 것은 둘(`tools/audio/slash_draw_candidate.mjs` — `src/slash_draw.js` 2줄 · `docs/design/kusanagi_20261021/measured.json` — `src/weapon_measured.js` 79줄)뿐이다.
