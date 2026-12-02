#!/bin/bash
# 선임의 재기 — 앞으로만 올린 칸(c14b)을 새 576 판에(offset 4000 ~ 4550 · 열두 묶음 · 이 견줌에 안 쓴 씨앗) · 바탕과 짝지음 · 말씀을 기다리는 동안 값만 재 둠
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out9
L=()
for o in 4000 4050 4100 4150 4200 4250 4300 4350 4400 4450 4500 4550; do for c in base c14b; do
  [ -s $O/fall_${c}_$o.json ] && continue
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${c}_$o.json > $O/fall_${c}_$o.txt 2>&1")
done; done
printf '%s\n' "${L[@]}" | xargs -P 2 -d '\n' -I{} bash -c 'nice -n 15 bash -c "{}"'
date -u > $O/DONE
