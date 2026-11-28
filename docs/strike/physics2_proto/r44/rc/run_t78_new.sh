#!/usr/bin/env bash
# 다시 보는 쪽 T7 · T8 — 읽는 쪽 run_t78.sh 와 같은 판, 고친 칸만 · 새 캐시
set -u; : "${S:?}"; O="$S/r44/rc/out/t78"; mkdir -p "$O"
N="$S/r44/cells/pierce2"; P=/home/user/halfsword/docs/strike/physics2_proto
jobs=("gate_new|node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --only=cut --cache=$O/cache_new --json=$O/gate_new.json" "fp_new|node $P/r23/fp_compare.mjs --root=. --json=$O/fp_new.json")
for w in rapier longsword; do for sd in 1 2; do jobs+=("hon_new_${w}_${sd}|node tools/sim/honesty.mjs --root=. --scene=fight --weapon=$w --seed=$sd --secs=30 --json=$O/hon_new_${w}_${sd}.json"); done; done
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r name cmd <<< "{}"; cd "'"$N"'"; nice -n 15 $cmd > "'"$O"'/$name.log" 2>&1; echo "$name 끝 $?"'
node $P/r39/seed_cmp.mjs --a="$O/gate_base.json" --b="$O/gate_new.json" > "$O/seed_cmp.txt" 2>&1
node $P/r23/fp_compare.mjs --a="$O/fp_base.json" --b="$O/fp_new.json" > "$O/fp_cmp.txt" 2>&1
echo 끝
# T7 장검 3 ~ 6 (읽는 쪽 t78b 와 같은 판)
O2="$S/r44/rc/out/t78b"; mkdir -p "$O2"
printf '%s\n' 3 4 5 6 | xargs -P 2 -I{} bash -c 'cd "'"$N"'"; nice -n 15 node tools/sim/honesty.mjs --root=. --scene=fight --weapon=longsword --seed={} --secs=30 --json="'"$O2"'/hon_new_longsword_{}.json" > "'"$O2"'/hon_new_{}.log" 2>&1; echo "ls {} 끝 $?"'
echo 끝2
