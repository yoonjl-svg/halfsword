# 더 가르기의 덧붙임(감사의 다섯째 답): 걷는 높이를 뒤로 갈 때만 — 온 값 · 절반. 우치가타나끼리 192 판씩. 앞 재기(when_jobs.sh)가 끝난 뒤에 부름. 부름: bash when_jobs2.sh <이 가지의 칸>
S=/tmp/claude-0/s/276668918487/scratchpad; R=${1:-/home/user/halfsword}; O=$S/r/when; cd $R; export SCORE_ROOT=$R O
one() { [ -s $O/uch_$1_$2.json ] || { CAUSE=jp:$1 node --import ./tools/scorecard/cause.mjs --import ./docs/strike/physics3_round1/pose_look.mjs tools/sim/fall_context.mjs --expo --fights=48 --offset=$((12000+$2*48)) --fightWeapons=uchigatana --json=$O/uch_$1_$2.tmp > $O/uch_$1_$2.txt 2>&1 && grep -q "jp:$1 [1-9]" $O/uch_$1_$2.txt && mv $O/uch_$1_$2.tmp $O/uch_$1_$2.json; }; }
export -f one; for c in lowB lowBh; do for i in 0 1 2 3; do echo "$c $i"; done; done | xargs -P 4 -L1 bash -c 'one "$1" "$2"' _
echo "덧붙임 끝 $(ls $O/uch_lowB*.json | wc -l) / 8"
