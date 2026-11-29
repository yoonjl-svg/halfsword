# 엔진 묶음 맞춤 빌드 — 반박 확인 (r53)

| 주장 | 판정 | 근거 |
|---|---|---|
| 패치가 origin/main 나무에 그대로 붙고 정한 꼴 안에 있음 | 섬 | git apply --index 됨 · 60 파일 · src 0 파일 · vendor 50 + package.json · lock · forbidden_names · engine_build 7 [잰] |
| lock 은 엔진 줄만 바뀜 | 섬 | 바뀐 칸: 엔진 의존 · node_modules/@dimforge 칸(link) · vendor 칸 더함. 다른 판 0 [잰] |
| vendor = r51/pkg (package.json 만 다름) | 섬 | diff -rq 다른 것 package.json 하나. 차이는 version 0.19.3-motorcap.1 과 "type":"module" — npm 0.19.3 의 package.json 과는 version 만 다름 [잰] |
| 안 바꾼 빌드(pkg_plain)와의 JS 차이는 새 부름뿐 | 섬 | rapier.mjs·cjs: base64 덩어리(1980948→1981320 자)를 빼고 1~2자 이름을 지우면 차이 = jointConfigureMotorMaxForce 2줄. map 의 sourcesContent 도 rapier_wasm3d.js 하나만 다름. rapier_wasm3d.js 차이 = 그 함수 하나 [잰] |
| 타입 선언 차이도 그 부름뿐 | 섬 | rapier_wasm3d.d.ts +2 · rapier_wasm3d_bg.wasm.d.ts +1, 모두 그 부름 [잰] |
| 깨끗한 나무에서 npm ci · npm run build | 섬 | 둘 다 exit 0 · 생사전 시험판 vite build 도 exit 0 · node_modules 의 엔진 = vendor 고리 [잰] |
| node 에서 import · 새 부름이 함수 · harness_m 길 | 섬 | version() 0.19.3 · typeof … = function · node_modules/@dimforge/rapier3d-compat/rapier.mjs 섬 [잰] |
| 판의 길 같음 (씨앗 11 · 5, 1800 스텝, longsword 대 rapier) | 섬 | base 와 스텝마다 같음, 끝 1a7ca4d67c5f · 8928b5ff939c [잰] |
| 아는 깨짐 대조 새로 깨짐 0 · 새로 고쳐짐 0 | 섬 | test_known 끝 줄 '실패 37 · 목록 37 · 새로 깨짐 0 · 새로 고쳐짐 0' · exit 0 [잰] |
| 이름 검사 위반 0 · vendor 뺌은 vendor/ 만 | 섬 | name_policy '위반 0' [잰] · ':(exclude)vendor' 로 빠지는 파일 50 = vendor/ 50 [잰] · engine_build 글에 금지 이름 0 [잰] |
| README 꼬리표 커밋 · 본체 판 · 도구 판 | 섬 | v0.19.3 = 0fd32c1c… · rapier3d 0.30.1 · parry3d 0.25.3 · wasm-pack 0.12.1 · wasm-bindgen 0.2.100 · wasm-opt 111 · rustc 1.97.0 · rollup 3.2.5 · typescript 4.8.4 [잰] |
| README sha256 | 섬 | rapier.mjs·cjs 의 base64 를 풀어 셈 = bg.wasm = a5696ac3…66d5 (1485990 B) [잰] |
| 다시 빌드가 바이트까지 같음 (메모엔 '못 봄') | 섬 | 패치의 engine_build 로 README 차례대로 새로 돌림: lock-kept · wasm a5696ac3… · 나온 폴더가 vendor 와 package.json 빼고 같음 [잰] |
| 폰이 받는 크기 −111358 B | 섬 | dist 12221548→12110190 · PWA 494개 10636784→10525426 [잰] |
| 배포 길이 file: 의존으로 돎 | 섬 | checkout 이 vendor 를 가져옴 · npm ci 는 고리 · physics2 걸음은 .p2 안에서 따로 npm ci, 빌드 사본도 .p2/.tmp 라 .p2/node_modules(npm 0.19.3)를 씀 — 본판 node_modules 안 씀 [읽은] |
| README 7줄의 근거 문서 길 | 틀림(작음) | docs/strike/physics2_notes/r38_thrust_push_design.md 는 physics-2 가지에만 있고 main 나무에 없음 [잰] |

- 메모가 '돌고 있음'이라 한 npm test 와 2회째 다시 빌드는 이 기계가 다시 켜져(가동 15분) 멈춰 있었음 — 위 두 줄은 새로 돌린 것.
- 남은 일 없음. 대본 · 기록: `$S/r53/chk/{rebuild_chk.sh, hash_chk.sh, strip.mjs, norm.mjs, rebuild.log, hash_chk.log, known.txt, np.txt}`

**한 줄 결론 — 된다. 다만 README 7줄의 근거 문서를 'physics-2 가지의 …' 로 적거나 빼는 한 줄은 고치고 보낼 것.**
