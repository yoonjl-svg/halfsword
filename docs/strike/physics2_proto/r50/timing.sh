#!/bin/bash
# 혼자 돌림: 다른 node 일이 없을 때만. 8 바퀴 × 칸 셋 · 차례를 돌려 가며 · 첫 바퀴는 데우기
S=$S
cd $S/r50
while pgrep -f "node " >/dev/null; do sleep 5; done
: > out/timing4.jsonl
orders=("it2 it3 it4" "it3 it4 it2" "it4 it2 it3" "it4 it3 it2" "it2 it4 it3" "it3 it2 it4" "it2 it3 it4" "it4 it2 it3")
for r in 0 1 2 3 4 5 6 7; do for c in ${orders[$r]}; do
  node steptime.mjs --root=$S/r50/$c --seeds=7,11,23,42 --secs=15 2>/dev/null | sed "s/^{/{\"round\":$r,/" >> out/timing4.jsonl
done; done
