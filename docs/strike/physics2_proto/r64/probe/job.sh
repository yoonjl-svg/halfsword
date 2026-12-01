#!/bin/bash
# 한 칸의 A1 · A2 · A3(빠르기 장면) 재기 — 나온 것 $S/r64/out/<칸>/
S=$S/r64
c=$1; o=$S/out/$c; mkdir -p $o; cd $S
nice -n 10 ./probe/tests9.sh $S/$c $o/t > $o/tests9.txt 2>&1
nice -n 10 node probe/m1.mjs $S/$c 1-1 > $o/m1.json 2>/dev/null
for sc in walk run back; do for w in longsword rapier; do nice -n 10 node speed1.mjs --root=$S/$c --scene=$sc --weapon=$w --variants=0-7 2>/dev/null | tail -1 > $o/sp_${sc}_$w.json; done; done
(cd $S/$c && nice -n 10 node tools/sim/honesty64.mjs --scene=stand,walk,run,dig,fight --json=$o/hon.json > $o/hon.txt 2>&1)
nice -n 10 node probe/close_count2.mjs $S/$c 30 1 12 > $o/close.jsonl 2>/dev/null
echo done > $o/DONE
