# Modifications / 고친 내용

This directory is a **modified build** of `@dimforge/rapier3d-compat` 0.19.3, distributed under the Apache License 2.0 (full text: `LICENSE` in this directory).

- Upstream source: https://github.com/dimforge/rapier.js — tag `v0.19.3`, commit `0fd32c1cbbc7018af36f09b190c16ce72fbb9301` (engine crate rapier3d 0.30.1). The upstream repository has no NOTICE file.
- What changed: one added binding, `jointConfigureMotorMaxForce`, in `src/dynamics/impulse_joint.rs` (+10 lines). The patch is `tools/engine_build/binding.patch` in this game's repository. The TypeScript layer is unchanged.
- Every file in this directory is a build output of that patched source (`rapier_wasm3d_bg.wasm`, `rapier_wasm3d.js`, `rapier.mjs`, `rapier.cjs`, type files). `package.json` is the upstream one with the version marked `0.19.3-motorcap.1`.
- Modified: 2026-11-29. How to rebuild, tool versions and the wasm sha256: `tools/engine_build/README.md`.

엔진 묶음 0.19.3 에 관절 모터 힘 상한 부름 하나(`jointConfigureMotorMaxForce`)만 더한 빌드입니다. 원본 · 차이 · 다시 빌드하는 차례는 위와 `tools/engine_build/README.md` 에 있습니다. 라이선스 전문은 같은 폴더의 `LICENSE` 입니다.
