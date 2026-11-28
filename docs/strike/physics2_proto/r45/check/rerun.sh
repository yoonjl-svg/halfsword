#!/bin/bash
# 반박 재기: 핵심 칸 다시 돌림 (nice 15 · 둘씩). S 는 환경 변수.
set -u
H=$S/r45; O=$S/r45c/out
run() { nice -n 15 node $H/trace45.mjs --out=$O --seeds=4001-4040 --w=rapier --hon=0 "$@" > $O/$(echo "$@" | sed 's/.*--tag=//').log 2>&1; }
run --root=$S/r43/cells/ai_line_m --tag=new & run --root=$H/cells/fin --tag=e1 & wait
run --root=$H/cells/swax --tag=e4 & run --root=$H/cells/fin_swax --tag=e6 & wait
echo done > $O/DONE
