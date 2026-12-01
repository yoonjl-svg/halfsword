#!/bin/bash
# 선임의 안 본 판 판정 — 판 수를 늘림: 안 본 판 24 판에서 밀치기가 바탕 21 · 1.4 는 15 로 앞의 결과(4 → 17)와 거꾸로 나와, 판마다 0 이 대부분이고 몇 판에 몰리는 값이라 24 판으로는 못 가름 → 밀치기 96 판(씨앗 9825-9920) · 싸움 넘어짐 48 판(offset 9930) 을 두 칸에 더 잼
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out3
L=()
for c in base c14; do
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=48 --offset=9930 --rows --all --mech --json=$O/fall_${c}_9930.json > $O/fall_${c}_9930.txt 2>&1")
done
for c in base c14; do
  L+=("node $S/r64/probe/close_count2.mjs $S/r65/$c 30 9825 9920 > $O/cc_${c}_9825.txt 2>&1")
done
printf '%s\n' "${L[@]}" | xargs -P 2 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
