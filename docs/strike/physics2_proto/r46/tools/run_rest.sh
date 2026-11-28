#!/usr/bin/env bash
# r46 나머지 재기 (run_all 뒤 · 한 번에 둘 · nice 15): T8 wb_gate (바탕 · 새) · 지문(새) · T10 fall_context (새 · offset 0 / 300) · T11 단위 시험(새) · T7 honesty (바탕 · 새 · 레 · 장 · 씨앗 1-6)
#  쓰는 법: S=<임시 폴더> bash run_rest.sh [gate|fall|tests|hon]…
set -u; : "${S:?}"; O="$S/r46/out"; mkdir -p "$O/gate" "$O/fall" "$O/hon"
B="$S/r43/cells/ai_line_m"; N="$S/r46/cells/pierce3"; FPC=/home/user/halfsword/docs/strike/physics2_proto/r23/fp_compare.mjs
want() { [ $# -eq 0 ] && return 0; for x in "${SEL[@]}"; do [ "$x" = "$1" ] && return 0; done; return 1; }
SEL=("$@"); jobs=()
if [ ${#SEL[@]} -eq 0 ] || want gate; then
  jobs+=("$B|gate_base|node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --cache=$O/gate/cache_base --json=$O/gate/base.json")
  jobs+=("$N|gate_new|node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --cache=$O/gate/cache_new --json=$O/gate/new.json")
  jobs+=("$N|fp_new|node $FPC --root=. --json=$O/gate/fp_new.json"); fi
if [ ${#SEL[@]} -eq 0 ] || want fall; then for off in 0 300; do
  jobs+=("$N|fall_$off|node tools/sim/fall_context.mjs --fights=24 --offset=$off --rows --all --mech --json=$O/fall/fall_$off.json --ringOut=$O/fall/ring_$off.json"); done; fi
if [ ${#SEL[@]} -eq 0 ] || want tests; then jobs+=("$N|tests|node --test --test-concurrency=1 --test-reporter=tap tools/sim/*.test.mjs"); fi
if [ ${#SEL[@]} -eq 0 ] || want hon; then for c in base new; do for w in rapier longsword; do for sd in 1 2 3 4 5 6; do
  cell=$B; [ $c = new ] && cell=$N; jobs+=("$cell|hon_${c}_${w}_${sd}|node tools/sim/honesty.mjs --root=. --scene=fight --weapon=$w --seed=$sd --secs=30 --json=$O/hon/hon_${c}_${w}_${sd}.json"); done; done; done; fi
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r cell name cmd <<< "{}"; cd "$cell" && t0=$(date +%s) && nice -n 15 bash -c "$cmd" > "'"$O"'/$name.log" 2>&1; echo "$name 끝 $? $(( $(date +%s) - t0 )) s"'
