#!/bin/bash
# fight_sum.sh — 싸움 묶음(표준 1152 · 결투 1728 · 여섯 칸)의 값을 한 파일로 모음(재기만 · r96 의 게이지 표를 낸 명령을 대본으로 굳힘)
#  bash fight_sum.sh <바탕 결과 폴더> <후보 결과 폴더> <모을 임시 폴더> <후보 이름> "<머리글>"   (결과 폴더 = std · cells 를 가진 곳 · 저장소 뿌리에서 부름)
B=$1; C=$2; T=$3; L=$4; H=$5
mkdir -p $T; rm -f $T/*
for f in $C/std/fall_aid_*.json $C/std/dt_aid_*.txt; do b=$(basename $f); ln -s $f $T/$b; ln -s $B/std/$b $T/$(echo $b | sed 's/_aid_/_cand_/'); done
echo "$H"
node docs/strike/physics2_proto/r77/sum_all.mjs $T cand aid 2>&1 | sed "s/cand → aid/바탕 → $L/"
echo; echo "## 여섯 칸(192 판씩 · 섞은 칸 1152)"
for p in ls5 lsd rap zw uch mix; do echo "# $p"; node docs/strike/physics2_proto/r85/cells2.mjs $B/cells $p $C/cells $p 2>&1 | grep -E 'falls|deaths|shoves|press|atkThrust|wStab' | cut -c1-150 | sed -E 's/ —$/ (변화 아님)/'; done
echo; echo "## 넘어짐의 까닭별(표준 1152 판 · 바탕 / $L)"
python3 docs/strike/physics2_proto/r96/fall_split.py $B/std aid 2>&1 | sed -n '1p;3,4p' | cut -c1-400
python3 docs/strike/physics2_proto/r96/fall_split.py $C/std aid 2>&1 | sed -n '1p;3,4p' | cut -c1-400
