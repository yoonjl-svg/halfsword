#!/usr/bin/env bash
# 돌리는 법: S=<스크래치> bash $S/r48/run_scene.sh  (한 번에 하나 · nice 15)
set -u; : "${S:?}"; C="$S/r44/cells/pierce2"; O="$S/r48/out"; mkdir -p "$O"; cd "$C"
nice -n 15 node "$S/r48/scene.mjs" --root=. --scene=near --json="$O/near.json" > "$O/near.log" 2>&1
nice -n 15 node "$S/r48/scene.mjs" --root=. --scene=fight --json="$O/fight.json" > "$O/fight.log" 2>&1
echo done
