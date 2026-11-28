#!/usr/bin/env bash
# r46 재기 — 바탕 칸(ai_line_m) · 앞 묶음을 옮긴 칸(p2on158) · 새 칸(pierce3)에 pmeasure.mjs
#  (가까운 4001-4040 · 런지 7001-7020,8001-8020 팔 기다림 / 팔 먼저 · 싸움 1-6) · 새 칸은 뼈 값 low · mid · high
#  쓰는 법: S=<임시 폴더> bash run_all.sh [묶음 이름…]   (시뮬은 한 번에 둘 · nice 15)
set -u; : "${S:?}"; D="$S/r46/tools"; O="$S/r46/out/m"; mkdir -p "$O"
B="$S/r43/cells/ai_line_m"; P2="$S/r46/cells/p2on158"; N="$S/r46/cells/pierce3"
jobs=()
add() { jobs+=("$1|$2|$3"); } # 칸 · 이름 · 인자
for sc in near lungeW lungeF fight; do
  case $sc in near) a="--scene=near";; lungeW) a="--scene=lunge --mode=armwait";; lungeF) a="--scene=lunge --mode=armfirst";; fight) a="--scene=fight";; esac
  add "$B" base_$sc "$a"; add "$P2" p2_$sc "$a"; add "$N" mid_$sc "$a --bone=mid"
done
for lv in low high; do for sc in near fight lungeF; do
  case $sc in near) a="--scene=near";; lungeF) a="--scene=lunge --mode=armfirst";; fight) a="--scene=fight";; esac
  add "$N" ${lv}_$sc "$a --bone=$lv"; done; done
# 진단만 (줄 밖): 깨지지 않는 뼈 (1e6 N) — 팔이 뼈를 미는 힘이 첫 닿음 뒤 얼마로 가라앉나
add "$N" inf_near "--scene=near --boneF=1000000"; add "$N" inf_fight "--scene=fight --boneF=1000000"
if [ $# -gt 0 ]; then sel=(); for j in "${jobs[@]}"; do for n in "$@"; do [[ "$j" == *"|$n|"* ]] && sel+=("$j"); done; done; jobs=("${sel[@]}"); fi
printf '%s\n' "${jobs[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r cell name extra <<< "{}"; cd "$cell" && t0=$(date +%s) && nice -n 15 node "'"$D"'/pmeasure.mjs" --root=. $extra --json="'"$O"'/$name.json" > "'"$O"'/$name.log" 2>&1; echo $(( $(date +%s) - t0 )) s > "'"$O"'/$name.time"; echo "$name: $(grep -v deprec "'"$O"'/$name.log" | tail -1) $(cat "'"$O"'/$name.time")"'
