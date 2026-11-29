#!/bin/bash
# 정직 심판(재는 사본 hon.mjs) — 칸 하나에 싸움 3 · 베기 8 · 서기 2
R=$S/r54; C=$1; O=$R/out/hon_$C; mkdir -p $O; cd $R/$C
H="nice -n 10 node $R/tools/hon.mjs --root=$R/$C"
for s in 7 8 9; do $H --scene=fight --weapon=longsword --weapon2=rapier --seed=$s --secs=30 --json=$O/fight_$s.json > $O/fight_$s.txt 2>&1; done
for w in longsword rapier; do
  for f in diagR vert horizR riseR; do $H --scene=stroke --weapon=$w --fam=$f --json=$O/stroke_${w}_$f.json > $O/stroke_${w}_$f.txt 2>&1; done
  $H --scene=stand --weapon=$w --json=$O/stand_$w.json > $O/stand_$w.txt 2>&1
done
nice -n 10 node tools/sim/swing_feel.mjs longsword --json=$O/swing_longsword.json > $O/swing_longsword.txt 2>&1
nice -n 10 node tools/sim/swing_feel.mjs rapier --json=$O/swing_rapier.json > $O/swing_rapier.txt 2>&1
date > $O/done
