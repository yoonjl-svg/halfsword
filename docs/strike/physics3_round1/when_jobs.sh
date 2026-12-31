# 더 가르기(감사의 넷째 답): 때와 몫. 우치가타나끼리 192 판 — 일곱 꼴 + 낮은 자세 전부(되짚기 31) + 그대로(자세 재기) · 레이피어 표준 1152 판 — 세 꼴 + 갈린 쪽의 절반 하나. 씨앗 12001 ~. 끝난 일은 건너뜀
#  레이피어 절반은 값을 보기 앞에 정한 규칙(when_read.mjs half): 길이만 · 너비만 · 뒤로 갈 때만 가운데 문(≤ 102)을 넘은 것 중 제풀에 넘어짐이 가장 적은 것의 절반, 하나도 없으면 길이와 너비 함께의 절반
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; O=$S/r/when; mkdir -p $O; cd $R; export SCORE_ROOT=$R
one() { IFS='|' read -r f c w off n <<< "$1"; [ -s $O/$f.json ] && exit 0
 CAUSE=$c node --import ./tools/scorecard/cause.mjs --import ./docs/strike/physics3_round1/pose_look.mjs tools/sim/fall_context.mjs --expo --fights=$n --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1 && { [ -z "$c" ] || grep -q "^cause: $c .*$c [1-9]" $O/$f.txt; } && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one; export O; go() { xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}; }
std() { for i in $(seq 0 23); do echo "std_${1#*:}_$i|$1|longsword,rapier,zweihander|$((12000+i*48))|48"; done; }
{ for i in 0 1 2 3; do for c in jp:none jp:low jp:lowS jp:lowW jp:followB jp:followF jp:lowSh jp:lowWh jp:lowh; do echo "uch_${c#*:}_$i|$( [ $c = jp:none ] || echo $c)|uchigatana|$((12000+i*48))|48"; done; done
  for i in 0 1 2 3; do echo "std_none_$i||longsword,rapier,zweihander|$((12000+i*48))|48"; done; for c in it:len it:wid it:back; do std $c; done; } | go
h=$(node docs/strike/physics3_round1/when_read.mjs half $O $S/r/cause); echo "레이피어 절반: $h"; std $h | go
echo "끝 $(ls $O/*.json | wc -l) / 136 · $((SECONDS/60)) 분"
