#!/bin/bash
# 선임의 안 본 판 판정 — 걷는 한도 1.4 (바탕 1.1 대) : 빠르기와 넘어짐(걷기 · 뒷걸음 · 옆걸음 · 뛰기 × 무기 셋 · 흔듦 9701-9716) · 싸움 넘어짐 24 판(offset 9760) · 밀치기 24 판(씨앗 9801-9824) · 시험의 아는 깨짐 대조
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out2; SP=/home/user/halfsword/docs/strike/physics2_proto/r57/feet/speed.mjs
run() { "$@" ; }
jobs_list=()
for c in base c14; do for w in longsword rapier zweihander; do for sc in walk back side run; do
  jobs_list+=("node $SP --root=$S/r65/$c --scene=$sc --weapon=$w --variants=9701-9716 --json=$O/sp_${c}_${w}_${sc}.json > $O/sp_${c}_${w}_${sc}.txt 2>&1")
done; done; done
for c in base c14; do
  jobs_list+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=24 --offset=9760 --rows --all --mech --json=$O/fall_${c}_9760.json > $O/fall_${c}_9760.txt 2>&1")
  jobs_list+=("node $S/r64/probe/close_count2.mjs $S/r65/$c 30 9801 9824 > $O/cc_${c}_9801.txt 2>&1")
done
jobs_list+=("cd $S/r65/c14 && node tools/sim/test_known.mjs > $O/tk_c14.txt 2>&1")
printf '%s\n' "${jobs_list[@]}" | xargs -P 3 -d '\n' -I{} bash -c 'nice -n 10 bash -c "{}"'
date -u > $O/DONE
grep '^# 아는 깨짐 대조' $O/tk_c14.txt; grep '^# 새로' $O/tk_c14.txt | head -12
