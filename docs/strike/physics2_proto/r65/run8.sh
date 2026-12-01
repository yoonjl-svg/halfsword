#!/bin/bash
# 선임의 재기 — 뒷걸음은 두고 앞으로만 올린 칸(c14b): B3(한도 1.1 로 되돌린 칸 c11b 가 바탕과 같은 판) → B2(빠르기) → B1(같은 792 판의 넘어짐)
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out7; SP=/home/user/halfsword/docs/strike/physics2_proto/r57/feet/speed.mjs
L=()
L+=("cd $S/r65/c11b && node tools/sim/fall_context.mjs --fights=24 --offset=9760 --rows --all --mech --json=$O/fall_c11b_9760.json > $O/fall_c11b_9760.txt 2>&1")
L+=("node $SP --root=$S/r65/c14b --scene=walk --weapon=longsword --variants=9701-9708 > $O/sp_c14b_longsword_walk.txt 2>&1")
L+=("node $SP --root=$S/r65/c14b --scene=back --weapon=longsword --variants=9701-9708 > $O/sp_c14b_longsword_back.txt 2>&1")
L+=("node $SP --root=$S/r65/c14b --scene=back --weapon=rapier --variants=9701-9708 > $O/sp_c14b_rapier_back.txt 2>&1")
for o in 9760 9930 9100 9200 9300 9000 9050 9150 9250 9350 9400 9450 9550 3000 3100 3200 3300; do n=48; [ $o = 9760 ] && n=24
  L+=("cd $S/r65/c14b && node tools/sim/fall_context.mjs --fights=$n --offset=$o --rows --all --mech --json=$O/fall_c14b_$o.json > $O/fall_c14b_$o.txt 2>&1")
done
printf '%s\n' "${L[@]}" | xargs -P 4 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
