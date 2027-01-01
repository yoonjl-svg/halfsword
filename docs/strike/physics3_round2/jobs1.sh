# 2 바퀴 1: 까닭 가르기와 받치는 쪽. SCRATCH=<원본 폴더> bash jobs1.sh <꼴…> — 꼴 = it:<…>(cause.mjs) 또는 aid…(hold.mjs, 이탈리아 몸만), +로 이으면 둘 다. 끝난 일은 건너뜀
S=${SCRATCH:?원본을 둘 폴더}; T=$S/r2tree; O=$S/r/r2; mkdir -p $O; cd $T; export SCORE_ROOT=$T O
one() { IFS='|' read -r f c h i <<< "$1"; [ -s $O/$f.json ] && exit 0
 CAUSE=$c HOLD=$h node --import ./tools/scorecard/cause.mjs --import ./docs/strike/physics3_round1/hold.mjs tools/sim/fall_context.mjs --expo --fights=48 --offset=$((12000+i*48)) --fightWeapons=longsword,rapier,zweihander --pick=rapier --json=$O/$f.tmp > $O/$f.txt 2>&1
 [ $? = 0 ] && ! grep -qE "^(hold|cause): .* 0( |$)" $O/$f.txt && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
export -f one
for k in "$@"; do c=; h=; for p in ${k//+/ }; do case $p in none) ;; it:*) c=$p;; *) h=it:$p;; esac; done
 for i in $(seq 0 23); do echo "${k//:/_}_$i|$c|$h|$i"; done | xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}; echo "$k $(ls $O/${k//:/_}_[0-9]*.json | wc -l)/24 · $((SECONDS/60)) 분"; done
