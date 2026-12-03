# 마지막 판정 탐침 (다): 새 흔듦 576 ~ 831 (무기마다 256 판 · 64 판씩 끊음). 쓰기: CELLS="이름:칸 …" bash gen.sh > jobs_<이름>.txt
W=/home/user/halfsword/docs/strike/physics2_proto/r69/walk_act.mjs; O=$S/r68L/fin
job() { # 이름 무기 덧붙임…
  local k=$1 w=$2; shift 2
  for r in 576-639 640-703 704-767 768-831; do for c in $CELLS; do n=${c%%:*}; p=${c#*:}
    echo "node $W --root=$p --weapon=$w $* --variants=$r > $O/${k}_${n}_${w}_$r.txt 2>&1"
  done; done
}
for w in zweihander rapier longsword; do
  job standside $w --act=side --stick=0,0 --rows
  job side $w --act=side --rows
  job runwalk $w --act=runwalk --secs=14
done
for w in rapier zweihander longsword; do
  job runstop $w --act=runstop --hold=1.2 --secs=14
  job runthrust $w --act=runthrust --secs=14
  job turn $w --act=runstop --stick=1,0 --hold=1.2 --secs=14
  job stop $w --act=stop --hold=1.2 --period=2.4
  job reverse $w --act=reverse --hold=1.8 --period=4.5
done
for w in longsword rapier zweihander; do # (12/03 밤: 처음에는 긴칼만 쟀다 — 규칙이 무기마다 256 판이라 셋 다)
  job dig $w --act=dig --period=3.2
  job backburst $w --act=backburst --period=3.2
done
for w in rapier zweihander longsword; do
  job thrust $w --act=thrust
  job cut $w --act=cut
  job cutcombo $w --act=cutcombo
  job block $w --act=block
  job thrustnear $w --act=thrustnear --secs=5
  job cutnear $w --act=cutnear --secs=5
  job bump $w --act=bump --secs=5 # (12/03 밤: 처음에는 레이피어를 뺐다 — 셋 다)
done
