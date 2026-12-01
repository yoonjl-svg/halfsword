#!/bin/bash
# 선임의 가름 — 한도 1.4 에서 느는 넘어짐(기욺 판정 · 스스로 넘어짐)이 '설 몸을 판정이 넘어뜨린 것'인지: r58 의 반사실 대본을 두 칸의 안 본 판(offset 9760 · 24 판 / offset 9930 · 48 판)에 돌림 (판마다 첫 판정만 · 판정을 2 s 버렸을 때 서 있는지)
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out4; CF=/home/user/halfsword/docs/strike/physics2_proto/r58/cf.mjs
L=()
for c in c14 base; do
  L+=("node $CF $S/r65/$c --fights=48 --offset=9930 --json=$O/cf_${c}_9930.json > $O/cf_${c}_9930.txt 2>&1")
  L+=("node $CF $S/r65/$c --fights=24 --offset=9760 --json=$O/cf_${c}_9760.json > $O/cf_${c}_9760.txt 2>&1")
done
printf '%s\n' "${L[@]}" | xargs -P 2 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
