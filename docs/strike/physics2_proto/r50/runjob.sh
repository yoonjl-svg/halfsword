#!/bin/bash
# 한 줄 = 칸 이름 · 일 이름 · 명령. 칸 나무에서 돌리고 기록은 out/<칸>_<일>.txt
S=$S
cell=$1; job=$2; shift 2
cd $S/r50/$cell || exit 1
t0=$(date +%s)
bash -c "$*" > $S/r50/out/${cell}_${job}.txt 2>&1
echo "$cell $job rc=$? $(( $(date +%s) - t0 ))s" >> $S/r50/out/done.log
