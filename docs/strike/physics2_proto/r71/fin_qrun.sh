# 줄마다 '<끝났는지 묻는 명령> ||| <돌릴 명령>' 인 일 목록을 차례대로 — 끝난 일은 건너뛰고 한 번에 MAXJOBS 개까지만 (다시 떠도 같은 명령으로 이어 돌림)
#  쓰기: S=… [MAXJOBS=100] [PAR=4] bash qrun.sh <일 목록>
J=$1; T=$(mktemp)
while IFS= read -r line; do c=${line%% ||| *}; r=${line#* ||| }; bash -c "$c" >/dev/null 2>&1 || echo "$r" >> $T; done < $J
echo "남은 일 $(wc -l < $T) / $(wc -l < $J)"
head -n ${MAXJOBS:-100} $T | xargs -P ${PAR:-4} -d '\n' -I{} bash -c 'nice -n 5 bash -c "{}"'
: > $T; while IFS= read -r line; do c=${line%% ||| *}; r=${line#* ||| }; bash -c "$c" >/dev/null 2>&1 || echo "$r" >> $T; done < $J
echo "QBATCH_DONE $J 남은 일 $(wc -l < $T)"; rm -f $T
