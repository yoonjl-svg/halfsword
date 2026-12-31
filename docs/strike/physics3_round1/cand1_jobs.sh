# 후보 1 재기: 빠른 층 → 온 층의 표준 묶음과 우치가타나 칸 → '눈에 달라지는 것'(우치가타나끼리 192 판 · 바탕과 후보). 끝난 일은 건너뜀. 부름: bash cand1_jobs.sh
S=/tmp/claude-0/s/276668918487/scratchpad; C=$S/base/tools/scorecard/card.mjs; L=/home/user/halfsword/docs/strike/physics3_round1/step_look.mjs; O=$S/r/look; mkdir -p $O
r() { t=$SECONDS; node $C run --layer=$1 --out=$S/r/c1_$1 --root=$S/c1 $2 > $S/r/c1_$1.md 2> $S/r/c1_$1.log; echo "$1 끝값 $? · $((SECONDS-t)) s"; }
r fast; r full --only=std,uch
look() { [ -s $O/$1_$2.json ] || { cd $S/$1; SCORE_ROOT=$S/$1 node --import $L tools/sim/fall_context.mjs --root=$S/$1 --expo --fights=48 --offset=$((12000+$2*48)) --fightWeapons=uchigatana --json=$O/$1_$2.tmp > $O/$1_$2.txt 2>&1 && mv $O/$1_$2.tmp $O/$1_$2.json; }; }
export -f look; export S O L; for i in 0 1 2 3; do for b in base c1; do echo "$b $i"; done; done | xargs -P 4 -L1 bash -c 'look "$1" "$2"' _
echo "눈 $(ls $O/*.json | wc -l) / 8 · $((SECONDS/60)) 분"
