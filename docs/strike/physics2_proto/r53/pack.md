# r53 엔진 묶음 바꿈 꾸러미

| 항목 | 값 | 판정 |
|---|---|---|
| 묶음 | vendor/rapier3d-compat = r51/pkg · 판 0.19.3-motorcap.1 · package.json 칸 npm 것과 같음(판만 다름) [잰] | 됨 |
| 파일 이름 | npm 50 개 = vendor 50 개 · 빠진 것 0 · 더 있는 것 0 [잰] | 같음 |
| lock | npm install · 엔진 줄만 바뀜(+8 −5) · 다른 의존 판 그대로 [잰] | 됨 |
| 이름 검사 | vendor 의 rapier.mjs · cjs 1 줄씩 걸림 → forbidden_names.mjs EXCLUDE 에 vendor 한 줄 → 위반 0 [잰] | 됨 |
| 1800 스텝 해시 | 씨앗 7 · 23: base = clean, 스텝마다 같음(끝 d0b1a47fcdbd · 3b9c59812024) [잰] | 같음 |
| 지문 | clean 의 fp.json = $S/r52/out/fp.json 바이트까지 같음 [잰] | 같음 |
| npm ci · build | clean · base 둘 다 됨 [잰] | 됨 |
| 크기 | dist 12221548 → 12110190 (−111358) · PWA 목록 494 개 10636784 → 10525426 (−111358) · main.js 3727554 → 3616196 (gzip 1391912 → 1355743) [잰] | 작아짐 |
| npm test | 끝나기 전에 메모를 씀 — $S/r53/chk/tests.txt 를 볼 것 | 못 봄 |
| 다시 빌드 | 1 회째: wasm b4085ffc… ≠ a5696ac3… (Cargo.lock 이 새 판으로 다시 잡힘 · 0.2.21→0.2.22 따위 472 줄 차이) → 차례를 고쳐 2 회째 돌는 중 | 다름 / 못 봄 |

## 바뀐 파일 (색인 · 커밋 안 함 · 패치 $S/r53/engine_swap.patch)
- package.json 545 · package-lock.json 29614 · tools/text/forbidden_names.mjs 3011
- tools/engine_build/: README.md · build3d.sh 1725 · rollup3d.config.js 3026 · binding.patch 603 · Cargo.build.lock 44385 · tools/package.json 271 · tools/package-lock.json 648
- vendor/rapier3d-compat/ 50 파일 7904568 B (rapier.mjs 2127361 · rapier.cjs 2129728 · wasm 1485990 · .map 792536 + 792899 — npm 에도 .map 있어 둠)

## 다시 빌드
- 1 회째: Cargo.build.lock 을 prepare_builds 앞에 덮음 → cargo 가 없는 칸을 지우고 새 판으로 다시 잡아 wasm 이 다름. lock 을 prepare_builds 뒤에 덮으면 그대로 남음(cargo metadata 로 확인)[잰] → README 차례 고침
- 2 회째: $S/r53/rebuild.sh (결과 $S/r53/rebuild/build1.log · out) — 이 메모 때 끝나지 않음
- 다시 쓴 것: 소스 git 개체 $S/r51/src(복제) · 도구 $S/r51/tools(wasm-pack · wasm-bindgen · wasm-opt) · ~/.cargo 내려받기 캐시. 대상 폴더는 새로
- vendor 에는 $S/r51/pkg 것을 둠

## 배포 길 [읽은]
- deploy.yml: npm ci → file: 의존은 node_modules 에 vendor 로 잇는 고리(clean 에서 확인) · 고칠 것 없음
- tools/pwa/build.mjs · tools/saengsa_page: 엔진 경로를 안 가리킴 · tools/physics2_page 는 본판에 없음(physics-2 의 고정 커밋을 따로 받아 npm 0.19.3 을 씀 — 이 변경과 따로)

## 다시 돌리는 명령
- `$S/r53/trees.sh` (base · clean 나무 + ci + build) · `node $S/r53/sizes.mjs $S/r53/base $S/r53/clean`
- `$S/r53/evid.sh` (clean 에서 npm test · 지문) · 해시: same_path_n.mjs <나무> raw 1800 <7|23>
- `$S/r53/rebuild.sh`

## 못 한 것 · 걸리는 것
- npm test 결과와 2 회째 다시 빌드의 sha256 을 메모에 못 넣음(돌는 중)
- clean 나무는 README 차례 고치기 전 패치로 만듦(차이는 README 한 줄뿐)
- wasm-pack · wasm-opt 은 r51 에서 깐 것을 다시 씀 — README 의 cargo install 차례는 이번에 안 돌림
