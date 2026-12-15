export const meta = {
  name: 'finish-ledger-rows',
  description: '마무리 장부의 줄 묶음마다: 지금 값 · 해 본 것 · 도움 본뜬 첫 값을 모으고 곧바로 반박 검토',
  phases: [{ title: '줄 조사' }, { title: '반박' }],
}
const S = '$S'
const ROWS = {
  run: `뛰기. 사장님이 정하신 뛰기 빠르기 5.0 m/s 대 지금 약 1.84 m/s 라는 틈(감사 N-044 — \`git show <감사 가지>:docs/audit/2026-11-29.md\` 의 N-044 · N-047 대목 · '날며 뛰기' 설정과 코드가 남아 있다는 지적). 할 일: ① 정하신 값의 자리(설정의 [사장님 M/D] 표시 · 결정 기록)를 찾아 원문 자리를 적음 ② 지금 값을 사람 입력으로 잼(뛰기 입력 · 설정을 src 에서 찾을 것 — src/config.js 의 GAIT · BODY, src/gait.js, src/fighter.js driveBalance, AI 뛰기는 src/ai_run.js) — 무기 긴칼 · 레이피어 · 츠바이핸더 ③ 도움 후보를 \`Fighter.driveAid\` 안에 본뜸: 뛰는 동안 골반(또는 몸통)에 수평 힘 — 가려는 빠르기에 모자란 몫만 메우고 닿으면 0. 크기를 두세 단계로 바꿔 과녁 빠르기 · 넘어짐 · 놓은 뒤 멈추는 거리 · 발 미끄럼(딛은 발이 땅에서 미끄러진 거리) · 정직 심판 갈래 값을 잼.`,
  dash: `박찬 걸음(옆 · 뒤 박차기 — src/gait.js sideDash 와 뒤 박차기) 과 독일 파고들기(두 걸음 박찬 앞 걸음 — gait.js 의 dig · src/ai_plan_de.js). 할 일: ① 사장님이 정하신 거리 · 시간 값의 자리(src/config.js 의 [사장님 M/D] 표시 · docs/strike/owner_open_questions.md · 기록 r55_goals.md §15-52 '사장님이 정하신 것 되찾기' · §15-27 ~ §15-31)를 찾아 정하신 값 / 지금 잰 값의 틈을 무기 긴칼 · 레이피어 · 츠바이핸더로 잼(사람 입력 탐침 docs/strike/physics2_proto/r69/walk_act.mjs 의 머리말을 읽고 쓸 것) ② 정직한 길로 해 본 것의 기록 자리 ③ 도움 후보를 driveAid 안에 본뜸: 박찬 걸음 동안 모자란 거리 · 빠르기 몫만 수평 힘으로(닿으면 0) 또는 내려앉는 순간의 기울기 토크 — 간 거리 · 걸린 시간 · 넘어짐 · 발 미끄럼 · 정직 심판 갈래 값.`,
  first: `첫걸음과 '놓은 뒤 흘러가는 거리'(멈춤). 기록: r55_goals.md §15-69 ~ §15-103(첫걸음 후보 A · B · C · 멈춤 고침 세 꼴 — 모두 맞바꿈 선 밖이라 본판에 못 들어감: 츠바이핸더로 걷다 옆으로 비킬 때의 넘어짐과 겹침). 할 일: ① 지금 값: 스틱을 민 뒤 첫 발이 뜨는 때 · 0.2 s / 0.4 s 끊어 민 거리 · 걷다가 놓은 뒤 흘러가는 거리와 '선 몸'이 되는 때 — 무기 긴칼 · 레이피어 · 츠바이핸더(탐침 docs/strike/physics2_proto/r69/walk_act.mjs · r78/first_split.mjs · r78/stop_settle.mjs 의 머리말을 읽고 쓸 것) ② 정하신 값이 있으면 그 자리 ③ 도움 후보를 driveAid 안에 본뜸: (가) 놓은 뒤 골반 수평 속도를 줄이는 제동 힘(모자란 몫만 · 멈추면 0) (나) 첫걸음 동안 가려는 빠르기에 모자란 몫을 메우는 수평 힘. 간 거리 · 멈추는 거리 · 넘어짐(특히 츠바이핸더: 걷다 0.1 s 놓고 옆으로) · 발 미끄럼 · 정직 심판 갈래 값.`,
  close: `붙는 싸움 — 다가가는 빠르기 쪽. AI 끼리 싸움에서 '붙어 싸운 몫'(가슴 사이 0.8 m 안에 머문 시간 몫)이 작음: 긴칼 독일 숙련 5 끼리 192 판에서 3.1 % · 누르기 240 · 비기(폼멜 찍기) 14 · 넘어짐 281(바탕 값 파일 ${S}/r82/base/ls5_h0_*.json · 재는 대본 docs/strike/physics2_proto/r78/mord_chain.mjs — 쓰기: \`P5=1 node …/r78/mord_chain.mjs <칸 뿌리> longsword longsword <씨앗 처음> <씨앗 끝>\` · 16 판에 혼자 돌 때 90 초쯤 · 모으기 r78/mord_chain_sum.mjs). 걷는 한도 \`GAIT.legVmax\` 1.1 은 사장님 12/14 결정("걷는 한도는 1.1로 할게.")이라 바꾸지 않음. AI 의 뜻(물러남 · 멈춤) 쪽은 선임이 따로 재는 중이라 건드리지 않음. 할 일: ① 싸움 안에서 실제로 좁히는 빠르기(가려는 빠르기 cmdVel 대 골반 속도)를 잼 ② 도움 후보를 driveAid 안에 본뜸: 서서 앞으로 걷는 동안 가려는 빠르기에 모자란 몫을 골반 수평 힘으로 메움(닿으면 0 · 크기 두세 단계) → 같은 씨앗 32 ~ 48 판으로 붙어 싸운 몫 · 붙은 수 · 누르기 · 비기 · 넘어짐(잣대 ① 붙은 사이 밖 넘어짐 100 s 마다 · ② 붙은 동안 + 뒤 넘어짐 ÷ 붙은 수) · 죽은 수 + 정직 심판 갈래 값 + 발 미끄럼. 적은 판 수의 값은 흔들림 잣대 |a − b| > 2√(a + b) 를 넘을 때만 늘었다 · 줄었다로 적을 것.`,
  selffall: `제풀에 넘어짐(맞지 않고 넘어짐 — 넘어지기 앞 1.5 s 안에 받은 상처가 없는 넘어짐). 표준 도구 tools/sim/fall_context.mjs(쓰기는 머리말 — 예: \`node tools/sim/fall_context.mjs --fights=48 --offset=7000 --rows --all --json=<파일>\` 을 칸 안에서) · 본판 1152 판 값: 모든 넘어짐 1136 · 제풀에 261(무기: 레이피어가 가장 많음). 본판 바탕 값 파일 ${S}/r77/std/fall_v4_*.json 을 먼저 읽어 쓸 것(다시 재지 않아도 됨). 할 일: ① 제풀에 넘어짐을 무엇이 낳는지 가름(무기 · 그때 하던 동작 · 걸음 종류 · 넘어지기 앞 상태) — 큰 갈래 셋 ② 정직한 길로 해 본 것의 기록 자리(r55_goals.md 에서 '제풀에' 를 찾을 것) ③ 도움 후보: driveAid 에 이미 있는 '서 있는 동안 발이 못 낸 나머지'(ⓑ · AID.tiltMax · AID.yawMax)를 키우거나 큰 갈래 하나에만 거는 꼴을 본떠 48 ~ 96 판으로 제풀에 넘어짐 · 맞아서 넘어짐(이것이 줄면 '맞아서 넘어지는 맛을 지우는 도움'이라 따로 표시) · 정직 심판 갈래 값. 맞아서 넘어지는 맛을 지우는 도움은 후보로만 적음.`,
  n054: `N-054 — 츠바이핸더 옆 디딤. 본판에서 츠바이핸더로 걷다가 스틱을 0.1 s(12 스텝) 놓았다가 옆으로 0.6 s 밀면 70 / 256 판(27 %)이 넘어짐(기록 r55_goals.md §15-101 · §15-102 · 값 docs/strike/physics2_proto/r78/stop_zero_gap.txt · 탐침 r69/walk_act.mjs 에 r78/walk_act_zero.diff 를 댄 것 — 임시 폴더에 복사해서 댈 것). 긴칼 0 · 레이피어 0 ~ 1 · 우치가타나 0. [추정] 제동이 시작되는 때와 옆 박찬 걸음(gait.js sideDash)이 겹침. 할 일: ① 값을 64 판으로 다시 잡고 넘어지는 판의 걸음 흐름을 한두 판 들여다봄(무슨 발이 언제 · 골반 속도) ② 정직한 고침 후보(예: 놓은 직후에는 옆 박찬 걸음 대신 보통 옆걸음 · 박찬 걸음의 디딤 자리) 를 본떠 첫 값 ③ 도움 후보를 driveAid 안에 본뜸: 옆 박찬 걸음이 내려앉는 동안의 기울기 토크 또는 수평 힘(모자란 몫만) — 넘어짐 · 옆으로 간 거리 · 발 미끄럼 · 정직 심판 갈래 값. 다른 무기(긴칼 · 레이피어)의 같은 탐침이 그대로인지도 16 ~ 32 판.`,
  known: `아는 깨짐 목록 — tools/sim/known_failing.tsv 의 줄마다(시험 전부는 \`node tools/sim/test_known.mjs\` 인데 10 분 넘게 걸리니 돌리지 말고, 줄마다 그 시험 파일만 칸 안에서 \`node --test <파일>\` 로 돌릴 것 · 한 번에 하나). 줄마다 적을 것: 지금도 깨지는지 · 깨지는 까닭(시험의 전제가 낡음 / 씨앗을 못박은 장면 / 몸의 진짜 흠 / 옛 몸에만 있던 놀이) · 되살릴 길(정직한 고침 / driveAid 도움 / 시험의 전제를 지금 몸에 맞게 다시 적음 — 가름을 느슨하게 하는 것은 '사장님이 내려놓을 후보'로만) · 드는 어림 · 권고(되살림 / 내려놓음 후보). 기록: r55_goals.md §15-51(깨진 동작 시험 10 줄에 줄마다 의견) · 아는 깨짐과 묶인 결정은 \`git show origin/main:docs/decisions/2026-12.md\`. 도움을 본뜰 줄이 있으면 가장 값싼 하나만 본떠 첫 값.`,
  rules: `도움의 규칙과 재는 법(장부의 모든 줄이 같이 쓸 것 — 이 줄은 값 재기보다 읽기와 도구 짓기). 할 일: ① 감사의 '도움의 규칙'(\`git show <감사 가지>:docs/audit/physics2_finish.md\` 3 절)을 코드와 맞대어 읽고 고칠 곳을 적음 — Fighter.driveAid 가 지금 힘 · 토크를 어떻게 걸고(이름표 · 갈래) 정직 심판(tools/sim/honesty.mjs)이 그것을 어떻게 읽는지 · 수평 힘 · 드는 힘 갈래를 새 도움이 쓰면 관문의 정직 값(tools/gate/measure.sh 의 hon · hon_share · tools/gate/expected.txt)이 어떻게 바뀌는지 · '설정 0 이면 글자까지 같음'을 무엇으로 보장할지 · 사람 / AI 가름 없이 걸 수 있는 조건(몸 상태 · 조종 입력)의 목록 ② **발 미끄럼 재는 대본**을 ${S}/r84/rules/ 에 지음: 딛은 발(stance)이 땅에 닿아 있는 동안 수평으로 미끄러진 거리의 합과 걸음마다의 평균(m) — 칸 뿌리를 인자로 받고 사람 입력 걷기 · 뛰기 장면에서 돌게(재는 틀은 docs/strike/physics2_proto/r69/walk_act.mjs 와 tools/sim/harness_m.mjs 를 읽고 따를 것) · 본판 칸에서 긴칼 걷기 16 판으로 바탕 값을 한 번 잼 ③ '도움 하나의 보고 틀'(되찾는 것 · 정직 심판 갈래 값 · 발 미끄럼 · 맞바꿈 줄)을 한 번에 내는 명령 순서를 적음(어느 대본을 어떤 인자로) ④ 도움을 driveAid 안에 넣을 때의 본보기 코드 조각 하나(가려는 빠르기에 모자란 몫만 메우는 골반 수평 힘 · 설정 AID.<이름> 0 이면 건너뜀)를 칸에 본떠 0 이면 같음 · 정직 심판이 갈래로 읽음을 확인. aidMocks 에는 그 본보기 하나만.`,
  walkmord: `걷기 · 비기(폼멜 찍기 · 모트하우) / 자루 치기 줄. 할 일(읽기 위주 · 재기는 가볍게): ① 걷기: 사장님이 정하신 걷기 빠르기(2.0 — 게임 설정 1.82 · 감사 N-044)와 지금 잰 값(걷는 한도 \`GAIT.legVmax\` 1.1 은 사장님 12/14 결정 "걷는 한도는 1.1로 할게." — 바꾸자는 것이면 값으로 따로) — 기록 r55_goals.md §6-2 · §15-31 ~ §15-34 · §15-48 ~ §15-50(한도 1.2 를 두 번 재어 접은 까닭) · docs/strike/owner_open_questions.md 를 읽어 '정하신 값 / 지금 값 / 해 본 것'을 정리 · 지금 값은 사람 입력 걷기 16 판(긴칼)으로 한 번 잼(r69/walk_act.mjs) ② 비기 / 자루 치기: 설정 SECRET(src/config.js)에서 사장님이 정하신 값([사장님 M/D] 표시 — 누르기 1.5 s 등)과 지금 싸움에서 나는 수(바탕 값 파일 ${S}/r82/base/ls5_h0_*.json · mix_h0_*.json 을 docs/strike/physics2_proto/r78/mord_chain_sum.mjs 로 모아 읽을 것 — 다시 재지 않아도 됨: 긴칼 독일 숙련 5 끼리 192 판에 누르기 240 · 창 33 · 비기 14) · 사슬이 끊기는 곳(누르기 → 창 14 ~ 16 % · 창 → 비기 33 ~ 42 % · 놓친 창은 거의 '지침')의 기록(r55_goals.md §15-104 ~ §15-106) ③ 도움 후보: 걷기에는 '가려는 빠르기에 모자란 몫을 메우는 골반 수평 힘'을 driveAid 에 본떠(크기 두 단계) 걷는 빠르기 · 넘어짐 · 발 미끄럼 · 정직 심판 갈래 값을 16 ~ 32 판으로 · 비기 쪽은 도움보다 뜻(지침 · 거리) 쪽이면 그렇게 적음.`,
  ownerset: `사장님이 정하신 값의 훑기(몸 · 움직임 쪽 — 읽기 위주 · 재기는 가볍게). 할 일: ① src/ 전체(특히 src/config.js)와 docs/strike/owner_open_questions.md · 결정 기록(\`git show origin/main:docs/decisions/2026-12.md\` · 2026-11.md 가 있으면 그것도)에서 '[사장님' 표시가 붙은 값 가운데 몸 · 걸음 · 뛰기 · 박찬 걸음 · 파고들기 · 찌르기 뻗기 · 넘어짐 · 일어서기 · 밀치기 · 거리 · 시간에 걸린 것을 모두 모음(이름 · 값 · 자리 파일:줄 · 정하신 날) ② 줄마다 가름: (가) 지금 몸이 그 값대로 움직임(잰 기록 자리가 있으면 적음) (나) 코드가 그 설정을 더는 안 읽음(읽는 곳 0 — 이름을 src 전체에서 찾을 것) (다) 읽지만 몸이 못 따라감(정하신 값 / 지금 잰 값의 틈 — 기록 r55_goals.md · 감사 글에 잰 값이 있으면 그것을 · 없으면 사람 입력 탐침 docs/strike/physics2_proto/r69/walk_act.mjs 로 가볍게 한두 개만 잼) (라) 모름 ③ (다)의 줄마다 '도움으로 되찾을 수 있는가'의 첫 어림(갈래 · 크기 어림 — 본뜨지는 않아도 됨). current 에 줄마다 한 항목씩 넣을 것(metric = 이름 · value = '정하신 값 / 지금 값 / 가름'). aidMocks 는 빈 목록이어도 됨.`,
  oldplay: `옛 몸의 놀이와 지금 몸의 틈(읽기 위주). 물리 2.0은 '운동학으로 움직이던 옛 몸'을 '근육으로 서는 정직한 몸'으로 바꾼 일이고, 그 과정에서 옛 몸에 있던 놀이(빠른 다가감 · 뛰기 · 박찬 걸음의 거리 · 찌르기 뻗기 · 붙어 싸움 · 폼멜 찍기 · 밀치기 · 무리 싸움의 움직임 등)가 줄었음. 할 일: ① 기록(docs/strike/physics2_notes/r55_goals.md 의 1 ~ 9 절과 §15-52 · docs/strike/physics2_state_2026-11-26.md · docs/strike/physics2_plan_2026-11-23.md 가 있으면 그것 · 감사 글 \`git show <감사 가지>:docs/audit/2026-11-29.md\` 와 \`…:docs/audit/handoff.md\`)에서 '옛 몸에서는 되던 것 / 지금 몸에서 줄거나 사라진 것'을 줄마다 모음: 옛 값(자리) · 지금 값(자리) · 까닭으로 적힌 것 · 정직한 길로 해 본 것과 결과(자리) ② 옛 몸의 값을 잴 수 있는 길이 저장소에 남아 있는지(옛 판의 커밋 · 설정 — \`git log --oneline | grep -i '물리 2\\|physics'\` 따위로 물리 2.0이 본판에 든 앞 커밋을 찾을 것)를 적고, 남아 있으면 한두 값만 가볍게 잼(무리하지 말 것) ③ 줄마다 '게임성에 얼마나 큰가'(싸움에서 자주 쓰이나 · 사장님이 말씀하신 적 있나 — 원문 자리)와 '도움으로 되찾기 쉬운가'의 첫 어림. current 에 줄마다 한 항목(metric = 놀이 이름 · value = '옛 값 / 지금 값 / 까닭'). aidMocks 는 빈 목록이어도 됨.`,
  shove: `밀쳐내기의 한쪽 빔(감사가 본판에서 찾음 — 도움이 아니라 흠 고침). 감사가 읽은 것: src/fighter.js 1628 · 1629 줄에서 \`shove()\` 가 상대 가슴과 제 가슴에 addForce 를 짝으로 걸고(1825 줄에서 부름), 1801 줄에서 몸마다 스텝 머리에 제 몸의 쌓인 힘을 지움(resetForces). 스텝 차례는 player → enemy(src/main.js 3321 · 3322 · tools/sim/harness_m.mjs 77 · 78 · src/match.js 190 쯤). 그래서 먼저 밟는 몸(player)이 건 '상대 가슴의 힘'은 enemy 의 스텝 머리에서 지워지고 player 가슴의 반작용만 남음 → 1:1 에서 사람의 밀쳐내기는 듣지 않고 AI 의 것만 들음 · AI 대 AI 재기에서도 첫 몸의 밀쳐내기가 빔. 감사가 잰 값: player 가 밀쳐냄 → 스텝 뒤 player 가슴 −319.9 N · enemy 가슴 0 / enemy 가 밀쳐냄 → −18.2 · +18.2. 할 일: ① 같은지 작은 대본으로 확인(world.step 바로 앞에 두 가슴에 쌓인 힘을 읽음 — 강체의 userForce 를 읽을 길이 없으면 addForce 를 감싸 적을 것) · 언제부터인지(\`git log -S'resetForces' --oneline -- src/fighter.js\` 와 shove 가 든 커밋 — 옛 몸 때부터인지) · 같은 꼴의 다른 자리(스텝 안에서 상대 몸에 힘을 거는 곳: closeStep · holdPushBack(src/close_hold.js) · 칼 씨름 밀침 src/de_dirty.js 51 줄쯤 · 그 밖 \`f.bodies\` 나 \`foe.bodies\` 에 addForce / applyImpulse / setLinvel 하는 곳을 src 에서 모두 찾아 표로) ② 고친 꼴을 칸에 본뜸 — 조건: 스텝 차례와 무관하게 두 몸이 같은 힘을 받음 · 사람 / AI 가름 없음 · 세 길(main.js · match.js · harness_m.mjs)이 모두 같은 셈이 되게 가능하면 fighter.js 안에서(예: 상대가 이 틱에 아직 안 밟았으면 그 힘을 맡겨 두었다가 상대가 제 힘을 지운 바로 뒤에 걸게 하고, 이미 밟았으면 바로 검) · 고친 뒤 위 ①의 대본으로 두 차례 모두 짝이 남는지 확인 ③ 첫 값(본판 칸 대 고친 칸 · 같은 씨앗): 재는 대본 docs/strike/physics2_proto/r78/mord_chain.mjs(쓰기: \`P5=1 node …/r78/mord_chain.mjs <칸 뿌리> longsword longsword <씨앗 처음> <씨앗 끝>\` — 16 판에 혼자 돌 때 90 초쯤 · 지금은 기계가 붐벼 몇 배 걸림 → 16 ~ 32 판 · 본판 바탕 값은 ${S}/r82/base/ls5_h0_1.json(씨앗 1 ~ 16) · ls5_h0_17.json 을 그대로 쓸 것) 으로 붙어 싸운 몫 · 붙은 수 · 붙은 사이가 끝난 까닭(밀침 endShove) · 밀친 수 shoves · 넘어짐(쓰러짐만 · 잣대 ① ②) · 죽은 수 · 그리고 몸 0(player 쪽)과 몸 1(enemy 쪽)의 죽은 수 · 밀친 수가 본판에서 한쪽으로 기울어 있는지(대본이 안 가르면 작은 대본을 따로 지을 것). 시간이 남으면 긴 묶음(192 판 · 표준 묶음 MIX=1)을 \`nohup nice -n 5\` 로 걸어 두고 파일 자리와 모으는 명령을 적을 것(창 뒤에 끝나도 됨). aidMocks 에는 이 고침을 한 항목으로(branch = '흠 고침 — 도움 아님'). 이 고침은 싸움의 바탕 값(관문 값 포함)을 바꿈 — 어느 관문 키가 바뀔지 어림도.`,
  cleanup: `버린 길 치우기 목록(읽기와 찾기만 — 재기 거의 없음). 찾을 것: ① 본판 src/ 에 남은 안 쓰는 설정 · 안 읽히는 설정 · 죽은 코드(예: '날며 뛰기' 설정 — 감사 N-044 · N-047: \`git show <감사 가지>:docs/audit/2026-11-29.md\`) — 설정 이름을 src 전체에서 찾아 읽는 곳이 0 인 것 ② 시험판 페이지의 고르는 칸(첫걸음 본판 / A / B · '멈춤 · 고침' · 걷는 한도 고르기 — index.html · test.html · public/ · src/main.js 에서 찾을 것 · 결정 기록 \`git show origin/main:docs/decisions/2026-12.md\`) ③ physics-2 가지에만 있는 것(\`git diff --stat origin/main...origin/physics-2 | tail -40\` · docs/strike/physics2_proto/ 의 패치와 대본 — 본판에 올릴 것 / 기록으로 둘 것 / 지울 것) ④ 낡은 글(지금 몸과 안 맞는 설명 — README · docs/strike 의 상태 메모). 줄마다: 자리(파일:줄) · 무엇 · 치우면 바뀌는 것(관문 값 tools/gate/expected.txt 의 어느 키 · 깨질 시험) · 위험 · 권고(치움 / 둠 / 사장님께 여쭘). 도움 본뜨기는 이 줄에서는 안 함(aidMocks 는 빈 목록).`,
}
const COMMON = (row) => `당신은 웹 칼싸움 게임(Three.js + Rapier 활성 랙돌 · dt 1/120)의 '물리 2.0 마무리 장부' 한 줄을 맡은 일꾼입니다. 줄: **${row}**. 답은 한국어 · 쉬운 말 · 값 먼저.

## 배경
- 사장님 결정(12/15 · 원문): "게임성 증진을 위해 '사실성'만을 고집하지 않고 부분적으로 가짜 모터의 도움을 받아서 잃는 사실성 대비 큰 효익을 누릴 부분이 있다면 그것을 도입할 수 있다. 이를 허용할테니, 이제 반환점을 돈 물리 2.0을 최대의 완성도로 마무리짓는 절차에 돌입해."
- 지금까지는 '숨은 힘 없음'이라 몸 밖 힘을 못 썼음. 이제 도움(가짜 모터)을 들일 수 있음 — 규칙(감사의 안):
  1. 도움은 모두 \`Fighter.driveAid\`(src/fighter.js 2878 줄쯤 · 설정 src/config.js 의 \`AID\`) 안에서 이름을 붙여 걺 — 정직 심판(tools/sim/honesty.mjs · 머리말에 '선언된 밖 도움' 설명)이 갈래(돌리는 토크 · 기울기 토크 · 드는 힘 · 수평 힘)의 평균과 스텝 최고로 읽음. driveAid 가 지금 힘을 어떻게 걸고 어떻게 이름표가 붙는지 먼저 읽을 것.
  2. 설정 값 0 이면 정직한 몸 그대로(같은 탐침의 출력이 글자까지 같음을 한 번 확인).
  3. 모자란 몫만 메우고 과녁에 닿으면 더 밀지 않는 꼴을 먼저.
  4. 무기 이름으로 가르지 않음 · 사람과 AI 를 가르지 않음(둘 다 같은 몸 상태 · 같은 조종 입력으로만) · 켜고 끄는 스위치 없음(설정 값만).
  5. 맞아서 넘어지는 맛을 지우는 도움(받침 · 세워 주기)은 후보로만 적고 값과 함께.

## 당신의 자리
- 저장소: /home/user/halfsword (가지 physics-2). **여기에는 아무것도 쓰지 말 것 · 커밋 · 푸시 · PR 금지.** 읽기만.
- 당신의 칸: ${S}/r84/${row}/wt — 본판(main) 머리의 git worktree(게임 코드는 본판 그대로 · node_modules 이어 둠). 게임 코드를 고쳐 본뜨는 것은 **이 칸 안에서만**. 만든 대본 · 값 · 패치(\`git -C <칸> diff > …\`)는 ${S}/r84/${row}/ 에.
- 재는 대본은 /home/user/halfsword 의 것을 쓰되 칸 뿌리를 인자로 주거나 칸 안에서 돌림(도구마다 머리말의 '쓰기'를 읽을 것). tools/sim/honesty.mjs 는 칸 안에서: \`cd <칸> && node tools/sim/honesty.mjs --scene=walk\` 꼴(--scene 목록은 머리말).
- 기록: docs/strike/physics2_notes/r55_goals.md(아주 김 — \`grep -n '^### §'\` 로 제목을 찾고 그 대목만 읽을 것) · docs/strike/physics2_state_2026-11-26.md · docs/strike/owner_open_questions.md · 감사 글 \`git show <감사 가지>:docs/audit/<파일>\`(physics2_finish.md · 2026-12-03-physics2-order.md · 2026-11-29.md) · 결정 기록 \`git show origin/main:docs/decisions/2026-12.md\`.

## 지킬 것
- 기계는 4 코어를 일꾼 여덟이 나눠 씀 → **재는 프로세스는 한 번에 1 개(급할 때만 2 개)** · \`nice -n 3\` 을 붙이고 · 판 수는 작게(16 ~ 64 — 값마다 판 수를 적을 것). 시험 전부(test_known) · 관문(tools/gate/measure.sh)은 돌리지 말 것.
- 무기 에스톡 · 세이버는 재는 데 쓰지 않음.
- **10:50 UTC 까지 반드시 답을 돌려줄 것** — 틈틈이 \`date -u\` 로 시계를 보고, 10:42 UTC 가 넘으면 새 재기를 걸지 말고 가진 값으로 정리. 못 잰 것은 '못 잼'으로 적으면 됨(지어내지 말 것).
- 밖(인터넷)으로 아무것도 보내지 말 것 · 다른 세션에 말 걸지 말 것 · 내가 띄우지 않은 프로세스를 멈추지 말 것.
- 사장님 말씀은 기록에 원문이 있는 것만 원문과 자리를 적고, 못 찾으면 '확인 전'.
- 본뜬 값에는 '무엇을 덮어 나온 값인지'(그 도움이 게임의 어떤 뜻 · 어떤 물리를 눌렀는지)를 같이 적을 것.

## 이 줄의 일
${ROWS[row]}

## 돌려줄 것(구조 출력)
지금 값 · 정하신 값과 자리 · 정직한 길로 해 본 것(기록 자리) · 도움 본뜬 것마다(무엇을 어디에 · 갈래 · 크기 · 과녁 값 앞 → 뒤 · 정직 심판 갈래 값 · 발 미끄럼 · 0 이면 같음 확인 · 덮은 것 · 판 수 · 파일) · 잃는 것 · 못 잰 것 · 짓는 데 들 어림(일꾼 토큰 만 단위 · 단계) · 권하는 차례(1 = 먼저 ~ 5 = 나중 / 내려놓음)와 까닭 · 만든 파일.`
const ROW_SCHEMA = { type: 'object', properties: {
  row: { type: 'string' },
  summary: { type: 'string', description: '열 줄 안 · 값 먼저' },
  ownerTargets: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, value: { type: 'string' }, source: { type: 'string' }, verified: { type: 'boolean' } }, required: ['what', 'value', 'source', 'verified'] } },
  current: { type: 'array', items: { type: 'object', properties: { metric: { type: 'string' }, value: { type: 'string' }, n: { type: 'string' }, how: { type: 'string' } }, required: ['metric', 'value', 'n', 'how'] } },
  honestTried: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, result: { type: 'string' }, where: { type: 'string' } }, required: ['what', 'result', 'where'] } },
  aidMocks: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, what: { type: 'string' }, branch: { type: 'string' }, size: { type: 'string' }, targetBeforeAfter: { type: 'string' }, honestyAid: { type: 'string' }, footSlip: { type: 'string' }, zeroIdentical: { type: 'string' }, overrode: { type: 'string' }, n: { type: 'string' }, files: { type: 'string' } }, required: ['name', 'what', 'branch', 'size', 'targetBeforeAfter', 'honestyAid', 'footSlip', 'zeroIdentical', 'overrode', 'n', 'files'] } },
  losses: { type: 'array', items: { type: 'string' } },
  notMeasured: { type: 'array', items: { type: 'string' } },
  buildEstimate: { type: 'string' },
  priority: { type: 'string' },
  files: { type: 'array', items: { type: 'string' } },
}, required: ['row', 'summary', 'ownerTargets', 'current', 'honestTried', 'aidMocks', 'losses', 'notMeasured', 'buildEstimate', 'priority', 'files'] }
const CHECK_SCHEMA = { type: 'object', properties: {
  skipped: { type: 'boolean' },
  verdict: { type: 'string', description: '서 있음 / 서되 흠 있음 / 깨짐 / 건너뜀' },
  reproduced: { type: 'array', items: { type: 'object', properties: { claim: { type: 'string' }, mine: { type: 'string' }, same: { type: 'string' } }, required: ['claim', 'mine', 'same'] } },
  ruleBreaks: { type: 'array', items: { type: 'string' } },
  overstated: { type: 'array', items: { type: 'string' } },
  notes: { type: 'string' },
}, required: ['skipped', 'verdict', 'reproduced', 'ruleBreaks', 'overstated', 'notes'] }
const rows = Array.isArray(args) ? args : [args]
const out = await pipeline(rows,
  (row) => agent(COMMON(row), { label: `줄:${row}`, phase: '줄 조사', schema: ROW_SCHEMA }),
  (res, row) => !res ? null : agent(`당신은 반박 검토 일꾼입니다. 먼저 \`date -u\` 를 볼 것 — **11:05 UTC 가 넘었으면 아무 일도 하지 말고 skipped=true · verdict='건너뜀' 으로 바로 답할 것.** 답은 한국어.

웹 칼싸움 게임의 '물리 2.0 마무리 장부' 줄 **${row}** 를 맡은 일꾼이 아래 결과를 냈습니다. 깨뜨려 보십시오(확실하지 않으면 '흠'으로 적음).
- 그 일꾼의 칸: ${S}/r84/${row}/wt (본판 머리의 worktree + 본뜬 고침) · 파일: ${S}/r84/${row}/ . 저장소 /home/user/halfsword 에는 쓰지 말 것 · 커밋 · 푸시 금지 · 밖으로 아무것도 보내지 말 것. 당신의 파일은 ${S}/r84/${row}/check/ 에.
- 볼 것: ① 가장 중요한 값 한두 개를 같은 명령으로(작은 판 수 · 재는 프로세스 한 번에 1 개 · nice) 다시 재어 같은지 ② 본뜬 도움이 규칙을 지키는지 — \`git -C ${S}/r84/${row}/wt diff\` 를 읽음: Fighter.driveAid 안에서만 걸었나 · 설정 0 이면 정직한 몸과 같은가 · 무기 이름 가름 없음 · 사람 / AI 가름 없음 · 모자란 몫만 메우는 꼴인가 ③ '얻는 것'이 부풀려졌나(적은 판 수 — 흔들림 잣대 |a − b| > 2√(a + b) · 무엇을 덮어 나온 값인지 빠졌나 · 재는 대본이 세는 것이 말한 것과 같은가) ④ 사장님 말씀으로 적은 것이 기록의 원문과 같은가.
- 20 분 안에 끝낼 것. 시험 전부 · 관문은 돌리지 말 것. 무기 에스톡 · 세이버는 쓰지 않음.

## 그 일꾼의 결과
${JSON.stringify(res).slice(0, 14000)}`, { label: `반박:${row}`, phase: '반박', schema: CHECK_SCHEMA }).then((chk) => ({ row, res, chk }), (e) => ({ row, res, chk: null, err: String(e && e.message || e) }))
)
return out.map((o, i) => o ?? { row: rows[i], res: null, chk: null })
