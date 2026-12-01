#!/bin/bash
# 네 칸 × 씨앗 두 묶음 (A 4001-4040 · B 7001-7020,8001-8020) · 장면 s 선 / w 걸어옴 · node m.sh <칸 경로> <이름> [더 장면]
cd "$(dirname "$0")"; mkdir -p out; R=$1; N=$2; SC=${3:-"s w"}
jobs=()
for w in rapier longsword; do for m in $SC; do for g in ${GS:-A B}; do
  sd=4001-4040; [ $g = B ] && sd=7001-7020,8001-8020
  x=""; case $m in w) x="--walk=1";; back) x="--walk=-1";; fallE) x="--ev=fallE";; fallP) x="--ev=fallP";; deep) x="--gapAdd=-0.15";; mut) x="--ev=mutual";; push) x="--walk=1.6";; esac
  jobs+=("nice -n 10 node pull5.mjs --root=$R --w=$w $x --cfAt=stop --seeds=$sd --post=2.5 --postRun=3.2 --json=out/${N}_${w}_${m}_$g.json > /dev/null 2>out/${N}_${w}_${m}_$g.err")
done; done; done
printf '%s\n' "${jobs[@]}" | xargs -P ${P:-2} -I{} bash -c "{}"
