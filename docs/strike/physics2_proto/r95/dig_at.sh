#!/bin/bash
# dig_at.sh — (재기만 · 12/16 · 감사 마흔넷째 4) 파고들기가 나는 순간의 몸을 판마다 적음. r69/walk_act.mjs 에 줄 하나를 끼운 임시 본을 돌리고 지운다.
#  쓰기: bash dig_at.sh <칸> <흔듦 범위> [무기=longsword]   → 'DG {…}' 줄들 + 판마다 한 줄(--rows) + 끝 JSON. 모아 읽기: python3 dig_at_sum.py <파일 …>
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp --suffix=.mjs)"
awk -f "$here/dig_at.awk" "$here/../r69/walk_act.mjs" > "$tmp"
node "$tmp" --root="$1" --weapon="${3:-longsword}" --act=dig --period=3.2 --rows --variants="$2" 2>&1
rm -f "$tmp"
