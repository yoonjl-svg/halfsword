# 읽기 도우미 결과 (2026-12-09 · 본판 origin/main · 지난 확인 640eaa2c)

준비: `git fetch -q origin main physics-2` 뒤 읽기만 함. 참고: docs/audit/register.md 는 본판(origin/main)에 없고 감사 가지(작업 중인 가지)에만 있어 그쪽 파일을 읽음.

## R1. 새 커밋과 제목 길이
결과: 640eaa2c 뒤 본판 커밋 13개. N-018 한도는 "대략 100자 안"(디렉터 11/29 수용). 한도 넘는 제목 0개(가장 긴 것 68자).
근거: `git log --format='%h %ad %s' --date=short 640eaa2c..origin/main` → 13줄 (de33a91c 12/06 · b4fd0ae2 · 76f9d255 · 59a5430e · 0168cc39 · ae39b82b · 0a837b5e · 7a2ef714 · ea1bada2 · 33a278f8 · 294cbeda · 22eba4e3 · 99c1501c). 제목 글자 수(파이썬 len): 40 68 57 59 65 44 57 51 48 63 58 56 55. register N-018 줄: "앞으로 커밋 제목은 한 줄 요약(대략 100자 안)", "11/29 … 커밋 제목을 다시 100자 안으로".

## R2. 원격 가지 수
결과: 268개. N-007 때(268)와 같음 — 줄지 않음.
근거: `git ls-remote --heads origin | wc -l` → 268

## R3. 맞춤 엔진 빌드 (294cbeda)
결과:
- 재현성: 도구 판은 고정됨(rustc 1.97.0 · wasm-pack 0.12.1 · wasm-bindgen-cli 0.2.100 · wasm-opt version_111 · rollup 3.2.5 · typescript 4.8.4 · node 22). 원본은 꼬리표 v0.19.3 = 커밋 0fd32c1c…이 적혀 있고 binding.patch 있음, Cargo.build.lock 있음, 결과 wasm sha256 적혀 있음. 약한 곳: rust-toolchain 파일이 없어 rustc 판은 글로만 고정(README 도 "rust-toolchain 파일 없음"이라 적음). 빌드 결과가 npm 판 wasm 과 바이트가 다르다고 README 가 스스로 밝힘. 실제로 다시 빌드해 sha256 을 맞춰 보지는 않음 → 재현은 "글로는 충분 · 실제 재빌드는 확인 못 함".
- 라이선스/고지 파일: vendor/rapier3d-compat/ 안에 LICENSE · NOTICE 류 파일 없음(package.json 의 "license": "Apache-2.0" 한 줄뿐). 저장소 전체에서도 vendor 쪽 고지 파일 없음(있는 것은 public/sfx 의 소리 라이선스 둘).
- 패치가 여는 함수: `jointConfigureMotorMaxForce(handle, axis, maxForce)` (src/dynamics/impulse_joint.rs, +10줄 · 본체의 set_motor_max_force 를 부름).
- src/ 에서 부르는 곳: 0곳(본판 src 에는 없음). 이름이 나오는 곳은 README · patch · vendor 묶음 파일뿐.
- 이름 규칙 검사: tools/text/name_policy.mjs(표기 방침)가 tools/text/forbidden_names.mjs(금지 이름)를 부름. 금지 이름 검사는 `:(exclude)vendor` 로 vendor/ 를 뺌(주석에 "인라인 wasm base64 의 우연한 글자" 사유). package.json 의 scripts 에는 이 검사가 없음(test · test:raw 만) — 손으로 `node tools/text/name_policy.mjs` 를 돌려야 하는 것으로 보임(관문 쪽은 확인 못 함).
근거:
- `git ls-tree -r -l origin/main tools/engine_build` → Cargo.build.lock 44385 · README.md 3302 · binding.patch 603 · build3d.sh 1725 · rollup3d.config.js 3026 · tools/package-lock.json 648 · tools/package.json 271
- vendor/rapier3d-compat 크기(바이트): rapier_wasm3d_bg.wasm 1485990 · rapier.cjs 2129728 · rapier.mjs 2127361 · rapier.cjs.map 792899 · rapier.mjs.map 792536 · rapier_wasm3d.js 215361 · rapier_wasm3d.d.ts 105487 · rapier_wasm3d_bg.wasm.d.ts 48464 · package.json 835 · 그 밖은 .d.ts 선언 파일 약 40개(가장 큰 것 geometry/collider.d.ts 37049 · dynamics/rigid_body.d.ts 32275 · pipeline/world.d.ts 31224)
- `git ls-tree -r --name-only origin/main vendor | grep -i -E 'licen|notice|copying'` → (없음)
- `git grep -n 'jointConfigureMotorMaxForce' origin/main -- src` → (없음)
- `git show origin/main:tools/text/forbidden_names.mjs | grep -n vendor` → 14-15행 `:(exclude)vendor` ... "vendor/ 엔진 묶음 … 우연한 글자가 나온다 (11/29 맞춤 빌드)"
- `git show origin/main:package.json` scripts: "test": "node tools/sim/test_known.mjs", "test:raw": "node --test …"

## R4. 99c1501c 정직 심판 관문
결과: 관문의 일곱째 값으로 `node tools/sim/honesty.mjs --scene=fight` 출력 지문을 넣음(결정 기록: 지문 1bb0d893 · 밖 힘 몫 0.2 % · 선언된 도움 스텝 최고 yaw 100 · 기울기 80 = 상한). 이번 확인에서 지문 값 자체를 다시 돌려 보지는 않음. 문턱으로 적힌 것은 위 상한 수들이고, honesty.mjs 자체는 끝 코드 0/1 로 끝남(806행 process.exit(all ? 0 : 1)). 관문 스크립트(run_expect.sh)는 본판 트리에서 못 찾음 → 확인 못 함(결정 기록에만 이름이 나옴).
아는 깨짐 목록: tools/sim/known_failing.tsv, 지금 데이터 줄 35개(커밋 때 37개, 7a2ef714 가 2줄 뺌). 줄마다 갈래 칸이 있음: 되살릴 과녁 15 · 가름 전 10 · 다시 못박음 5 · 사장님 결정 기다림 5. 줄마다 따로 까닭 칸은 없고 갈래 칸 + 시험 이름뿐이며, 머리말에 "목록을 고칠 때는 같은 커밋에 까닭을 적는다"는 규칙이 있음. npm test = tools/sim/test_known.mjs (실패 이름이 목록과 같아야 통과).
근거:
- `git show --stat 99c1501c` → honesty.mjs 826줄 · aid_ledger.mjs 145줄 · known_failing.tsv 40줄 · test_known.mjs 22줄 · package.json
- `git show origin/main:tools/sim/known_failing.tsv | grep -v '^#' | wc -l` → 35 ; `| cut -f2 | sort | uniq -c` → 10 가름 전 / 5 다시 못박음 / 15 되살릴 과녁 / 5 사장님 결정 기다림
- 머리말: "새로 깨지거나 새로 고쳐지면 실패" · "목록을 고칠 때는 같은 커밋에 까닭을 적는다"

## R5. 결정 기록 12월 파일의 사장님 말씀
결과: 세 말씀 모두 한 글자도 다르지 않게(원문의 "팔요해" 오타까지) 들어 있음. 앞의 둘은 "감사 세션에 직접 · 그 세션이 전함"으로 감사 세션이 전한 것임을 표시함. 셋째 b4fd0ae2 에는 말씀이 없음(R5 의 Q1 · Q2a · Q2b 는 0a837b5e · ae39b82b 에 있음).
근거: 본판 파일에서 `grep -c -F` 로 세 문장 각각 1회 일치.
- 0a837b5e: 사장님(12/03 03:10쯤 · 감사 세션에 직접 · 그 세션이 전함): "권하는 것 -> 너가 판단해서 명령을 보내봐. 만약 3번을 명령하게 된다면 내게 보고와 컨펌 팔요해." … [감사 처리 12/03 03:26] 물리 2.0 에 (1)(2)만 명령으로 보냄 · (3)은 안 보냄
- ae39b82b: 사장님(12/03 19시 넘어 · 감사 세션에 직접 · 그 세션이 전함): "그럼 다음 스텝도 내가 판단해서 명령해." 곧바로 고쳐 말씀하심: "아니.. 네가.. but 토큰이 너무 많이 소모되는 일이면 컨펌 받도록."
- b4fd0ae2: 말씀 인용 없음 — 요청 2 뒤 관문 값 변경만 기록(fights12 41fc5e4d → d595f882 · ft d9c41207 → 7a04784e · ftd c05791e8 → ead7ada0 · 아는 깨짐 대조 새로 깨짐 0 · 새로 고쳐짐 0).

## R6. 커밋 다섯
결과:
| 커밋 | (a) src/config.js 새 키·스위치 | (b) 새 시험 파일 |
|---|---|---|
| 7a2ef714 | 없음 — 오히려 `thrustMul: 0.8` 키를 지움(4줄 변경) | 없음(기존 시험 고침) |
| 0168cc39 | config.js 안 건드림 | 있음: tools/sim/run_burst_foot.test.mjs (+377) |
| 59a5430e | config.js 안 건드림 | 없음(stamina_integration.test.mjs 한 파일 고침) |
| 76f9d255 | config.js 안 건드림 | 있음: tools/sim/lunge_flow.test.mjs (+89) |
| de33a91c | 주석만 바뀜 | 없음 |
- (c) de33a91c: 17줄 지우고 17줄 더함, 코드 부분(// 앞)이 달라진 줄 0. `//` 가 없는 2줄은 블록 주석(` * ` 줄)으로 내용이 문서 경로 문구 수정 → 바뀐 줄 전부 주석.
- 59a5430e 다섯 조건:
  1) 충족 — `near(s.spent.block,s.counts.block*3);near(s.spent.attack,0);` 씨앗마다 안에서 확인
  2) 충족 — `assert.ok(rows.filter(r=>r.block>0).length*2>=seeds.length,"막기가 난 씨앗이 절반이 안 됨 …")` (씨앗 1~8)
  3) 충족 — `assert.ok(rows.some(r=>r.block>0&&r.clashes>r.block),"…부딪힘 > 막기인 씨앗이 없음 …")`
  4) 일부만 — 커밋 본문: "고장 내 본 값(물리 2.0): 같은 공격 번호 돌아감 줄을 빼면 굳힌 시험만 깨짐(옛 시험은 통과)". 즉 "공격 번호 중복 청구 방지 줄을 빼면 깨짐"이지, 요청한 "충돌마다 비용을 매기도록 src 를 고치면 깨짐"과 같은 말은 아님. 주석에서도 그 문구는 못 찾음.
  5) 충족 — 변경 파일이 tools/sim/stamina_integration.test.mjs 하나뿐(걸음 고침 0168cc39 · 76f9d255 와 별개 커밋).
근거: `git show --stat <해시>` · `git show --diff-filter=A --name-only --format= <해시>` · `git show 7a2ef714 -- src/config.js` (`-  thrustMul: 0.8,`)

## R7. 금지 이름
결과: 걸림 10건, 모두 모델 이름이 아닌 글자(경로 · 주소 · 꾸러미 이름). 진짜 위반으로 보이는 것은 없음. 판단이 필요한 것: 숨김 폴더 이름(.gitignore · director_handoff 안의 설정 경로)과 공개 페이지 주소 4곳이 회사 이름 글자를 포함 — 규칙이 "모델 · 다른 회사 에이전트 이름"이라면 해당 아님. 별도: 커밋 메시지 끝의 공동 작성자 줄에는 모델 이름이 들어 있음(파일 검사 대상은 아니나 커밋 이력에 있음).
근거: `git grep -I -n -i -E '<금지 낱말>' origin/main -- . ':!vendor' ':!package-lock.json' | wc -l` → 10
- .gitignore:4 숨김 작업 폴더 한 줄
- docs/director_handoff.md:88 · 134 · 142 (훅 · 설정 파일 경로), :178 · :206 (공개 페이지 주소)
- docs/handoff/character_pm_state.md:20 · docs/handoff/motion_pm_state.md:28 (공개 페이지 주소)
- tools/engine_build/Cargo.build.lock:600 · :608 (러스트 꾸러미 이름 iana-time-zone 뒤 짧은 시 이름 낱말 — 우연 일치)

## R8. N-047 · N-044 · N-046 (본판 현재)
결과 (register 항목 읽음):
- N-047 ① 시험 페이지 /physics2/: 아직 안 내림 — .github/workflows/deploy.yml 43행 "physics2 trial page" 단계가 남음(사장님 답 기다림).
- ② RUN.flyDamp · RUN.reachSlow: 아직 안 고침 — src/config.js 483행 `flyDamp: 800`, 472행 `reachSlow: 0.45` 가 RUN 안에 그대로(RUN 은 452행에서 시작). `git grep 'RUN.flyDamp|RUN.reachSlow' origin/main -- src` → 0건(읽는 곳 없음). GAIT.reachSlow 는 다른 값이라 읽힘. register 는 "N-044 답과 함께"로 미룸.
- ③ 낡은 글 둘(config.js:801 · fighter.js:26): 고침 — de33a91c 가 config.js 의 yawMax 주석을 "옛 닻 yaw 상한(… 닻과 함께 지움)"으로 바꿈, fighter.js 26행은 "(물리 2.0 에서 지어 11/26 본판에 듦 — …)"로 보임(de33a91c 가 fighter.js 3줄 고침).
- ④ 본판에 없는 글을 가리키는 곳: 일부 고침 — de33a91c 가 src 안 여러 곳을 "physics-2 가지의 docs/strike/physics2_notes/…"로 고침(ai.js · config.js · fighter.js · gait.js · legs_vmc.js · skill.js). 도구 12곳 쪽은 이번에 안 읽음 → 확인 못 함. src 에 physics2_notes 가 들어간 줄 11개가 남아 있고 그 중 몇이 "가지의"를 붙였는지는 세지 않음.
- ⑤ 겹친 재는 대본 여섯 · ⑥ 새 값 이름 한 가지: 확인 못 함(본판 로그 13개 제목에 해당 없음, 파일 단위로 따지지 않음).
- N-044: 안 바뀜 — GAIT.legVmax 1.1(config.js:352) · RUN.legVmax 1.7(:494) 그대로. 사장님 답 기다림.
- N-046: 물리 2.0 판정 안쪽 반복 4 유지(결정 기록 11/29, 99c1501c) · config.js:398 `pgsIters: 4` 그대로.
근거: `git grep -n -E 'flyDamp|reachSlow' origin/main -- src tools` · `git show de33a91c` · config.js 에서 legVmax / pgsIters 찾기 · register.md 113 · 115 · 116행

## R9. physics-2 가지 (origin/physics-2)
결과:
- 철회: docs/strike/owner_open_questions.md 안에는 없음. `grep '닿는 거리'` 는 24~25번 항목(런지 설명 · "팔 닿는 거리보다 0.45 m 먼 데서…")만 나오고 철회 문장은 아님. 철회는 다른 파일에 있음: docs/strike/physics2_notes/r55_goals.md:776 "선임의 잘못: 상대 없는 판만으로 '닿는 거리 그대로'를 두 번 보고했다. 찌르기 값은 상대를 세운 판으로 잰다." (같은 파일 775행에 "치르는 것: 같은 거리에서 덜 닿음(0.2 ~ 0.3 m)").
- 맞바꿈 규칙 [확인 전]: 있음 — owner_open_questions.md 44행 "12/02 (맞바꿈 규칙 — 감사가 정해 전한 숫자 [확인 전] …)" 과 50행 "12/03 저녁 (감사가 고쳐 쓴 맞바꿈 규칙의 수 [확인 전] … 값을 본 뒤에 고친 것 … 사장님이 고치실 수 있음)".
- 지우기 규칙: docs/strike/token_ledger.md:94 에 "일꾼 글에 '지우기는 절대 경로 · 따로 한 줄 · 제 폴더 안에서만'을 넣음"(디스크 사고 뒤 조치)이 있음. 상태 메모 docs/strike/physics2_notes/physics2_state_*.md 는 이 가지에 파일이 없음(0개) → 그쪽은 확인 못 함.
근거: `git grep -n '닿는 거리' origin/physics-2 -- docs/strike/owner_open_questions.md` · `git grep -n '닿는 거리 그대로' origin/physics-2 -- docs` · `git grep -n -C1 '맞바꿈' origin/physics-2 -- docs/strike/owner_open_questions.md` · `git grep -n '지우기' origin/physics-2 -- docs/strike/token_ledger.md`
