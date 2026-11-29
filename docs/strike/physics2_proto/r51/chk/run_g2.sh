#!/bin/bash
# 세 칸 × 씨앗 둘 · 1800 스텝 해시
S=$(cd $(dirname $0)/.. && pwd)
for c in npm plain pkg; do for s in 7 23; do
  node $S/chk/same_path_n.mjs $S/g2/$c raw 1800 $s > $S/chk/h_${c}_$s.txt 2> $S/chk/h_${c}_$s.err &
done; done; wait
for s in 7 23; do for c in plain pkg; do
  a=$S/chk/h_npm_$s.txt; b=$S/chk/h_${c}_$s.txt
  d=$(diff <(cat $a) <(cat $b) >/dev/null && echo 같음 || echo "다름 첫스텝=$(paste -d' ' $a $b | awk '$1!=$2{print NR; exit}')")
  echo "씨앗 $s npm vs $c: 줄 $(wc -l < $a)/$(wc -l < $b) · $d · 끝 $(tail -n1 $a)/$(tail -n1 $b)"
done; done
