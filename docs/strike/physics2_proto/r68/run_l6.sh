#!/bin/bash
# 선임의 재기 (대본만) — 뗌 고침 후보(시험 칸 $S/r68/a2: 지나 딛는 런지만 · 닿는 거리 물음 없음)를 본판($S/r67/lead_b · main 7a2ef714)과 견줌
#  ① AI 싸움 넘어짐 새 576 판(offset 5000 ~ 5550 · 아껴 둔 판) ② 무기끼리 싸움 288 판(씨앗 6001 ~ 6288)
#  쓰기: S=<임시 자리> [CELLS="이름:칸 …"] [PAR=4] [OUT=<폴더>] [OFFS="…"] [DSEEDS="…"] bash run_l6.sh   (CELLS 를 안 주면 본판과 a2)
S=${S:?}; O=${OUT:-$S/r68/l6}; mkdir -p $O; D=$(cd $(dirname $0) && pwd)
OFFS=${OFFS:-"5000 5050 5100 5150 5200 5250 5300 5350 5400 5450 5500 5550"}; DSEEDS=${DSEEDS:-"6001 6049 6097 6145 6193 6241"}
L=()
for o in $OFFS; do for c in ${CELLS:-base:$S/r67/lead_b a2:$S/r68/a2}; do
  n=${c%%:*}; p=${c#*:}
  [ -s $O/fall_${n}_$o.json ] && continue
  L+=("cd $p && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${n}_$o.json > $O/fall_${n}_$o.txt 2>&1")
done; done
for s in $DSEEDS; do for c in ${CELLS:-base:$S/r67/lead_b a2:$S/r68/a2}; do
  n=${c%%:*}; p=${c#*:}
  [ -s $O/dt_${n}_$s.txt ] && [ "$(grep -c '^{' $O/dt_${n}_$s.txt)" -ge 48 ] && continue   # (끊겨 덜 쓰인 파일은 다시 돌린다)
  L+=("node $D/duel_tally.mjs $p $s $((s + 47)) > $O/dt_${n}_$s.txt 2>&1")
done; done
printf '%s\n' "${L[@]}" | xargs -P ${PAR:-4} -d '\n' -I{} bash -c 'nice -n 10 bash -c "{}"'
date -u > $O/DONE
