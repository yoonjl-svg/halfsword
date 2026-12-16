#!/bin/bash
# wt_ph.sh — (재기만 · 12/16) 탭 찌르기 탐침(r69/wt_game.mjs)의 '탭을 내는 때'(스틱을 민 뒤 1.2 ~ 1.8 s)를 PHOFF s 만큼 늦춰 돌림 — 걸음의 어느 박자에서 탭이 나오느냐에 값이 달렸는지 보려고.
#  쓰기: PHOFF=0.08 bash wt_ph.sh <칸> <무기> <상대 거리> <흔듦 범위>   (임시 본을 만들어 돌리고 지움 · 나머지 인자는 정식 줄과 같음)
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp --suffix=.mjs)"
sed 's|const ph = (args.ph != null ? +args.ph : 1.2 + 0.6 \* R())|const ph = (args.ph != null ? +args.ph : 1.2 + 0.6 * R()) + +(process.env.PHOFF ?? 0)|' "$here/../r69/wt_game.mjs" > "$tmp"
grep -q 'process.env.PHOFF' "$tmp" || { echo "끼울 줄을 못 찾음"; rm -f "$tmp"; exit 2; }
node "$tmp" --root="$1" --weapon="$2" --variants="$4" --foe="$3" --taps=1 --stopAfter=1.0 --secs=6 --settle=3.0,0.013,576 --game --rows 2>&1
rm -f "$tmp"
