#!/bin/bash
# 혼자 돌림 · 세 바퀴 · 앞 일꾼과 다른 차례
S=$S
C=$S/r50/chk
while pgrep -f "node " >/dev/null; do sleep 5; done
: > $C/timing_chk.jsonl
orders=("it3 it2 it4" "it4 it3 it2" "it2 it4 it3")
for r in 0 1 2; do for c in ${orders[$r]}; do
  node $C/steptime2.mjs --root=$S/r50/$c --seeds=7,11,23,42 --secs=15 2>/dev/null | sed "s/^{/{\"round\":$r,\"load\":\"$(cut -d' ' -f1 /proc/loadavg)\",/" >> $C/timing_chk.jsonl
done; done
