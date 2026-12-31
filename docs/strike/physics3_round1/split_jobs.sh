# 걸음 1-2 앞의 가르기: 레이피어 넷(표준 1152 판) · 우치가타나 넷(192 판) · 긴칼끼리 이탈리아 걸음(192 판 · 적기만). 씨앗은 1-1 과 같음(12001~). 끝난 일은 건너뜀
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; O=$S/r/split; mkdir -p $O; cd $R; export SCORE_ROOT=$R
one() { IFS='|' read -r f c w off n <<< "$1"; [ -s $O/$f.json ] && exit 0
 CAUSE=$c node --import ./tools/scorecard/cause.mjs tools/sim/fall_context.mjs --expo --fights=$n --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1 && grep -q "^cause: $c .*$c [1-9]" $O/$f.txt && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one; export O
{ for i in 0 1 2 3; do for c in jp:cut jp:settle jp:low jp:follow; do echo "uch_${c#*:}_$i|$c|uchigatana|$((12000+i*48))|48"; done; echo "ls_it_$i|gait:it|longsword|$((12000+i*48))|48"; done
  for c in it:all it:pair it:rhythm it:stance; do for i in $(seq 0 23); do echo "std_${c#*:}_$i|$c|longsword,rapier,zweihander|$((12000+i*48))|48"; done; done
} | xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}
echo "끝 $(ls $O/*.json | wc -l) / 116 · $((SECONDS/60)) 분"
