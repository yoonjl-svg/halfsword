#!/usr/bin/env bash
# r44 재기 — 바탕 칸(main_fd98)과 새 칸(pierce2)에 pmeasure.mjs (가까운 4001-4040 · 런지 7001-7020,8001-8020 팔 기다림 / 팔 먼저 · 싸움 1-6) · 새 칸은 뚫린 뒤 버팀 low · mid · high
#  쓰는 법: S=<임시 폴더> bash run_all.sh [묶음 이름…]   (시뮬은 한 번에 둘 · nice 15)
set -u; : "${S:?}"; D="$S/r44/tools"; O="$S/r44/out/m"; mkdir -p "$O"
B="$S/r43/cells/main_fd98"; N="$S/r44/cells/pierce2"
jobs=()
add() { jobs+=("$1|$2|$3"); } # 칸 · 이름 · 인자
add "$B" base_near "--scene=near"
add "$B" base_lungeW "--scene=lunge --mode=armwait"
add "$B" base_lungeF "--scene=lunge --mode=armfirst"
add "$B" base_fight "--scene=fight"
add "$B" base_lungeW3 "--scene=lunge --mode=armwait --add=0.3"
add "$B" base_lungeF3 "--scene=lunge --mode=armfirst --add=0.3"
add "$N" mid_lungeW3 "--scene=lunge --mode=armwait --add=0.3 --lvl=mid"
add "$N" mid_lungeF3 "--scene=lunge --mode=armfirst --add=0.3 --lvl=mid"
for lv in mid low high; do
  add "$N" ${lv}_near "--scene=near --lvl=$lv"
  add "$N" ${lv}_lungeW "--scene=lunge --mode=armwait --lvl=$lv"
  add "$N" ${lv}_lungeF "--scene=lunge --mode=armfirst --lvl=$lv"
  add "$N" ${lv}_fight "--scene=fight --lvl=$lv"
done
if [ $# -gt 0 ]; then sel=(); for j in "${jobs[@]}"; do for n in "$@"; do [[ "$j" == *"|$n|"* ]] && sel+=("$j"); done; done; jobs=("${sel[@]}"); fi
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r cell name extra <<< "{}"; cd "$cell" && nice -n 15 node "'"$D"'/pmeasure.mjs" --root=. $extra --json="'"$O"'/$name.json" > "'"$O"'/$name.log" 2>&1; echo "$name: $(tail -1 "'"$O"'/$name.log")"'
