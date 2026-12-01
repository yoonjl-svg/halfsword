#!/bin/bash
# 선임의 안 본 판 판정 (차례를 바꿔 다시 건 것) — 가름에 드는 것부터: 싸움 넘어짐 24 판(offset 9760) · 밀치기 24 판(씨앗 9801-9824) · 시험의 아는 깨짐 대조 → 빠르기(걷기 · 뛰기) → 뒷걸음 · 옆걸음
S=$(cd $(dirname $0)/.. && pwd); O=$S/r65/out2; SP=/home/user/halfsword/docs/strike/physics2_proto/r57/feet/speed.mjs
# 앞의 것이 돌리던 셋이 끝나기를 기다림
while pgrep -f "speed.mjs --root=$S/r65/base" > /dev/null; do sleep 5; done
XP="$1"; [ -n "$XP" ] && kill -9 "$XP" 2>/dev/null; sleep 3; rm -f $O/DONE
L=()
for c in base c14; do
  L+=("cd $S/r65/$c && node tools/sim/fall_context.mjs --fights=24 --offset=9760 --rows --all --mech --json=$O/fall_${c}_9760.json > $O/fall_${c}_9760.txt 2>&1")
done
L+=("cd $S/r65/c14 && node tools/sim/test_known.mjs > $O/tk_c14.txt 2>&1")
for c in base c14; do
  L+=("node $S/r64/probe/close_count2.mjs $S/r65/$c 30 9801 9824 > $O/cc_${c}_9801.txt 2>&1")
done
sp() { # 칸 무기 장면 흔듦
  local f=$O/sp_$1_$2_$3.txt
  grep -q '^{' $f 2>/dev/null && return
  L+=("node $SP --root=$S/r65/$1 --scene=$3 --weapon=$2 --variants=$4 > $f 2>&1")
}
for w in longsword rapier zweihander; do sp c14 $w walk 9701-9708; done
for w in longsword rapier zweihander; do sp c14 $w run 9701-9716; done
for w in longsword rapier zweihander; do sp base $w run 9701-9716; done
sp base zweihander walk 9701-9708; sp base rapier walk 9701-9708
for w in longsword rapier zweihander; do for sc in back side; do sp c14 $w $sc 9701-9708; done; done
for w in rapier zweihander; do for sc in back side; do sp base $w $sc 9701-9708; done; done
printf '%s\n' "${L[@]}" > $O/joblist3.txt
printf '%s\n' "${L[@]}" | xargs -P 3 -d '\n' -I{} bash -c 'nice -n 10 bash -c "{}"'
date -u > $O/DONE3
