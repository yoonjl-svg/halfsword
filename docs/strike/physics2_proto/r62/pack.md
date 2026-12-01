# ④ 이탈리아 찌르기 약화 배율 0.8 · 맞받아 +30 % 없앰 — 본판 요청 꾸림 (r62)

| 줄 | 값 | 판정 |
|---|---|---|
| M1 바뀌는 것이 정한 것뿐 | 값 둘과 그 값을 읽던 코드 · 낡은 주석 · 못박은 시험 · 목록 두 줄만. 비껴서며 찌르기 0.5 · 리솔루토 0.5 · 칼 우위 · 날 닿음은 그대로 [읽은] | 섬 |
| M2 수가 다시 나옴 | F1 줄 200: 맞음 80 · 상처 66 · 세기 합 22.83 = r56 '1.0' 칸과 같음, 200 줄 모두 글자까지 같음 [잰] · 맞받아 갈래 배율 1(아래) [잰] | 섬 |
| M3 곁탈 없음 | 시험 대조 새로 깨짐 0 · 새로 고쳐짐 0(실패 35 = 목록 35) · 넘어짐 51 / 바탕 54(차 3 < 23) · 상처 없는 넘어짐 14 / 15(차 1 < 17) · 이름 규칙 위반 0 · 관문 일곱 값 바뀜 없음 [잰] | 섬 |

- 맞받아 찌르기 한 판 값(AI 레이피어 대 AI 장검 · 씨앗 101-104): 바탕 = 걸어 들어오는 상대를 찌른 AI 보통 찌르기 × 1.04 · 비껴서며 찌르기 × 0.65 / 고친 쪽 = 같은 갈래 × 1 (5 번) · 비껴서며 찌르기 × 0.5 [잰]. 코드: `itThrust` 는 비껴서며 찌르기만 × inqMul, 나머지는 null(× 1) [읽은].
- 선임이 볼 판(9701-9740)은 규칙대로 돌리지 않음.

## 바뀐 파일 (+ / −)
src/combat.js 7/7 · src/config.js 2/5 · src/dig_proto.js 1/1 · src/italian_outbox.js 16/47 · tools/sim/it_outbox.test.mjs 34/16 · it_tone.test.mjs 2/2 · known_failing.tsv 0/2 · thrust_stuck.test.mjs 2/47. 패치 `$S/r62/mul.patch` (색인에 올린 채 · 커밋 안 함).

## 지운 것 · 둔 것
- 지움: config `IT_OUTBOX.thrustMul` · `IT_OUTBOX.stop` · `itThrust` 의 보통 찌르기 배율과 맞박자 곱 · 걸어 들어옴 셈 `foeWalkingIn` (맞박자만 썼음) · 재기 칸 `stopHits` · `thrustHits`.
- 둠: 1 보다 작은 배율일 때 물리를 배율 전 에너지로 되돌리는 길(`physK` · `physE`) — 비껴서며 찌르기 0.5 · 리솔루토 0.5 가 여전히 씀 [읽은]. 칼 우위 · `inqMul` · 몫 열쇠 `itTempo` · 칸 I12 그대로.
- 고친 글: combat.js 의 '사람 이탈리아가 아니면 null' 낡은 설명 · 맞박자 1.3 예 · import 주석 / italian_outbox.js 머리글 / config 머리 주석(없는 beat · on 도 뺌) / dig_proto.js '맞박자(+30 %)'.

## 고친 시험
- it_outbox '기본값 …': 0.8 · 0.3 단언 → 두 칸이 config 에 없음을 단언 · 이름도 새 뜻으로.
- it_outbox '1 찌르기 배율 = 판정 에너지 자리' → 둘로: '1 찌르기 배율 없음' (사람 · AI × 여섯 갈래 × 서 있음 · 다가옴 = null, 비껴서며 찌르기만 inqMul) · '1 판정 자리' (같은 맞음에서 탭 = 배율 · physE 없음, 비껴서며 찌르기 = 에너지 × 0.5 · physE = 탭 에너지 — 남은 되돌림 길을 못박음).
- it_outbox '3 칼 우위 …': `thrustHits 1` → 탭 찌르기 배율 null · 재기 칸에 그 셈이 없음.
- it_tone '비껴서며 찌르기 배율 …': '맞박자와 곱(0.5 × 1.3)' → 걸어 들어오는 상대도 0.5 그대로.
- thrust_stuck '약화 배율(0.8) 찌르기는 physE …': 지움(장면 함수와 함께). 까닭: 지킬 0.8 이 없어짐 · 그 장면은 바탕에서도 판정 0 번(목록 '가름 전'의 까닭) [잰] · 남은 되돌림 길은 it_outbox '1 판정 자리'가 봄.

## 목록에서 뺀 줄 (커밋 글에 적을 까닭)
- cavazione_tap '① 내려 찌르기 닿게 (씨앗 1 · 서 있는 상대): 찌른 상처가 남' — 0.8 이 상처를 문턱 밑으로 깎던 것, 배율이 없어져 다시 상처가 남 [잰].
- thrust_stuck '약화 배율(0.8) 찌르기는 physE …' — 시험을 지움(위 까닭).

## 관문 값 (바탕 = origin/main 33a278f8 · 둘 다 돌림)
fights12 27ecb73e · live_battery c36385f6 · finish_thrust 1 --stand e4667e06 · finish_thrust 1 3b97f9d7 · corr_s0 IDENTICAL 12 (끝 줄 걸린 초만 다름) · weapon_smoke 34 OK · honesty --scene=fight a22a2c37 — **모두 같음** [잰]. (지문은 출력 전체의 sha256 앞 8 자 — 결정 기록의 지문과 셈법이 다를 수 있음.)

## 다시 돌리기 (`$S/r62/repo` 에서)
- `node tools/sim/test_known.mjs` · `node tools/text/name_policy.mjs`
- F1: `node $S/r62/tools/f1.mjs --root=. --seeds=<묶음> --json=$S/r62/out/f1_new_<묶음>.json` (wb_measure.mjs 사본 필요 · 색인 밖) · 맞받아: `node $S/r62/tools/stop_probe.mjs --root=. --seeds=101-104`
- 넘어짐: `node tools/sim/fall_context.mjs --fights=24 --offset=0|300 --rows --all --mech --json=…` · 관문: `bash $S/r62/tools/gate.sh <칸> <앞이름>`

## 못 한 것 · 걸리는 것
- 칸 I12 '맞박자 찌르기'(몫 itTempo)가 이제 아무 일도 안 함 — 화면 글 '피해가 증가한다'도 틀린 글. 칸을 없앨지 · 다른 몫을 줄지는 사장님 결정이 필요해 손대지 않음.
- 재기 도구(tools/sim/it_outbox.mjs · thrust_stuck.mjs 의 thrustMul · stop 덮기)는 이제 아무 일도 안 함 — 고치지 않음.
- 9701-9740 다시 재기는 선임 몫.
