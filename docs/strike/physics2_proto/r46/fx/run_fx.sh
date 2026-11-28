#!/usr/bin/env bash
# r46 고침 뒤 다시 재기 (새 칸만 · 바탕은 그대로라 앞 결과를 씀). 쓰는 법: S=<임시 폴더> bash run_fx.sh
set -u; : "${S:?}"; T="$S/r46/tools"; O="$S/r46/out"
bash "$T/run_all.sh" mid_near mid_lungeW mid_lungeF mid_fight low_near low_fight low_lungeF high_near high_fight high_lungeF > "$O/run_all_fix.log" 2>&1
N="$S/r46/cells/pierce3"; FPC=/home/user/halfsword/docs/strike/physics2_proto/r23/fp_compare.mjs; mkdir -p "$O/gate" "$O/hon"
jobs=("gate_new|node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --json=$O/gate/new.json" "fp_new|node $FPC --root=. --json=$O/gate/fp_new.json" "tests|node --test --test-concurrency=1 --test-reporter=tap tools/sim/*.test.mjs")
for w in rapier longsword; do for sd in 1 2 3 4 5 6; do jobs+=("hon_new_${w}_${sd}|node tools/sim/honesty.mjs --root=. --scene=fight --weapon=$w --seed=$sd --secs=30 --json=$O/hon/hon_new_${w}_${sd}.json"); done; done
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r name cmd <<< "{}"; cd "'"$N"'" && t0=$(date +%s) && nice -n 15 bash -c "$cmd" > "'"$O"'/$name.log" 2>&1; echo "$name 끝 $? $(( $(date +%s) - t0 )) s"' > "$O/run_fx_rest.log" 2>&1
echo done > "$O/run_fx.done"
