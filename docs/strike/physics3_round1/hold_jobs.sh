# '낮은 채로 버티는 길' 재기(감사의 여섯째 편지). hold_jobs.sh uch|it — 우치가타나끼리 192 판(열 꼴 + 그대로 · 44 일) · 레이피어 표준 1152 판(네 꼴 + 그대로의 앞 192 판 · 100 일). 씨앗 12001 ~ 지금 그대로. 끝난 일은 건너뜀
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; O=$S/r/hold; mkdir -p $O; cd $R; export SCORE_ROOT=$R O
one() { IFS='|' read -r f h w off <<< "$1"; [ -s $O/$f.json ] && exit 0
 HOLD=$h node --import ./docs/strike/physics3_round1/hold.mjs tools/sim/fall_context.mjs --expo --fights=48 --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1 && ! grep -qE "^hold: .* 0( |$)" $O/$f.txt && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one
if [ "$1" = uch ]; then for i in 0 1 2 3; do for h in none leg125 leg15 reach quick hurry aidraw aidon aidon15 toe reach+hurry+aidraw; do echo "uch_${h}_$i|$( [ $h = none ] || echo jp:$h)|uchigatana|$((12000+i*48))"; done; done
else for h in none leg125 aidon aidside catchw; do for i in $(seq 0 $([ $h = none ] && echo 3 || echo 23)); do echo "std_${h}_$i|$( [ $h = none ] || echo it:$h)|longsword,rapier,zweihander|$((12000+i*48))"; done; done; fi | xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}
echo "끝 $1 $(ls $O/$1*.json $O/std*.json 2>/dev/null | sort -u | wc -l) · $((SECONDS/60)) 분"
