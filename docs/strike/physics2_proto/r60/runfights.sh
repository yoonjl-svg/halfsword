#!/bin/bash
# AI 싸움 24 판 (멈춘 칼 · 풀기) + 넘어짐 · 바탕과 실험 (셋씩 나란히)
cd "$(dirname "$0")"
printf '%s\n' \
 "node fights.mjs --root=base --from=1 --to=24 --offset=0 --json=out/f_base.json > out/f_base.log 2>&1" \
 "node fights.mjs --root=try --from=1 --to=24 --offset=0 --json=out/f_try.json > out/f_try.log 2>&1" \
 "cd base && node tools/sim/fall_context.mjs --fights=24 --offset=0 --rows --all --mech --json=../out/fall_base.json > ../out/fall_base.log 2>&1" \
 "cd try && node tools/sim/fall_context.mjs --fights=24 --offset=0 --rows --all --mech --json=../out/fall_try.json > ../out/fall_try.log 2>&1" \
 | xargs -P 3 -I{} bash -c "{}"
