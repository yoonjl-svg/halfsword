#!/bin/bash
# README 차례대로 다시 빌드 (소스는 r51/src 의 git 개체에서 복제 · 도구는 r51/tools 것 다시 씀)
set -e
S=$(cd $(dirname $0)/.. && pwd); E=$S/r53/repo/tools/engine_build; W=$S/r53/rebuild
cd $W; rm -rf src out; mv -f build.log build1.log 2>/dev/null || true
git clone -q $S/r51/src src; cd src
git checkout -q v0.19.3; git rev-parse HEAD
git apply $E/binding.patch
nice -n 10 cargo run -q -p prepare_builds -- -d dim3 -f non-deterministic
cp $E/Cargo.build.lock Cargo.lock
(cd rapier-compat && nice -n 10 npm ci --no-audit --no-fund)
nice -n 10 $E/build3d.sh $W/src $W/out $S/r51/tools
cd $W/src; git status --short; cmp Cargo.lock $E/Cargo.build.lock && echo lock-kept
