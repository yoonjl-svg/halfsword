#!/usr/bin/env bash
# r46 읽는 쪽 T8: 사람 길 베기 줄 (wb_gate --only=cut · 4001-4040 · 바탕 대 새 · r39 seed_cmp) · 지문 (r23 fp_compare · 바탕 = r43/judge/new/fp.json). 쓰는 법: S=<임시 폴더> bash run_t8.sh
set -u; : "${S:?}"; O="$S/r46/rc/out/t8"; mkdir -p "$O"; P=/home/user/halfsword/docs/strike/physics2_proto
B="$S/r43/cells/ai_line_m"; N="$S/r46/cells/pierce3"
(cd "$B" && nice -n 15 node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --only=cut --cache="$O/cache_base" --json="$O/base.json" > "$O/base.log" 2>&1) &
(cd "$N" && nice -n 15 node tools/sim/wb_gate.mjs --root=. --seeds=4001-4040 --only=cut --cache="$O/cache_new" --json="$O/new.json" > "$O/new.log" 2>&1) &
wait
(cd "$N" && nice -n 15 node $P/r23/fp_compare.mjs --root=. --json="$O/fp_new.json" > "$O/fp_new.log" 2>&1)
node $P/r39/seed_cmp.mjs --a="$O/base.json" --b="$O/new.json" > "$O/seed_cmp.txt" 2>&1
node $P/r23/fp_compare.mjs --a="$S/r43/judge/new/fp.json" --b="$O/fp_new.json" > "$O/fp_cmp.txt" 2>&1
rm -rf "$O/cache_base" "$O/cache_new"; echo 끝
