# 걸음 1-1: 표준 꼴 1152 판(12001~) · 우치가타나끼리 192 판(12001~) × 꼴 넷 + 칼 × 걸음 네 칸 + 버티기. 끝난 일은 건너뜀
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; O=$S/r/cause; mkdir -p $O; cd $R; export SCORE_ROOT=$R
one() { IFS='|' read -r f c w off n <<< "$1"; [ -s $O/$f.json ] && exit 0
 CAUSE=$c node --import ./tools/scorecard/cause.mjs tools/sim/fall_context.mjs --expo --fights=$n --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1 && { [ -z "$c" ] || grep -q "^cause: $c .*$c [1-9]" $O/$f.txt; } && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one; export O
{ for c in "" back0 clash0 arm05; do k=${c:-none}
   for i in $(seq 0 23); do echo "std_${k}_$i|$c|longsword,rapier,zweihander|$((12000+i*48))|48"; done
   for i in 0 1 2 3; do echo "uch_${k}_$i|$c|uchigatana|$((12000+i*48))|48"; done; done
  for i in 0 1 2 3; do echo "uch_gde_$i|gait:de|uchigatana|$((12000+i*48))|48"; echo "ls_none_$i||longsword|$((12000+i*48))|48"; echo "ls_gjp_$i|gait:jp|longsword|$((12000+i*48))|48"; done
} | xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}
for w in "jp|" "jpoff|" "de|" "jp|gait:de" "de|gait:jp"; do CAUSE=${w#*|} node --import ./tools/scorecard/cause.mjs tools/sim/steady_check.mjs shake --who=${w%|*} --kinds=push-chest --push=120,160 2>&1 | grep push-chest | sed "s/^/[${w}] /" & done > $O/steady.txt; wait
echo "끝 $(ls $O/*.json | wc -l) / 124 · $((SECONDS/60)) 분"
