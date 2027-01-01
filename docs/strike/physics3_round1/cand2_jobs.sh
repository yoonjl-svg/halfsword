# 후보 2(다리 힘 처음 값의 1.6 배 + 일본 걸음의 제동 0.1 m 부터) 재기. bash cand2_jobs.sh <1|2|3> — 끊기면 같은 부름으로 남은 일만
#  1 빠른 층 → 온 층의 표준 · 우치가타나 → 몫 가르기 → 전체 시험과 관문   2 온 층 나머지   3 세진 다리가 바꿀 줄(있는 도구 · 바탕과 후보) → 닻의 온 층
S=/tmp/claude-0/s/276668918487/scratchpad; R=/home/user/halfsword; C=$S/base/tools/scorecard/card.mjs; O=$S/r/cand2; mkdir -p $O; export S R O
card() { t=$SECONDS; node $C run --layer=$1 --out=$S/r/$2_$1 --root=$S/$2 $3 > $S/r/$2_$1.md 2> $S/r/$2_$1.log; echo "$2 $1 $3 끝값 $? · $((SECONDS-t)) s"; }
one() { IFS='|' read -r f root h w off <<< "$1"; [ -s $O/$f.json ] && exit 0
 cd $S/$root; SCORE_ROOT=$S/$root HOLD=$h node --import $R/docs/strike/physics3_round1/hold.mjs $R/tools/sim/fall_context.mjs --root=$S/$root --expo --fights=48 --offset=$off --fightWeapons=$w --json=$O/$f.tmp > $O/$f.txt 2>&1 && ! grep -qE "^hold: .* 0( |$)" $O/$f.txt && mv $O/$f.tmp $O/$f.json || echo "안 끝남 $f"; }
ext() { IFS='|' read -r f root a <<< "$1"; [ -s $O/$f.out ] && exit 0; cd $S/$root; node $a > $O/$f.tmp 2> $O/$f.err; echo "$f 끝값 $?"; mv $O/$f.tmp $O/$f.out; }
export -f one ext
case $1 in
1) card fast c2; card full c2 --only=std,uch
 { for i in 0 1 2 3; do echo "uch_both_$i|c2||uchigatana|$((12000+i*48))"; echo "uch_leg16_$i|base|all:leg16|uchigatana|$((12000+i*48))"; done; for i in $(seq 0 23); do echo "std_both_$i|c2||longsword,rapier,zweihander|$((12000+i*48))"; done; } | xargs -P 4 -d '\n' -I{} bash -c 'one "$1"' _ {}
 echo "몫 $(ls $O/*.json | wc -l) / 32"; card full c2 --only=suite,gate;;
2) card full c2;;
3) for r in base c2; do echo "run_$r|$r|tools/sim/run_measure.mjs"; echo "dig_$r|$r|tools/sim/de_dig_feel.mjs --dur=1.5"; echo "shove_$r|$r|tools/sim/shove_check.mjs --quick"; echo "getup_$r|$r|tools/sim/getup_probe.mjs --mode=both --seeds=40,41,42,43,44,45,46,47 --jit --quiet"; done | xargs -P 4 -d '\n' -I{} bash -c 'ext "$1"' _ {}; card full anchor;;
esac
echo "끝 $1 · $((SECONDS/60)) 분"
