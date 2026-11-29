#!/bin/bash
# 3d compat 꼴만: build-rust.sh -> gen_src.sh -> (fix_raw_file 3d 칸) -> rollup(3d) -> fix_raw_file(3d)
# 쓰는 법: build3d.sh <소스 뿌리> <내보낼 pkg 폴더>
set -e
SRC=$1; OUT=$2; HERE=$(cd $(dirname $0) && pwd)
export PATH=$HERE/cargo/bin:$HERE/node_modules/.bin:$PATH
cd $SRC/rapier-compat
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
NODE_PATH=$SRC/rapier-compat/node_modules npx rollup --config $HERE/rollup3d.config.js --bundleConfigAsCjs
echo 'export * from "./rapier_wasm3d"' > builds/$f/pkg/raw.d.ts
rm -rf $OUT; mkdir -p $OUT; cp -r builds/$f/pkg/. $OUT/
