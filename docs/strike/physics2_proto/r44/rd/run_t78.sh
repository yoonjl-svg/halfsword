#!/usr/bin/env bash
# 읽는 쪽 T7 (honesty 싸움 · 레이피어 · 장검 · 씨앗 1 · 2 · 30 s) · T8 (wb_gate --only=cut 4001-4040 → r39 seed_cmp · r23 fp_compare) — 바탕 대 새. 쓰는 법: S=<임시 폴더> bash run_t78.sh
set -u; : "${S:?}"; O="$S/r44/rd/out/t78"; mkdir -p "$O"
B="$S/r43/cells/main_fd98"; N="$S/r44/cells/pierce2"; P=/home/user/halfsword/docs/strike/physics2_proto
jobs=()
for c in base new; do
  jobs+=("$c|gate_$c|node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --only=cut --cache=$O/cache_$c --json=$O/gate_$c.json")
  jobs+=("$c|fp_$c|node $P/r23/fp_compare.mjs --root=. --json=$O/fp_$c.json")
  for w in rapier longsword; do for sd in 1 2; do jobs+=("$c|hon_${c}_${w}_${sd}|node tools/sim/honesty.mjs --root=. --scene=fight --weapon=$w --seed=$sd --secs=30 --json=$O/hon_${c}_${w}_${sd}.json"); done; done
done
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r c name cmd <<< "{}"; if [ "$c" = base ]; then cd "'"$B"'"; else cd "'"$N"'"; fi; nice -n 15 $cmd > "'"$O"'/$name.log" 2>&1; echo "$name 끝 $?"'
node $P/r39/seed_cmp.mjs --a="$O/gate_base.json" --b="$O/gate_new.json" > "$O/seed_cmp.txt" 2>&1
node $P/r23/fp_compare.mjs --a="$O/fp_base.json" --b="$O/fp_new.json" > "$O/fp_cmp.txt" 2>&1
echo 끝
