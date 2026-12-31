# 일곱째 편지의 넷(가 → 나 → 다 → 라). 씨앗은 앞과 같음 · 끝난 일은 건너뜀 · 다 · 라의 문턱은 hold2_read.mjs pick 이 미리 적은 문대로 고름
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; O=$S/r/hold2; mkdir -p $O; cd $R; export SCORE_ROOT=$R O
one() { IFS='|' read -r f h w off <<< "$1"; [ -s $O/$f.json ] && exit 0
 if [ $w = bot ]; then HOLD=$h SB_FOE_PROF=4 node --import ./docs/strike/physics3_round1/hold.mjs tools/sim/cut_parity.mjs run --seeds=$off --json=$O/$f.tmp > $O/$f.txt 2>&1
 else HOLD=$h node --import ./docs/strike/physics3_round1/hold.mjs tools/sim/fall_context.mjs --expo --fights=48 --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1; fi
 [ $? = 0 ] && ! grep -qE "^hold: .* 0( |$)" $O/$f.txt && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one; run() { xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}; }
for i in 0 1 2 3; do for h in none aidon aidon10 aidon20 leg125+aidraw; do echo "uch_${h}_$i|$( [ $h = none ] || echo jp:$h)|uchigatana|$((12000+i*48))"; done; done | run
P=$(node docs/strike/physics3_round1/hold2_read.mjs pick $O); echo "고른 문턱: $P"
for h in none $P leg125; do for i in $(seq 0 23); do echo "std_${h}_$i|$( [ $h = none ] || echo all:$h)|longsword,rapier,zweihander|$((12000+i*48))"; done; done | run
for h in none $P leg125; do for i in $(seq 1 8); do echo "bot_${h}_$i|$( [ $h = none ] || echo all:$h)|bot|$i"; done; done | run
echo "끝 $(ls $O/*.json | wc -l) / 116 · $((SECONDS/60)) 분"
