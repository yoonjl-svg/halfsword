#!/usr/bin/env bash
# r44 차례: 관문(이미 돈 것) 기다림 → run_all → honesty · 지문 → 단위 시험 (새 칸)
set -u; : "${S:?}"; T="$S/r44/tools"
while pgrep -f "wb_gate.mjs --root=. --seeds=4001-4040 --only=cut" > /dev/null; do sleep 20; done
bash "$T/run_all.sh" > "$S/r44/out/run_all.log" 2>&1
bash "$T/run_hon_fp.sh" > "$S/r44/out/run_hon_fp.log" 2>&1
cd "$S/r44/cells/pierce2" && nice -n 15 node --test --test-concurrency=1 --test-reporter=tap tools/sim/*.test.mjs > "$S/r44/out/tests.tap" 2>&1; echo "tests $?" >> "$S/r44/out/queue.log"
echo 끝 >> "$S/r44/out/queue.log"
