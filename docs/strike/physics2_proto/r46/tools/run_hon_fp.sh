#!/usr/bin/env bash
# r44 T7 (정직 심판 honesty.mjs 싸움 · 레이피어 · 장검 · 씨앗 1 · 2 · 30 s) · T8 지문(fp_compare) — 바탕 칸 대 새 칸. 쓰는 법: S=<임시 폴더> bash run_hon_fp.sh
set -u; : "${S:?}"; O="$S/r44/out/hon"; mkdir -p "$O"
B="$S/r43/cells/main_fd98"; N="$S/r44/cells/pierce2"; FPC=/home/user/halfsword/docs/strike/physics2_proto/r23/fp_compare.mjs
jobs=()
for c in base new; do for w in rapier longsword; do for sd in 1 2; do jobs+=("$c|hon_${c}_${w}_${sd}|node tools/sim/honesty.mjs --root=. --scene=fight --weapon=$w --seed=$sd --secs=30 --json=$O/hon_${c}_${w}_${sd}.json"); done; done
  jobs+=("$c|fp_${c}|node $FPC --root=. --json=$O/fp_${c}.json"); done
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r c name cmd <<< "{}"; if [ "$c" = base ]; then cd "'"$B"'"; else cd "'"$N"'"; fi; nice -n 15 $cmd > "'"$O"'/$name.log" 2>&1; echo "$name 끝 $?"'
node $FPC --a="$O/fp_base.json" --b="$O/fp_new.json" > "$O/fp_cmp_base_new.txt" 2>&1
node $FPC --a="$S/r40/judge/new/fp.json" --b="$O/fp_new.json" > "$O/fp_cmp_r40_new.txt" 2>&1
echo 끝
