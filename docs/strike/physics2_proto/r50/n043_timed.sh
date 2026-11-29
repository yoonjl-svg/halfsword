#!/bin/bash
S=$S; O=$S/r50/n043w; cd $S/r50/main_a
waitfree(){ for i in $(seq 1 180); do pgrep -f "node " >/dev/null || return 0; sleep 5; done; echo "still busy after 15min" >> $O/timing.txt; }
tm(){ waitfree; local n=$1; shift; t0=$(date +%s.%N); "$@" > $O/$n.txt 2>&1; rc=$?; t1=$(date +%s.%N); echo "$n rc=$rc $(echo "$t1-$t0"|bc) s" >> $O/timing.txt; }
: > $O/timing.txt
tm fight node tools/sim/honesty.mjs --scene=fight
tm all node tools/sim/honesty.mjs
tm aid node tools/sim/aid_ledger.mjs --fightWeapons=longsword,rapier
node tools/text/name_policy.mjs > $O/name_policy.txt 2>&1; echo "name_policy rc=$?" >> $O/timing.txt
node --test --test-concurrency=1 --test-reporter=tap tools/sim/*.test.mjs > $O/tests.tap 2>&1; echo "tests rc=$?" >> $O/timing.txt
echo DONE >> $O/timing.txt
