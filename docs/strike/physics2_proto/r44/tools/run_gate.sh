#!/usr/bin/env bash
# r44 T8: 사람 길 베기 줄 — 바탕 칸과 새 칸에 wb_gate (--only=cut · 씨앗 4001-4040) 를 돌려 씨앗마다 견줌. 쓰는 법: S=<임시 폴더> bash run_gate.sh
set -u; : "${S:?}"; O="$S/r44/out/gate"; mkdir -p "$O"
run() { cd "$1" && nice -n 15 node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --only=cut --cache="$O/cache_$2" --json="$O/$2.json" > "$O/$2.log" 2>&1; echo "$2 끝 $?"; }
run "$S/r43/cells/main_fd98" base & run "$S/r44/cells/pierce2" new & wait
node /home/user/halfsword/docs/strike/physics2_proto/r39/seed_cmp.mjs --a="$O/base.json" --b="$O/new.json" > "$O/seed_cmp.txt"; cat "$O/seed_cmp.txt"
