#!/bin/bash
S=$S/r64
c=$1; off=$2; mkdir -p $S/out/$c; cd $S/$c
nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=$off --rows --all --mech --json=$S/out/$c/fc_$off.json > $S/out/$c/fc_$off.txt 2>&1
echo "fc $c $off done"
