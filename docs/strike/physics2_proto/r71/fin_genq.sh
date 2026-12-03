# 일 목록 짓기: CELLS="이름:칸 …" KINDS="fight duel probe wt" bash genq.sh  (probe 는 CELLS 를 섞어 탐침마다 · fight · duel 은 칸마다)
R=/home/user/halfsword/docs/strike/physics2_proto; O=$S/r68L/l7; F=$S/r68L/fin
A="7000 7050 7100 7150 7200 7250 7300 7350 7400 7450 7500 7550 7600 7650 7700 7750 7800 7850 7900 7950 8600 8650 8700 8750"
D="8001 8049 8097 8145 8193 8241 8289 8337 8385 8433 8481 8529 8865 8913 8961 3001 3049 3097 9101 9149 9197 9245 9293 9341 9389 9437 9485 9533 9581 9629 9677 9725 9773 9821 9869 9917"
for k in $KINDS; do
  if [ $k = fight ]; then for c in $CELLS; do n=${c%%:*}; p=${c#*:}; for o in $A; do echo "[ -s $O/fall_${n}_$o.json ] ||| cd $p && node tools/sim/fall_context.mjs --fights=48 --offset=$o --rows --all --mech --json=$O/fall_${n}_$o.json > $O/fall_${n}_$o.txt 2>&1"; done; done; fi
  if [ $k = duel ]; then for c in $CELLS; do n=${c%%:*}; p=${c#*:}; for s in $D; do echo "[ \$(grep -c '^{' $O/dt_${n}_$s.txt 2>/dev/null || echo 0) -ge 48 ] ||| node $R/r68/duel_tally.mjs $p $s $((s + 47)) > $O/dt_${n}_$s.txt 2>&1"; done; done; fi
  if [ $k = probe ]; then bash $F/gen.sh | while IFS= read -r line; do f=$(echo "$line" | sed 's/.* > \([^ ]*\) 2>&1/\1/'); echo "grep -q '^{.act.' $f ||| $line"; done; fi
  if [ $k = wt ]; then W=$R/r69/wt_game.mjs; for c in $CELLS; do n=${c%%:*}; p=${c#*:}
    for g in 3.0 3.3 3.5 3.7 4.0 4.5; do f=$F/wt_${n}_rapier_${g}_576-639.txt; echo "[ \$(grep -c '^{' $f 2>/dev/null || echo 0) -ge 64 ] ||| node $W --root=$p --weapon=rapier --variants=576-639 --foe=$g --taps=1 --stopAfter=1.0 --secs=6 --settle=3.0,0.013,576 --game --rows > $f 2>&1"; done
    for w in zweihander longsword; do for r in 576-639 640-703; do f=$F/wt_${n}_${w}_2.9_$r.txt; echo "[ \$(grep -c '^{' $f 2>/dev/null || echo 0) -ge 64 ] ||| node $W --root=$p --weapon=$w --variants=$r --foe=2.9 --taps=1 --stopAfter=1.0 --secs=6 --settle=3.0,0.013,576 --game --rows > $f 2>&1"; done; done; done; fi
done
