#!/bin/bash
# r51 rig4 — 모든 줄 (두 칼). 쓰는 법: bash $S/r51/run_all.sh  (결과 out/*.jsonl · 기록 out/*.err)
R=$(cd $(dirname $0) && pwd); C=$R/cell_km; E=$R/pkg; O=$R/out; mkdir -p $O
r() { n=$1; shift; node $R/rig4.mjs --root=$C --engine=$E --out=$O/$n.jsonl "$@" 2> $O/$n.err; }
for W in rapier longsword; do
  r main_$W  --w=$W --cand=KM,KM2 --suite=t13,t14,t15,strong,pair --hfirst=1 &
  r hlast_$W --w=$W --cand=KM,KM2 --suite=t13,t14 &
  r imp_$W   --w=$W --cand=KM,KM2 --suite=t13,t14 --hfirst=1 --fmode=imp &
  r cmp_$W   --w=$W --cand=K0,KL,KMbig,KM0 --suite=cmp --hfirst=1 &
  wait
  r dt240_$W --w=$W --cand=KM,KM2 --suite=t13,t15 --hfirst=1 --dt=240 &
  r kmc6_$W  --w=$W --cand=KM --suite=t13,t15 --hfirst=1 --kmc=1e6 &
  r nopred_$W --w=$W --cand=KM --suite=t15 --pred=0 &
  wait
done
# posm(붙든 닻 + 스프링 · 상한) + pred=2(길을 칼 질량으로 줄여 봄)
for W in rapier longsword; do
  r P_main_$W  --w=$W --cand=KM,KM2 --suite=t13,t14,t15,strong,pair --hfirst=1 --posm=1 --pred=2 &
  r P_hlast_$W --w=$W --cand=KM,KM2 --suite=t13,t14 --posm=1 --pred=2 &
  r P_dt240_$W --w=$W --cand=KM,KM2 --suite=t13,t15 --hfirst=1 --posm=1 --pred=2 --dt=240 &
  r P_cmp_$W   --w=$W --cand=KMbig,KM0,KM2big,KM20 --suite=cmp,rprobe --hfirst=1 --posm=1 --pred=2 &
  wait
done
