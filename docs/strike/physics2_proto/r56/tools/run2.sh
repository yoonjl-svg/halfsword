xargs -P3 -d '\n' -I{} bash -c '{}' < $S/r56/jobs2.txt
cd $S/r56/m10 && node tools/sim/test_known.mjs > $S/r56/out/tk_m10.txt 2>&1; echo $? > $S/r56/out/tk_m10.code
date > $S/r56/out/DONE2
