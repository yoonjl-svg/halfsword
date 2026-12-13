# gen_jobs.sh — 일본 걸음 과제의 맞바꿈 재기 일 목록(일본 칼이 드는 판 · 새 씨앗). 쓰기: S=<임시 칸 뿌리> CELLS="이름:칸 …" bash gen_jobs.sh > jobs.txt  →  PAR=4 bash $S/r68L/fin/qrun.sh jobs.txt
#  줄 꼴 = '<끝났는지 묻는 명령> ||| <돌릴 명령>'(qrun.sh). 내는 곳 $S/r77/big. 무기 돌림 FWJ = 일본 칼 하나 + 다른 유파 칼 하나가 번갈아(판마다 일본 몸 하나).
R=/home/user/halfsword/docs/strike/physics2_proto; O=$S/r77/big; FWJ=uchigatana,longsword,kusanagi,rapier,muramasa,zweihander
W=$R/r69/walk_act.mjs; Y=$R/r72/walk_act_y.mjs
act() { # 이름 무기 덧붙임… — (다) 동작 하나씩 · 흔듦 576 ~ 831(64 판씩 넷)
  local k=$1 w=$2; shift 2
  for r in 576-639 640-703 704-767 768-831; do for c in $CELLS; do n=${c%%:*}; p=${c#*:}; f=$O/${k}_${n}_${w}_$r.txt
    echo "[ \$(grep -c '^{\"act\"' $f 2>/dev/null || echo 0) -ge 1 ] ||| node $TOOL --root=$p --weapon=$w $* --variants=$r > $f 2>&1"
  done; done
}
for w in ${ACTW:-uchigatana}; do
  TOOL=$W
  act standside $w --act=side --stick=0,0 --rows; act side $w --act=side --rows; act runwalk $w --act=runwalk --secs=14
  act runstop $w --act=runstop --hold=1.2 --secs=14; act runthrust $w --act=runthrust --secs=14; act turn $w --act=runstop --stick=1,0 --hold=1.2 --secs=14
  act stop $w --act=stop --hold=1.2 --period=2.4; act reverse $w --act=reverse --hold=1.8 --period=4.5
  act dig $w --act=dig --period=3.2; act backburst $w --act=backburst --period=3.2
  act thrust $w --act=thrust; act cut $w --act=cut; act cutcombo $w --act=cutcombo; act block $w --act=block
  TOOL=$Y
  act thrustnear $w --act=thrustnear --secs=5 --rows; act cutnear $w --act=cutnear --secs=5 --rows; act bump $w --act=bump --secs=5 --rows
done
# (가)(나) AI 싸움 1152 판(48 판 × 24 묶음) — 넘어짐 · 제풀에 넘어짐
for i in $(seq 0 23); do o=$((9000 + 50 * i)); for c in $CELLS; do n=${c%%:*}; p=${c#*:}
  echo "[ -s $O/fall_${n}_$o.json ] ||| cd $p && node tools/sim/fall_context.mjs --fights=48 --offset=$o --fightWeapons=$FWJ --rows --all --json=$O/fall_${n}_$o.json > $O/fall_${n}_$o.txt 2>&1"
done; done
# (라) 무기끼리 1728 판(48 판 × 36 묶음)
for i in $(seq 0 35); do a=$((12001 + 48 * i)); b=$((a + 47)); for c in $CELLS; do n=${c%%:*}; p=${c#*:}
  echo "[ \$(grep -c '^{' $O/dt_${n}_$a.txt 2>/dev/null || echo 0) -ge 48 ] ||| FW=$FWJ node $R/r77/duel_tally_w.mjs $p $a $b > $O/dt_${n}_$a.txt 2>&1"
done; done
# (라) 상대 앞 탭 찌르기 — 다 뻗는 때
for foe in 2.6 2.9; do for r in 576-639 640-703 704-767 768-831; do for c in $CELLS; do n=${c%%:*}; p=${c#*:}; f=$O/wt_${n}_uchigatana_${foe}_$r.txt
  echo "[ \$(grep -c '^{' $f 2>/dev/null || echo 0) -ge 1 ] ||| node $R/r69/wt_game.mjs --root=$p --weapon=uchigatana --variants=$r --foe=$foe --taps=1 --stopAfter=1.0 --secs=6 --settle=3.0,0.013,576 --game --rows > $f 2>&1"
done; done; done
