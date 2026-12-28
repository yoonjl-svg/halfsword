#!/bin/bash
# run_jobs.sh — 줄 목록을 나란히 돌림(재기만). 줄 = '끝났나 보는 조건 ||| 명령'. S=<임시 뿌리> bash run_jobs.sh <나란히 수> <목록> [목록 …]   (저장소 뿌리에서 부름 · 끊기면 같은 명령으로 남은 줄만 이어 돎)
export S; J=$1; shift
one() { local l="$1" c="${1%% ||| *}" m="${1#* ||| }"; bash -c "$c" >/dev/null 2>&1 && return 0; bash -c "$m"; bash -c "$c" >/dev/null 2>&1 || echo "안 끝남: ${m:0:200}"; }
export -f one
cat "$@" | grep ' ||| ' | tr '\n' '\0' | xargs -0 -P "$J" -I{} bash -c 'one "$1"' _ {}
echo "다 돎 $(date -u +%H:%M:%S)"
