#!/bin/bash
# 시험 칸 만들기: bash mkcell.sh <새 칸 폴더(절대 경로)> — 본판 칸 p3 의 src · tools 는 진짜로 베끼고(고쳐도 p3 에 안 번짐) 나머지는 굳은 고리로 잇는다. 이미 있으면 아무것도 안 함.
set -e
SRC="$(cd "$(dirname "$0")/../r68L/p3" && pwd)"; DST="$1"
[ -n "$DST" ] || { echo "쓰는 법: bash mkcell.sh <새 칸 폴더>"; exit 2; }
[ -e "$DST" ] && { echo "이미 있음: $DST"; exit 0; }
mkdir -p "$DST"
for d in $(ls -A "$SRC"); do if [ "$d" = src ] || [ "$d" = tools ]; then cp -r "$SRC/$d" "$DST/$d"; else cp -al "$SRC/$d" "$DST/$d"; fi; done
echo "만듦: $DST (src · tools 는 따로 베낌)"
