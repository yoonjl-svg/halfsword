#!/bin/bash
# 선임이 대본으로 재는 것 둘: (가) 약화 배율 변경을 안 본 판(9701-9740 줄)으로 (나) 걷는 한도 1.4 만 올린 칸의 밀치기 수(AI 싸움 24 판)
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out
( cd $S/r65/base && nice -n 10 node $S/r62/tools/f1.mjs --root=. --seeds=9701-9740 --json=$O/f1_base_9701.json > $O/f1_base.log 2>&1 ) &
( cd $S/r62/repo && nice -n 10 node $S/r62/tools/f1.mjs --root=. --seeds=9701-9740 --json=$O/f1_new_9701.json > $O/f1_new.log 2>&1 ) &
( nice -n 10 node $S/r64/probe/close_count2.mjs $S/r65/base 30 1 24 > $O/cc_base.txt 2>&1 ) &
wait
( nice -n 10 node $S/r64/probe/close_count2.mjs $S/r65/c14 30 1 24 > $O/cc_c14.txt 2>&1 ) &
( cd $S/r65/c14 && nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=600 --rows --all --mech --json=$O/fall_c14_600.json > $O/fall_c14_600.txt 2>&1 ) &
( cd $S/r65/base && nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=600 --rows --all --mech --json=$O/fall_base_600.json > $O/fall_base_600.txt 2>&1 ) &
wait
date -u > $O/DONE
tail -3 $O/cc_base.txt; tail -3 $O/cc_c14.txt
