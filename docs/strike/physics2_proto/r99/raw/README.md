# r99/raw — 싸움 묶음의 원본 출력(12/17 · 다음 주에 다시 돌리지 않게 가지에 올려 둠 · 감사 예순넷째 3)

풀기: `mkdir -p $S/r99x && for n in f1 none base c3; do tar -C $S/r99x -xzf docs/strike/physics2_proto/r99/raw/$n.tar.gz; done` — 글 안의 임시 뿌리는 `$S` 로 바꿔 적어 둠.

| 묶음 | 무엇 | 든 것 |
|---|---|---|
| `f1.tar.gz` | ㉮ = 본판 0f97b463 + `r99/foot2_flee_on_main.patch`(발 고침 둘째 후보 + 달아남 제동 · 맞으면 꺼짐 0.2 · 안 쓰는 때 넷) | `cells`(여섯 칸 84 조각) · `std`(표준 싸움 48 · 결투 36) · `scr`(동작 가름 59) · `act`(달라진 동작 64 판 9) · `suite_f1.txt` · `gate_f1.txt` · `hon_f1.txt` · `perf`(스텝 시간 — `tools/sim/team_perf.mjs 4 30 --only=perf --counts=2` · c3t = 발 고침만 · f1t = + 제동 · f1t_v0 = 제동 줄을 안 탐 · f1t_v1e-12 = 제동 셈은 타고 힘은 0 에 가까움) |
| `none.tar.gz` | 같은 제동에서 '안 쓰는 때'가 하나도 없던 처음 정식 꼴(시험 하나가 깨진 꼴) | `cells` 다섯 칸 72 조각(우치가타나 칸 없음) |
| `base.tar.gz` | 본판 0f97b463 | `cells` · `std` · `scr` · `act` · `hon_m.txt` |
| `c3.tar.gz` | 본판 + `r99/foot2_on_main.patch`(발 고침 둘째 후보만 — 12/18 본판 요청한 꼴) | `cells` · `std` · `scr` · `act` · `suite_c3.txt` · `gate_c3.txt` · `hon_c3.txt` |

모으는 대본: `bash docs/strike/physics2_proto/r97/fight_sum.sh <바탕 폴더> <후보 폴더> <임시 폴더> <이름> "<머리글>"` · `r98/duel_len.py` · `r98/cells_over.py` · `r99/scr_cmp.py` · `r99/wt_cmp.py`. 모은 출력: `r99/fight2_values.txt`(c3) · `r99/fight3_values.txt`(㉮). `r99/fight4_values.txt`(본판 + 제동 — ㉯)는 감사 예순둘째 2 가 버린 바탕이라 원본을 올리지 않음.

`f5.tar.gz`(12/26) — 본판 cf87c6de + `r99/flee2_on_main.patch`(마지막 꼴 · 안 쓰는 때 둘): `cells` · `std` · `scr` · `act` · `hit`(세게 맞은 몸 — b 본판 · fin 마지막 꼴) · `perf` · `suite_*`(vh 정지만 · vhf 마지막 꼴 · tb 본판 + 시험 패치 · tf 그 위에 제동) · `hon_fin.txt` · `gate576`(긴칼 숙련 5 의 576 판 — b 본판 · vh 정지만 · vhb · vhf · vhr 문 하나씩 · v4 넷 다) · `pom`(폼멜 장면 120 칸 — 여섯 꼴) · `pomh`(옛 본판 다섯) · `pom8`(소리 시험의 조건). 본판 쪽 바탕은 `c3.tar.gz`. 모은 출력은 `r99/fight5_values.txt` · `r99/gate_values.txt`.

