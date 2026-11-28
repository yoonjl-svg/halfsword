#!/usr/bin/env bash
# r46 읽는 쪽 재기 — 새 칸(pierce3)과 바탕 칸(ai_line_m)에 rmeasure.mjs. 쓰는 법: S=<임시 폴더> bash run.sh [이름…]  (nice 15 · 한 번에 둘)
set -u; : "${S:?}"; D="$S/r46/rd"; O="$S/r46/rc/out"; mkdir -p "$O"
B="$S/r43/cells/ai_line_m"; N="$S/r46/cells/pierce3"
jobs=("$N|new_near|--scene=near --seeds=4001-4040" "$N|new_fight|--scene=fight --seeds=1-3" "$B|base_near|--scene=near --seeds=4001-4040"
  "$N|new_lungeF|--scene=lunge --mode=armfirst --add=0.45 --seeds=7001-7010" "$N|new_lungeW|--scene=lunge --mode=armwait --add=0.45 --seeds=7001-7010" "$B|base_fight|--scene=fight --seeds=1-3" "$B|base_lungeF|--scene=lunge --mode=armfirst --add=0.45 --seeds=7001-7010")
if [ $# -gt 0 ]; then sel=(); for j in "${jobs[@]}"; do for n in "$@"; do [[ "$j" == *"|$n|"* ]] && sel+=("$j"); done; done; jobs=("${sel[@]}"); fi
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r cell name extra <<< "{}"; cd "$cell" && nice -n 15 node "'"$D"'/rmeasure.mjs" --root=. $extra --json="'"$O"'/$name.json" > "'"$O"'/$name.log" 2>&1; echo "$name: $(grep -v deprec "'"$O"'/$name.log" | tail -1)"'
