#!/bin/bash
# 넘어짐 48 판 (긴칼 · 레이피어만) — 칸 하나 · offset 둘을 나란히
S=$S; R=$S/r54; C=$1
cd $R/$C
for o in 0 300; do
  nice -n 10 node $S/r54/tools/fall_cost.mjs --root=$R/$C --fights=24 --offset=$o --fightWeapons=longsword,rapier --rows --all --mech --json=$R/out/fall_${C}_$o.json > $R/out/fall_${C}_$o.txt 2>&1 &
done
wait
