#!/bin/bash
# 깨끗한 본판 나무 둘(base = 그대로 · clean = 패치 댐)을 만들고 npm ci · npm run build
S=$(cd $(dirname $0)/.. && pwd); C=22eba4e3f2ea95c05cee472c1537eec4d3adb8c0
for t in base clean; do
  rm -rf $S/r53/$t; mkdir -p $S/r53/$t; cd $S/r53/$t
  git -C /home/user/halfsword archive $C | tar x; git init -q; git add -A; git -c user.name=t -c user.email=t@t commit -qm base
  if [ $t = clean ]; then git apply $S/r53/engine_swap.patch && echo applied; git add -A; fi
  ( nice -n 10 npm ci --no-audit --no-fund > $S/r53/$t.ci.log 2>&1; echo "ci exit $?";
    nice -n 10 npm run build > $S/r53/$t.build.log 2>&1; echo "build exit $?" ) > $S/r53/$t.exit 2>&1 &
done
wait; cat $S/r53/base.exit $S/r53/clean.exit
