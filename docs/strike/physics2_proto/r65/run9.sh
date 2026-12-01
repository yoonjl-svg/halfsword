#!/bin/bash
# 선임의 재기 — 앞으로만 올린 칸에서 느는 '맞아서 넘어짐'이 싸움이 더 붙어서인지: 판마다 상처 · 죽음 · 넘어짐 (씨앗 4001-4192 · 192 판 · 바탕과 c14b)
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out8; mkdir -p $O
L=()
for c in base c14b; do for r in "4001 4096" "4097 4192"; do set -- $r
  L+=("node $S/r65/fight_tally.mjs $S/r65/$c $1 $2 > $O/ft_${c}_$1.txt 2>&1")
done; done
printf '%s\n' "${L[@]}" | xargs -P 4 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
