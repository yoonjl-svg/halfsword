#!/bin/bash
# r45 빠른 줄 까닭 캐기 — 다시 돌림 (읽기 · 재기만 · nice 15 · 둘씩). S 는 환경 변수로 받음.
#  export S=<스크래치> ; bash $S/r45/run45.sh   → $S/r45/out/trace_<이름>.json · ana_<이름>.txt · exp_table 은 dig.md §3 의 node 한 줄로
set -u
H=$S/r45; O=$H/out; mkdir -p $O
run() { nice -n 15 node $H/trace45.mjs --out=$O --seeds=4001-4040 --w=rapier --hon=0 "$@" > $O/$(echo "$@" | sed 's/.*--tag=//').log 2>&1; }
run --root=$S/r43/cells/ai_line_m --tag=new & run --root=$S/r43/cells/main_fd98 --tag=base & wait
run --root=$S/r43/cells/ai_line_m --human=1 --tag=human & run --root=$S/r43/cells/ai_line_m --human=1 --pad=-0.22,0.26 --tag=h_ochsL & wait
run --root=$S/r43/cells/ai_line_m --human=1 --pad=0.02,0.52 --tag=h_tag & run --root=$H/cells/fin --tag=e1 & wait
run --root=$S/r43/cells/ai_line_m --exp=lungeoff --tag=e2 & run --root=$H/cells/capall --tag=e3 & wait
run --root=$H/cells/swax --tag=e4 & run --root=$H/cells/nowg --tag=e5 & wait
run --root=$H/cells/fin_swax --tag=e6 & wait
for t in new base e1 e2 e3 e4 e5 e6; do node $H/branch45.mjs $O/trace_$t.json > $O/branch_$t.txt; node $H/ana45.mjs --trace=$O/trace_$t.json --rows=$O/rows_$t.json > $O/ana_$t.txt; done
node $H/hold45.mjs $O/trace_new.json $O/trace_base.json $O/trace_human.json > $O/hold.txt
node $H/holdB45.mjs $O/trace_new.json $O/trace_e1.json $O/trace_e3.json $O/trace_e4.json > $O/holdB.txt
# 칸 만들기 (없을 때): cp -a $S/r43/cells/ai_line_m $H/cells/<칸> ; (cd $H/cells/<칸> && patch -p1 < $H/e1_fin.patch) 처럼 패치 하나씩
