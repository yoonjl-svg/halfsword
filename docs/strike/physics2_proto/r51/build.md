# r51 · 관절 모터 힘 상한 열기 — 빌드 메모

| 단계 | 값 | 판정 |
|---|---|---|
| G0 본체 | rapier3d 0.30.1 에 `JointMotor.max_force` 있음 · 풀이가 모터 충격량을 ±max_force·dt 로 자름 · 선형/회전 축 모두 [읽은] | 있음 |
| G1 빌드 | 부름 하나 `jointConfigureMotorMaxForce(handle, axis, maxForce)` · 차이 +10 줄(patch 20 줄) · 3d compat 꼴 빌드 됨 [잰] | 됨 |
| G2 안 쓸 때 | 씨앗 7 · 23 × 1800 스텝: npm 0.19.3 = pkg_plain = pkg, 스텝마다 해시 같음(끝 d0b1a47fcdbd · 3b9c59812024) [잰] | 같음 |
| 정보 0.21.0 | 이미 열림: 안쪽 `jointSetMotorMaxForce` · 겉 `setMotorMaxForce` · 지금 묶음과 1 스텝째부터 다름 [잰] | 열림·다름 |
| 쓰는 법 | 빠르기 목표 0 · F=10: 0.8F 서고(1.5e-5) 1.2F 가고(7.6394 = 기대 7.6394) · 회전도 같음 [잰] | 됨 |

## G0 본체의 줄 (`~/.cargo/registry/src/*/rapier3d-0.30.1/src/dynamics/`) [읽은]
- `joint/generic_joint.rs:199` 필드 `max_force` · `:213` 기본값 `Real::MAX` · `:232` `max_impulse: self.max_force * dt` · `:506-507` `set_motor_max_force(axis, f)`
- `joint/generic_joint.rs:523-538` `set_motor` 는 max_force 를 건드리지 않음 → 빠르기/자리 모터를 다시 걸어도 상한 남음
- `solver/joint_constraint/joint_velocity_constraint.rs:167-192` 축마다 `motor_angular`/`motor_linear` 에 `motors[i].motor_params(dt)` · `:214-220` 묶인 선형 축은 첫 축의 값
- `solver/joint_constraint/joint_constraint_builder.rs:408`(선형) `:477`(묶인 선형) `:649`(회전) `impulse_bounds = [-max_impulse, max_impulse]`
- `joint_velocity_constraint.rs:108-109` 풀이 반복마다 누적 충격량을 그 범위로 clamp → '값까지 버티고 넘으면 내줌'이 풀이 안에 있음
- 다관절(multibody) 길: `generic_joint_constraint_builder.rs:529 · 681` 같은 자름

## G1 차이 · 도구 [잰]
- `$S/r51/binding.patch`: `src/dynamics/impulse_joint.rs` 에 `jointConfigureMotor` 바로 뒤 함수 하나(+10 줄). 겉 층(src.ts) 안 바꿈 → `world.impulseJoints.raw` 로 부름
- Cargo.lock: 빌드 때 cargo 가 고침(parry3d 0.25.2→0.25.3 · 3d 밖 꾸러미 정리). 이유: 그 판의 Cargo.toml.tera 가 `parry3d ^0.25.3` 을 요구하는데 lock 은 0.25.2. patch 에는 넣지 않음
- rust-toolchain 파일 없음 → rustc 1.97.0 · wasm32-unknown-unknown. (npm 0.19.3 의 wasm 속 경로는 rustc 커밋 1159e78c4 = 1.90 계열로 보임 [어림], wasm-bindgen 크레이트 0.2.100)
- wasm-pack 0.12.1 · wasm-bindgen-cli 0.2.100 (둘 다 cargo install) · wasm-opt version_111 (npm `binaryen@111.0.0`, wasm-pack 0.12.1 이 받으려던 판과 같은 판의 JS 빌드) · rollup 3.2.5 · typescript 4.8.4 · node 22.23.5
- sha256 wasm: pkg `a5696ac33af21b53bbb6049ad0a42c5bad96ab0228496380b9e3caa05a6866d5` · pkg_plain `12b2081abc653bb92b3f2a039701da42a461843ed783744a53d032ee43ccb9c2` · npm 0.19.3 `1ce1c8c4036b4dcd3bde86c6efdb0f270cf5e274979b1de6ab8052947ef166c5` (바이트는 다르나 G2 해시는 같음)
- pkg_plain 대 npm: 파일 이름 같음 · 안쪽 d.ts 의 메서드 이름 모음 같음(차례만 다름). package.json 에 `"type":"module"` 없음과 키 차례 다름 — 게임은 `rapier.mjs` 를 경로로 import 하므로 영향 없음

## 다시 빌드하는 명령
```
cd $S/r51/src && git checkout v0.19.3 -- . && git apply ../binding.patch   # pkg_plain 은 apply 빼고
cargo run -p prepare_builds -- -d dim3 -f non-deterministic
(cd rapier-compat && npm ci)
$S/r51/tools/build3d.sh $S/r51/src $S/r51/pkg        # 빌드 기록은 파일로
```
- `tools/build3d.sh` = build-rust.sh -d 3 -f non-deterministic → gen_src.sh 의 3d 칸 → rollup(3d 만, `tools/rollup3d.config.js`) → raw.d.ts. 원 gen_src.sh 와 rollup 설정은 2d·deterministic·simd 6 칸을 다 요구해 3d 만 뽑아 씀
- G2: `$S/r51/chk/run_g2.sh` (칸 `$S/r51/g2/{npm,plain,pkg}` · 대본 `chk/same_path_n.mjs` = r50 same_path 꼴, 길이를 스텝 수로)
- 쓰는 법: `node $S/r51/use.mjs [pkg 경로]` · 되돌리기는 `3.4028234663852886e38`(f32 최대 = 엔진 기본값)

## 못 한 것 · 막힌 것
- npm `wasm-pack` 설치: 꾸러미가 안쪽에서 낡은 HTTP 방식으로 받으려다 프록시 405 → cargo install 로 돌아감
- wasm-pack 이 받는 binaryen 미리 빌드한 바이너리: 받고 돌리는 일이 이 기계의 권한 검사에서 막힘 → npm binaryen@111(같은 판) 로 대신. 우회하지 않음
- 단위 시험 견주기: G2 해시가 세 칸 모두 같아서 돌리지 않음
- npm 과 같은 rustc(1.90 계열)로 다시 빌드: 해시가 같아 필요 없어 안 함
- 0.21.0 은 꾸러미 꼴이 다름(dist/ 아래) → `$S/r51/latest/flat` 에 펴서 같은 경로로 돌림. 갈리는 까닭은 안 봄
