#!/bin/bash
# 반박 다시 재기. bash $S/r51/chk/run_chk.sh → chk/o/*.jsonl
C=$(cd $(dirname $0) && pwd); R=$(dirname $C); O=$C/o; mkdir -p $O; cd /tmp
r() { n=$1; shift; node $C/rig4b.mjs --root=$R/cell_km --engine=$R/pkg --out=$O/$n.jsonl "$@" 2> $O/$n.err; }
for W in rapier longsword; do
  r cmp_$W   --w=$W --cand=K0,KL,KMbig,KM0 --suite=cmp --hfirst=1 &
  r main_$W  --w=$W --cand=KM --suite=t13,t14,t15,pair --hfirst=1 &
  r Pmain_$W --w=$W --cand=KM,KM2 --suite=t13,t14,t15,strong,pair --hfirst=1 --posm=1 --pred=2 &
  r Pbrk_$W  --w=$W --cand=KM2 --suite=brk --hfirst=1 --posm=1 --pred=2 &
  wait
  r brk_$W   --w=$W --cand=KM --suite=brk --hfirst=1 &
  r kmcHi_$W --w=$W --cand=KM --suite=t13,t14 --hfirst=1 --kmc=1e10 &
  r kmcLo_$W --w=$W --cand=KM --suite=t13,t14 --hfirst=1 --kmc=1e8 &
  r P240_$W  --w=$W --cand=KM2 --suite=t13,t15,brk --hfirst=1 --posm=1 --pred=2 --dt=240 &
  wait
  r ptHi_$W  --w=$W --cand=KM2 --suite=t13,t14 --hfirst=1 --posm=1 --pred=2 --ptol=0.00005 &
  r ptLo_$W  --w=$W --cand=KM2 --suite=t13,t14 --hfirst=1 --posm=1 --pred=2 --ptol=0.005 &
  r Phlast_$W --w=$W --cand=KM2 --suite=t13,t14 --posm=1 --pred=2 &
  wait
done
