#!/bin/bash
# dig_trace.sh — (재기만 · 12/16) 동작 탐침 한 판을 0.05 s 마다 따라가 봄. r69/walk_act.mjs 에 자취 줄 하나를 끼운 임시 본을 만들어 돌리고 지운다.
#  쓰기: bash dig_trace.sh <칸> <흔듦> [T0=0] [T1=99] [무기=longsword] [동작=dig] [주기=3.2]
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp --suffix=.mjs)"
awk -f "$here/tr_line.awk" "$here/../r69/walk_act.mjs" > "$tmp"
TR="$2" T0="${3:-0}" T1="${4:-99}" node "$tmp" --root="$1" --weapon="${5:-longsword}" --act="${6:-dig}" --period="${7:-3.2}" --variants="$2-$2" 2>&1 | grep -v '^{' | cut -f2-
rm -f "$tmp"
