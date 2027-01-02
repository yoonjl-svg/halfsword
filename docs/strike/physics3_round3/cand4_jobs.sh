# 후보 4(베며 내딛기를 되살림) 재기: 빠른 층 → 온 층의 표준 → 온 층. SCRATCH=<원본 폴더> bash cand4_jobs.sh — 끊기면 같은 부름으로 남은 일만. 바탕은 2 바퀴의 c3_full(= 지금 본판의 src)
S=${SCRATCH:?원본을 둘 폴더}; C=$S/base/tools/scorecard/card.mjs
card() { t=$SECONDS; node $C run --layer=$1 --out=$S/r/c4_$1 --root=$S/c4 $2 > $S/r/c4_$1.md 2> $S/r/c4_$1.log; echo "c4 $1 $2 끝값 $? · $((SECONDS-t)) s"; }
card fast; card full --only=std; card full; echo "끝 · $((SECONDS/60)) 분"
