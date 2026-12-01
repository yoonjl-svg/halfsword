# r62 ④ 꾸린 것 다시 보기 — 찌르기 약화 배율 0.8 · 맞받아 +30 % 없앰

새 본판 나무 `$S/r62/chk/tree`(origin/main 33a278f8 + `mul.patch`, git apply 깨끗) · 바탕 `$S/r62/chk/base`.

| 주장 | 판정 | 근거 |
|---|---|---|
| M1 바뀐 것은 정한 것뿐 | 섬 | src 바뀜 넷(combat · config · dig_proto · italian_outbox)뿐. inqMul 0.5 · 리솔루토 0.5 · 비기 · 칼 우위 · 날 닿음 그대로 · 새 스위치나 갈래 없음 · itThrust 부르는 곳은 combat.js 한 곳 [읽은] |
| 남은 되돌림 길(physK · physE)이 돎 | 섬 | inqMul · risolutoHitMul 시험 다섯 파일: it_outbox 8/8 · it_tone 7/7 · italian_risoluto 2/2 통과, riso_reach ③ · wrist_audit ② 는 바탕에서도 깨지고 목록에 있음 [잰]. physK 를 1 로 고친 사본에서 it_outbox '1 판정 자리' 가 깨짐 → 그 길을 정말 봄 [잰] |
| 고친 시험이 '배율 없음'을 정말 봄 | 섬 | src 만 바탕으로 되돌린(0.8 · 0.3 되살린) 사본에서 it_outbox 넷 · it_tone 하나 깨짐 [잰]. 건너뛰기 없음 [읽은] |
| test_known 끝 줄 | 섬 | 실패 35 · 목록 35 · 새로 깨짐 0 · 새로 고쳐짐 0 [잰] |
| 목록에서 뺀 두 줄은 이 변경이 고친 것 | 섬 | 바탕: cavazione_tap ① 깨짐 · thrust_stuck ② 깨짐 / 고친 쪽: 10/10 · 2/2 [잰]. 바탕에서 thrustMul 1 · stop 0 만 바꾼 사본에서 cavazione_tap ① 통과 → 까닭이 0.8 이 맞음 [잰] |
| M2 탭 수가 같은 쪽 | 섬 | 다른 씨앗 8001-8120(레이피어 · 사람 이탈리아): 맞음 49 → 52 · 상처 39 → 42 · 세기 합 11.39 → 17.14 (1.50 배) · 바탕에만 맞은 줄 0 · 판정 배율 바탕 0.8/1 → 1 뿐 [잰] |
| 맞받아 찌르기 판정 배율 1.0 | 섬 | AI 레이피어 대 AI 장검 씨앗 8001-8006, 걸어 들어오는 상대를 찌른 것: 바탕 보통 1.04 · 비껴서며 0.65 → 고친 쪽 보통 · 칼끝 돌려 빼기 · 비기 모두 1 · 비껴서며 0.5 [잰] |
| 이름 규칙 위반 0 | 섬 | name_policy '위반 0' [잰] |
| M2 '200 줄 r56 과 글자까지 같음' · M3 넘어짐 · 관문 일곱 | 못 가림 | 다시 돌리지 않음(이번 일에 없음) |

## 낡은 글 (고칠 것은 아님 — 걸리는 것)
- `src/skill_tree_data.js` 57 줄 I12: 주석에 'config IT_OUTBOX.stop' (없는 칸) · 화면 글 '피해가 증가한다' — 꾸린 쪽 걸리는 것 1 과 같음. 칸 처리는 사장님 결정이니 그때 같이 고침 [읽은].
- `docs/strike/owner_defaults_table.md` 3802 · 3805 · 3817 · 4577 등은 0.8 · 맞박자를 지금 값처럼 적음. 이 표는 11/21 뒤로 새 줄이 없어 꼭 적어야 하는 규칙은 못 찾음 — 12/01 결정 한 줄을 더하면 좋음 [읽은].
- 재기 도구 it_outbox.mjs · thrust_stuck.mjs · it_tone_measure.mjs · ai_plan_measure.mjs 가 없는 칸(thrustMul · stop · stopHits)을 덮거나 읽음 — 깨지지는 않고 0 으로 셈 [읽은].
- 시험 '1 찌르기 배율 없음' 의 AI 쪽은 aiCtl 을 늘 같은 꼴로 두어 여섯 갈래가 모두 'ai' 하나로 읽힘 — AI 비껴서며 찌르기는 it_tone 이 봄. 작은 일 [읽은].
- 메모 pack.md · 바뀐 주석에 0.8 · +30 % 를 지금 값처럼 적은 곳 없음 [읽은].

## 한 줄 결론
**된다** — 본판에 보내도 된다. 고칠 것 없음. 커밋 글에 목록 두 줄을 뺀 까닭을 적을 것, 9701-9740 다시 재기는 선임 몫으로 남음.

다시 돌리기: `cd $S/r62/chk/tree && node tools/sim/test_known.mjs` · F1 `node $S/r62/tools/f1.mjs --root=. --seeds=8001-8120 --json=…`(wb_measure.mjs 사본 넣음) · `node $S/r62/tools/stop_probe.mjs --root=. --seeds=8001-8006` · 결과 `$S/r62/chk/out/`.
