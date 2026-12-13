# gen_jobs_std.sh — 일본 걸음 과제(고리 고침은 앞발 먼저 걸음을 쓰는 모든 유파의 코드)의 본디 재기 묶음: 긴칼 · 레이피어 · 츠바이핸더.
#  바탕 값은 12/10 큰 묶음의 칸(c1 — 지금 본판과 글자까지 같음을 확인)을 다시 쓴다: $S/r74/big 의 fall_c1_* · dt_c1_* · wt_c1_* 를 $S/r77/std 에 base 이름으로 건다. 칸 하나만 새로 돈다.
#  쓰기: S=<임시 칸 뿌리> CELL="이름:칸" BASE="이름:칸" bash gen_jobs_std.sh > jobs_std.txt
R=/home/user/halfsword/docs/strike/physics2_proto; O=$S/r77/std; B=$S/r74/big; mkdir -p $O
n=${CELL%%:*}; p=${CELL#*:}; bn=${BASE%%:*}; bp=${BASE#*:}
OFFS="$(seq 7000 50 7950) $(seq 8600 50 8750)"
DTS="$(seq 9581 48 9917) $(seq 10001 48 11297)"
for o in $OFFS; do ln -sf $B/fall_c1_$o.json $O/fall_base_$o.json
  echo "[ -s $O/fall_${n}_$o.json ] ||| cd $p && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --json=$O/fall_${n}_$o.json > $O/fall_${n}_$o.txt 2>&1"; done
for a in $DTS; do ln -sf $B/dt_c1_$a.txt $O/dt_base_$a.txt
  echo "[ \$(grep -c '^{' $O/dt_${n}_$a.txt 2>/dev/null || echo 0) -ge 48 ] ||| node $R/r68/duel_tally.mjs $p $a $((a + 47)) > $O/dt_${n}_$a.txt 2>&1"; done
for f in $(ls $B | grep '^wt_c1_'); do t=${f#wt_c1_}; w=${t%%_*}; r=${t#*_}; foe=${r%%_*}; v=${r#*_}; v=${v%.txt}; ln -sf $B/$f $O/wt_base_$t
  echo "[ \$(grep -c '^{' $O/wt_${n}_$t 2>/dev/null || echo 0) -ge 1 ] ||| node $R/r69/wt_game.mjs --root=$p --weapon=$w --variants=$v --foe=$foe --taps=1 --stopAfter=1.0 --secs=6 --settle=3.0,0.013,576 --game --rows > $O/wt_${n}_$t 2>&1"; done
# 긴칼 · 츠바이핸더의 동작 탐침은 앞발 먼저 걸음이 없어 글자까지 같아야 한다 — 한 묶음씩만 두 칸에서 돌려 견준다
for w in longsword zweihander; do for c in "$bn:$bp" "$n:$p"; do cn=${c%%:*}; cp=${c#*:}; f=$O/same_thrust_${cn}_${w}.txt
  echo "[ \$(grep -c '^{\"act\"' $f 2>/dev/null || echo 0) -ge 1 ] ||| node $R/r69/walk_act.mjs --root=$cp --weapon=$w --act=thrust --variants=576-639 --rows > $f 2>&1"; done; done
