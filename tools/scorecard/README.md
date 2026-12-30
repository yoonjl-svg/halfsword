# 성적표 틀 — 넘겨주는 글 (물리 3.0)

고침 하나가 나아진 것인지 나빠진 것인지를 **한 부름**으로 잰다. 게임 코드(`src/`)는 안 건드린다. 이 글만 읽고 쓸 수 있어야 한다.

## 부르는 법 (저장소 뿌리에서 · Node 22 · `npm install` 뒤)
```
node tools/scorecard/card.mjs id                                                 # 지금 몸의 지문 — '못박은 본판'이라 나와야 바탕으로 쓸 수 있음
node tools/scorecard/card.mjs run --layer=fast --out=<바탕 폴더>                    # 바탕(본판)의 성적표
node tools/scorecard/card.mjs run --layer=fast --out=<후보 폴더> --cfg=GAIT.goAccel=2   # 설정으로 만든 후보
node tools/scorecard/card.mjs run --layer=fast --out=<후보 폴더> --root=<고친 칸>        # 코드를 고친 후보(git worktree · node_modules 를 이어 둘 것)
node tools/scorecard/card.mjs judge --base=<바탕 폴더> --out=<후보 폴더>               # 줄마다 섬 / 안 섬 · 끝에 판정 하나
node tools/scorecard/search.mjs --out=<폴더> --grid=GAIT.goAccel=1.5,2,3 --grid=GAIT.stopDecel=2,4   # 후보 여럿 → 차례표
```
끊기면 **같은 부름**으로 남은 일만 이어 돈다. `--dry` 는 할 일만 찍고, `--only=std,push` 는 그 묶음(또는 파일)만 잰다(안 잰 문이 남아 '섬'은 안 나옴).

## 세 층
| 층 | 쓰임 | 시간(4 코어) | 씨앗 |
|---|---|---|---|
| `fast` 빠른 층 | 후보를 추릴 때 | 재는 중 | 새 씨앗(표준 6001 ~ · 그 밖 101 ~) |
| `full` 온 층 | **본판에 올릴지 가를 때만** — 덩이 6 의 문 열여덟 | 재는 중 | 덩이 6 의 씨앗 그대로 |
| `watch` 지켜보는 줄 | 밸런스 · 휘청임 — 판정에 안 들어감 | 어림 1 시간(안 잼) | 1 ~ · 13 ~ 120 |

**찾은 씨앗으로 가르지 않는다** — 빠른 층에서 으뜸이어도 온 층을 넘어야 한다. `tools/sim/scorecard.test.mjs` 가 씨앗이 안 겹치는지 지킨다.

## 판정과 차례
- 문의 **자**는 `rows.mjs` 머리에 있다. 값을 본 뒤 옮기지 않는다. 고칠 일이 생기면 새 바퀴를 열기 앞에 고치고 까닭을 적는다.
- **안 섬**이 하나라도 있으면 접는다. **안 잼**이 있으면 '섬'이라 하지 않는다.
- **기움** = 섰지만 나쁜 쪽으로 테두리까지의 절반을 넘게 간 줄. 판정은 안 바꾸고 차례와 적기에만 쓴다(후보마다 조금씩 나빠지며 흘러가는 것을 막으려고).
- **차례** = 안 선 문의 수 → 기운 문의 수 → 자 밖으로 나아진 과녁의 수 → 과녁 바뀜의 합(자의 단위).
- **바탕은 늘 못박은 본판 하나**(`rows.mjs` 의 `BASE`). 본판이 바뀌면 `id` 로 새 지문을 보고 `BASE` 를 고친 뒤 바탕을 다시 잰다.

## 줄을 더하는 법
1. `rows.mjs` 의 층(fast · full · watch)에 **일** 하나: 도구 · 인자 · 씨앗 `[집안, 처음, 끝]` · 어림 코어 초. 있는 도구(`tools/sim/`)를 `sim`, 이 폴더의 탐침을 `probe` 로 부른다.
2. `ROWS` 에 **줄** 하나: 읽는 함수(`read.mjs`)와 자(`rule`)나 과녁(`goal` · `unit`). 둘 다 없으면 적기만 한다.
3. `node --test tools/sim/scorecard.test.mjs`. 일의 목록이 바뀌면 옛 폴더에는 이어 재지지 않는다(새 폴더로).
사람 몸의 줄을 꼭 함께 볼 것 — 각본 한 판의 0.19 m 가 사람이 모는 몸에서는 0.06 ~ 0.11 m 였다(12/30).

## 못 보는 것
(문 여섯을 잰 뒤 적음)

## 파일
`rows.mjs` 줄의 목록(선언) · `card.mjs` 돌림 · 읽기 · 판정 · `read.mjs` 파일에서 값 읽기 · `search.mjs` 차례표 · `cfg.mjs` 설정을 도구에 거는 앞머리 · `probes/` 옮겨 온 탐침(까닭과 옛 값은 physics-2 가지의 `docs/strike/physics2_proto/`)
