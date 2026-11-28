#!/usr/bin/env bash
# 읽는 쪽 재기 — 바탕 칸과 새 칸에 rmeasure.mjs. 쓰는 법: S=<임시 폴더> bash run.sh  (nice 15 · 한 번에 둘)
set -u; : "${S:?}"; D="$S/r44/rd"; O="$S/r44/fx/rdout"; mkdir -p "$O"
B="$S/r43/cells/main_fd98"; N="$S/r44/cells/pierce2"
jobs=()
for c in N; do cell=${!c}; t=$([ $c = B ] && echo base || echo new)
  jobs+=("$cell|${t}_near|--scene=near --seeds=4001-4040")
  jobs+=("$cell|${t}_lungeF45|--scene=lunge --mode=armfirst --add=0.45 --seeds=7001-7010")
  jobs+=("$cell|${t}_lungeW30|--scene=lunge --mode=armwait --add=0.3 --seeds=7001-7010")
  jobs+=("$cell|${t}_fight|--scene=fight --seeds=1-3")
done
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r cell name extra <<< "{}"; cd "$cell" && nice -n 15 node "'"$D"'/rmeasure.mjs" --root=. $extra --json="'"$O"'/$name.json" > "'"$O"'/$name.log" 2>&1; echo "$name: $(tail -1 "'"$O"'/$name.log")"'
