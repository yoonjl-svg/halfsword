#!/bin/bash
# 선임의 재기 — 방향 없이 1.4(c14)도 새 576 판(offset 4000 ~ 4550)에: 앞의 792 판은 바탕이 낮게 나온 표본일 수 있어(바탕 1.04 → 새 판 1.18 넘어짐/판) '넘어짐 +15 %'가 그 탓인지 가림
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out9
L=()
for o in 4000 4050 4100 4150 4200 4250 4300 4350 4400 4450 4500 4550; do for c in c14; do
  [ -s $O/fall_${c}_$o.json ] && continue
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${c}_$o.json > $O/fall_${c}_$o.txt 2>&1")
done; done
printf '%s\n' "${L[@]}" | xargs -P 2 -d '\n' -I{} bash -c 'nice -n 15 bash -c "{}"'
date -u > $O/DONE11
