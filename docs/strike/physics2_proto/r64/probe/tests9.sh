#!/bin/bash
# 깨진 시험 아홉 — 칸에서 돌려 이름별 됨/안 됨 (r64)
c=$1; out=$2; cd $c
for t in de_dirty burst_whiff run ai_run it_back_cap; do nice -n 10 node --test --test-reporter=tap tools/sim/$t.test.mjs > $out.$t.tap 2>&1; done
grep -P "^(tools/sim/(de_dirty|burst_whiff|run|ai_run|it_back_cap)\.test\.mjs)\t되살릴 과녁" /home/user/halfsword/tools/sim/known_failing.tsv | grep -vP "burst_whiff.test.mjs\t되살릴 과녁\t②" | while IFS=$'\t' read f k name; do b=$(basename $f .test.mjs); key=$(printf '%s' "$name" | cut -c1-40); if grep -F "ok " $out.$b.tap | grep -v "not ok" | grep -qF -- "$key"; then r=됨; elif grep -F "not ok" $out.$b.tap | grep -qF -- "$key"; then r=안됨; else r=못찾음; fi; echo "$r	$b	$key"; done
