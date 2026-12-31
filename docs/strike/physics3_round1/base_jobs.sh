S=/tmp/claude-0/s/276668918487/scratchpad; C=$S/base/tools/scorecard/card.mjs; J=std/fall_aid_7000.json,std/dt_aid_9581.txt,cells/uch_h0_1.json,pr/circle_uchigatana.txt
echo "검산 $(date +%T)"
node $C run --layer=full --out=$S/r/chk_base --root=$S/base --only=$J >/dev/null 2>$S/r/chk_base.log &
wait; node $C run --layer=full --out=$S/r/chk_anchor --root=$S/anchor --only=$J >/dev/null 2>$S/r/chk_anchor.log
bad=0; for n in base anchor; do for f in ${J//,/ }; do cmp -s $S/r/chk_$n/$f $S/r/${n}_full/$f && echo "$n $f 글자까지 같음" || { echo "$n $f 다름"; bad=1; }; done; done
[ $bad = 1 ] && { echo "멈춤 — 처음부터 재야 함"; exit 1; }
for n in base anchor; do t=$SECONDS; node $C run --layer=full --out=$S/r/${n}_full --root=$S/$n >$S/r/${n}_full.md 2>$S/r/${n}_full.log; echo "$n 온 층 새 일 끝값 $? · $((SECONDS-t)) s"; done
t=$SECONDS; node $C run --layer=fast --out=$S/r/base_fast --root=$S/base >$S/r/base_fast.md 2>$S/r/base_fast.log; echo "빠른 층 끝값 $? · $((SECONDS-t)) s · $(date +%T)"
