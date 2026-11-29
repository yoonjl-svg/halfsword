#!/bin/bash
# 엔진 묶음 3d compat 꼴만 빌드: build-rust.sh -> gen_src.sh 의 3d 칸 -> rollup(3d) -> raw.d.ts
# 쓰는 법: build3d.sh <소스 뿌리> <내보낼 pkg 폴더> [도구 폴더]
#   도구 폴더: cargo/bin(wasm-pack · wasm-bindgen) 과 node_modules/.bin(wasm-opt) 이 있는 곳. 없으면 PATH 의 것을 쓴다
#   소스 뿌리는 꼬리표 v0.19.3 + binding.patch + prepare_builds(dim3 · non-deterministic) + rapier-compat 의 npm ci 를 마친 상태
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=$(cd "$1" && pwd); mkdir -p "$2"; OUT=$(cd "$2" && pwd)
if [ -n "$3" ]; then T=$(cd "$3" && pwd); export PATH=$T/cargo/bin:$T/node_modules/.bin:$PATH; fi
cd "$SRC/rapier-compat"
rm -rf gen2d gen3d builds
./build-rust.sh -d 3 -f non-deterministic
# gen_src.sh 의 gen_js "3d" 와 같은 일 (원 대본은 2d 칸까지 요구해 멈춘다)
mkdir -p gen3d; cp -r ../src.ts/* gen3d; rm -f gen3d/raw.ts gen3d/init.ts; cp -r ./src3d/* gen3d
find gen3d/ -type f -print0 | LC_ALL=C xargs -0 sed -i.bak '\:#if DIM2:,\:#endif:d'
find gen3d/ -type f -name '*.bak' | xargs rm
f=3d
mkdir -p ./builds/$f/pkg/
cp ./builds/$f/wasm-build/rapier_wasm* ./builds/$f/pkg/
cp -r ./gen3d ./builds/$f/
cp ./tsconfig.common.json ./tsconfig.json ./builds/$f/
cp ./tsconfig.pkg3d.json ./builds/$f/tsconfig.pkg.json
sed -i.bak 's/import.meta.url/"<deleted>"/g' ./builds/$f/pkg/rapier_wasm3d.js
find ./builds/$f/pkg/ -type f -name '*.bak' | xargs rm -f
NODE_PATH=$SRC/rapier-compat/node_modules npx rollup --config "$HERE/rollup3d.config.js" --bundleConfigAsCjs
echo 'export * from "./rapier_wasm3d"' > builds/$f/pkg/raw.d.ts
rm -rf "$OUT"; mkdir -p "$OUT"; cp -r builds/$f/pkg/. "$OUT/"
sha256sum "$OUT/rapier_wasm3d_bg.wasm"
