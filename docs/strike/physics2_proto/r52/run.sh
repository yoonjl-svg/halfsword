#!/bin/bash
# 맞춤 빌드(새 부름은 안 부름)로 본판의 시험 전체 · 넘어짐 48 판 · 지문을 돌려 바탕(지금 묶음)과 견줌
S=$(cd $(dirname $0)/.. && pwd); O=$S/r52/out; C=$S/r52/cell_pkg; B=$S/r43/judge/new
cd $C
( nice -n 10 node tools/sim/test_known.mjs > $O/tests.txt 2>&1; echo "tests exit $?" > $O/tests.exit ) &
( nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=0 --rows --all --mech --json=$O/fall_0.json > $O/fall_0.txt 2>&1 ) &
( nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=300 --rows --all --mech --json=$O/fall_300.json > $O/fall_300.txt 2>&1 ) &
wait
nice -n 10 node /home/user/halfsword/docs/strike/physics2_proto/r23/fp_compare.mjs --root=. --json=$O/fp.json > $O/fp.txt 2>&1
{
  date -u
  cat $O/tests.exit; grep '^# 아는 깨짐 대조' $O/tests.txt; grep -c '^# 새로' $O/tests.txt
  grep '^# 새로' $O/tests.txt | head -10
  node $S/r52/cmp.mjs $B/fall_0.json $O/fall_0.json '넘어짐 offset 0'
  node $S/r52/cmp.mjs $B/fall_300.json $O/fall_300.json '넘어짐 offset 300'
  node $S/r52/cmp.mjs $B/fp.json $O/fp.json '지문'
} > $O/summary.txt 2>&1
cat $O/summary.txt
