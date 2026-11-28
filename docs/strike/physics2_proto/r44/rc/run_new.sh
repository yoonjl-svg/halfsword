#!/usr/bin/env bash
# 다시 보는 쪽 — 읽는 쪽 run.sh 와 같은 판을 고친 칸에만 (바탕 결과는 읽는 쪽 것을 베낌 · 바탕 칸은 안 바뀜)
set -u; : "${S:?}"; D="$S/r44/rd"; O="$S/r44/rc/out"; mkdir -p "$O"
N="$S/r44/cells/pierce2"
jobs=("new_near|--scene=near --seeds=4001-4040" "new_lungeF45|--scene=lunge --mode=armfirst --add=0.45 --seeds=7001-7010" "new_lungeW30|--scene=lunge --mode=armwait --add=0.3 --seeds=7001-7010" "new_fight|--scene=fight --seeds=1-3")
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r name extra <<< "{}"; cd "'"$N"'" && nice -n 15 node "'"$D"'/rmeasure.mjs" --root=. $extra --json="'"$O"'/$name.json" > "'"$O"'/$name.log" 2>&1; echo "$name: $(tail -1 "'"$O"'/$name.log")"'
