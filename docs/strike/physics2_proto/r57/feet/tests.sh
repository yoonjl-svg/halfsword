cd $S/r57/feet
c=$1
cd $c
for t in run ai_run it_back_cap; do nice -n 10 node --test tools/sim/$t.test.mjs > ../out/t_${c}_$t.txt 2>&1; done
nice -n 10 node --test --test-name-pattern="파고들기 몸" tools/sim/de_dirty.test.mjs > ../out/t_${c}_dedig.txt 2>&1
