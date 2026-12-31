S=/tmp/claude-0/s/276668918487/scratchpad; C=$S/base/tools/scorecard/card.mjs
m() { t=$SECONDS; node $C run --layer=$2 --out=$S/r/$1_$2 --root=$S/$1 >$S/r/$1_$2.md 2>$S/r/$1_$2.log; echo "$1 $2 끝값 $? · $((SECONDS-t)) s · $(tail -1 $S/r/$1_$2.log)"; }
[ "$1" = base ] && { m base full; m base fast; } || m anchor full
