#!/usr/bin/env bash
# r46 다시 돌림 (고친 칸): 새 칸 묶음 (mid · low · high · inf) → 나머지 (gate · fall · tests · hon — 바탕 gate 는 캐시로 이어 돎)
set -u; : "${S:?}"
bash "$S/r46/tools/run_all.sh" mid_near mid_lungeW mid_lungeF mid_fight low_near low_fight low_lungeF high_near high_fight high_lungeF inf_near inf_fight > "$S/r46/out/run_all2.log" 2>&1
bash "$S/r46/tools/run_rest.sh" > "$S/r46/out/run_rest.log" 2>&1
echo 끝 >> "$S/r46/out/run_rest.log"
