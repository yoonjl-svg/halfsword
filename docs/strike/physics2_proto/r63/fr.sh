#!/bin/bash
# AI 싸움 24 판 × offset 0 · 300 (멈춘 칼 · 밀려 튐 · 판정 · 죽음) → 넘어짐 48 판 → 단위 시험 (실험 칸 try3) · 둘씩
cd "$(dirname "$0")"
printf '%s\n' "nice -n 10 node fights3.mjs --root=try3 --from=1 --to=24 --offset=0 --json=out/f_t2_0.json > out/f_t2_0.log 2>&1" \
 "nice -n 10 node fights3.mjs --root=try3 --from=1 --to=24 --offset=300 --json=out/f_t2_300.json > out/f_t2_300.log 2>&1" | xargs -P 2 -I{} bash -c "{}"
printf '%s\n' "cd try3 && nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=0 --rows --all --mech --json=../out/fall_t2_0.json > ../out/fall_t2_0.log 2>&1" \
 "cd try3 && nice -n 10 node tools/sim/fall_context.mjs --fights=24 --offset=300 --rows --all --mech --json=../out/fall_t2_300.json > ../out/fall_t2_300.log 2>&1" | xargs -P 2 -I{} bash -c "{}"
(cd try3 && nice -n 10 node tools/sim/test_known.mjs > ../out/test_t2.log 2>&1)
echo fr done
