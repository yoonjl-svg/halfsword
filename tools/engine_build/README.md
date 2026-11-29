# 엔진 묶음 맞춤 빌드 (0.19.3 + 부름 하나)

| 항목 | 값 |
|---|---|
| 무엇 | `vendor/rapier3d-compat/` = 엔진 묶음 0.19.3 에 부름 하나(`jointConfigureMotorMaxForce`)만 더한 빌드 · 판 표시 `0.19.3-motorcap.1` |
| 왜 | 값까지만 버티고 넘으면 내주는 관절 모터는 엔진의 풀이 안에 있어야 한다. 본체(0.30.1)에 축마다 모터 힘 상한이 있으나 0.19.3 묶음이 그 부름을 열지 않았다 |
| 안 부르면 | 판이 지금(npm 0.19.3)과 같다 — 싸움 씨앗 7 · 23 · 11, 서기 씨앗 11 각 1800 스텝의 상태가 스텝마다 같음 · 단위 시험 아는 깨짐 대조 새로 깨짐 0 · 새로 고쳐짐 0 · 넘어짐 48 판 같음 · 지문 글자까지 같음 [잰 — physics-2 가지의 docs/strike/physics2_notes/r38_thrust_push_design.md §14-1 · §14-4] |
| 원본 소스 | https://github.com/dimforge/rapier.js 꼬리표 `v0.19.3` = 커밋 `0fd32c1cbbc7018af36f09b190c16ce72fbb9301` · 본체 크레이트 rapier3d 0.30.1 |
| 차이 | `binding.patch` — `src/dynamics/impulse_joint.rs` 에 함수 하나 +10 줄. 겉 층(src.ts)은 그대로 |
| wasm sha256 | `a5696ac33af21b53bbb6049ad0a42c5bad96ab0228496380b9e3caa05a6866d5` (npm 0.19.3 의 wasm 과 바이트는 다르다 — 도구 판이 달라서. 같다고 한 것은 판의 길) |

## 쓰는 법
`world.impulseJoints.raw.jointConfigureMotorMaxForce(joint.handle, axis, F)` — axis LinX=0 LinY=1 LinZ=2 AngX=3 AngY=4 AngZ=5 · F 는 N 또는 N·m · 되돌리기는 f32 최대값 `3.4028234663852886e38`(엔진 기본값). `configureMotor*` 를 다시 불러도 상한은 남는다.

## 도구 판
rustc 1.97.0 (wasm32-unknown-unknown · rust-toolchain 파일 없음) · wasm-pack 0.12.1 · wasm-bindgen-cli 0.2.100 (둘 다 cargo install) · wasm-opt version_111 (npm `binaryen@111.0.0`, `tools/package-lock.json`) · rollup 3.2.5 · typescript 4.8.4 (rapier-compat 의 package-lock 그대로) · node 22

## 파일
- `binding.patch` 차이 · `build3d.sh` 3d compat 꼴만 빌드 · `rollup3d.config.js` 원 설정의 3d 칸만
- `Cargo.build.lock` 빌드 때의 Cargo.lock (원 lock 이 parry3d 0.25.2 라 Cargo.toml 의 ^0.25.3 과 안 맞아 cargo 가 고친 것)
- `tools/package.json` · `tools/package-lock.json` wasm-opt 받기

## 다시 빌드하는 차례
```
git clone https://github.com/dimforge/rapier.js src && cd src && git checkout v0.19.3
git apply <저장소>/tools/engine_build/binding.patch
cargo run -p prepare_builds -- -d dim3 -f non-deterministic
cp <저장소>/tools/engine_build/Cargo.build.lock Cargo.lock   # prepare_builds 뒤에 (먼저 덮으면 cargo 가 없는 칸을 지우고 새 판으로 다시 잡는다)
(cd rapier-compat && npm ci)
cargo install wasm-pack@0.12.1 wasm-bindgen-cli@0.2.100 --root <도구>/cargo
cp <저장소>/tools/engine_build/tools/package*.json <도구>/ && (cd <도구> && npm ci)
<저장소>/tools/engine_build/build3d.sh <src> <나온 폴더> <도구>    # 끝에 wasm sha256 을 찍는다
```
- 나온 폴더의 파일을 `vendor/rapier3d-compat/` 에 덮되 `package.json` 은 남긴다(npm 0.19.3 것과 칸이 같고 판 표시만 다름 — 빌드가 내는 것엔 `"type":"module"` 이 없다)
- 그다음 저장소에서 `npm install` 로 package-lock.json 을 다시 낸다
