#!/bin/bash
# 선임의 가름 — 한도 1.4 에서 스스로 넘어지는 일이 정말 느는가: 싸움 넘어짐을 안 본 판 144 판 더(offset 9100 · 9200 · 9300 · 48 판씩 — 이 견줌에는 안 쓴 씨앗) · 가운데 값 1.25 칸도 같은 판에 · 1.25 의 걷기 빠르기(긴칼 · 흔듦 9701-9708)
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out5; SP=/home/user/halfsword/docs/strike/physics2_proto/r57/feet/speed.mjs
L=()
for o in 9100 9200 9300; do for c in base c14 c125; do
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${c}_$o.json > $O/fall_${c}_$o.txt 2>&1")
done; done
for c in c125; do for o in 9760 9930; do n=48; [ $o = 9760 ] && n=24
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=$n --offset=$o --rows --all --mech --json=$O/fall_${c}_$o.json > $O/fall_${c}_$o.txt 2>&1")
done; done
L+=("node $SP --root=$S/r65/c125 --scene=walk --weapon=longsword --variants=9701-9708 > $O/sp_c125_longsword_walk.txt 2>&1")
printf '%s\n' "${L[@]}" | xargs -P 3 -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
date -u > $O/DONE
