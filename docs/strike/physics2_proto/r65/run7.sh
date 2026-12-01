#!/bin/bash
# 선임의 가름 — 한도 1.4 의 넘어짐을 못박기: 216 판으로는 모든 넘어짐 240 → 266(z 1.4) · 스스로 52 → 73(z 1.8)이라 못 가름 → 576 판 더(48 판 × 12 묶음 · 이 견줌과 한도 값을 고르는 데 안 쓴 씨앗) · 바탕과 1.4 두 칸
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out6
L=()
for o in 9000 9050 9150 9250 9350 9400 9450 9550 3000 3100 3200 3300; do for c in base c14; do
  [ -s $O/fall_${c}_$o.json ] && continue
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${c}_$o.json > $O/fall_${c}_$o.txt 2>&1")
done; done
printf '%s\n' "${L[@]}" | xargs -P 4 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
