#!/bin/bash
R=$S/r54; C=$1; O=$R/out/hon2_$C; mkdir -p $O; cd $R/$C
for s in 7 8 9; do nice -n 10 node $R/tools/hon.mjs --root=$R/$C --scene=fight --weapon=longsword --weapon2=rapier --seed=$s --secs=30 --json=$O/fight_$s.json > $O/fight_$s.txt 2>&1; done
for w in longsword rapier; do for f in diagR vert horizR riseR; do nice -n 10 node $R/tools/hon.mjs --root=$R/$C --scene=stroke --weapon=$w --fam=$f --json=$O/stroke_${w}_$f.json > $O/stroke_${w}_$f.txt 2>&1; done; done
date > $O/done
