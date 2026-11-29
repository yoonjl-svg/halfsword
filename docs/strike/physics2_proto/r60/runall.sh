#!/bin/bash
# 바탕 · 실험 칸 × 레이피어 · 장검 × 선 · 걸어 들어오는 과녁 (씨앗 4001 ~ 4040 · 멈춘 순간 표시)
cd "$(dirname "$0")"; mkdir -p out; TAG=${TAG:-}
jobs=()
for c in base try; do for w in rapier longsword; do for m in s w; do
  wk=""; [ $m = w ] && wk="--walk=1"
  jobs+=("node pull2.mjs --root=$c --w=$w $wk --cfAt=stop --seeds=4001-4040 --json=out/${c}${TAG}_${w}_$m.json > out/${c}${TAG}_${w}_$m.log 2>&1")
done; done; done
[ -n "$ONLY" ] && jobs=("${jobs[@]:4}")
printf '%s\n' "${jobs[@]}" | xargs -P 3 -I{} bash -c "{}"
