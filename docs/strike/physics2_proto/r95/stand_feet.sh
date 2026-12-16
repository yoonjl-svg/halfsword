#!/bin/bash
# stand_feet.sh — (재기만 · 12/16 · 감사 마흔다섯째 5 ㉠) 서기 동작(dig · backburst)의 '다시 누르는 때'를 바꿔 봄: 대본은 '골반이 서자마자'(걸음 빠르기 < 0.25 · 걷지 않음) 누르는데,
#  여기서는 그때 **두 발이 다 땅에 닿은 뒤** 누른다(박차기를 거는 조건 — gait.js 의 legs.F.stance && legs.B.stance — 이 서는 때). 'GAP <s> REL <s> STOP <s>' 줄 = 골반이 선 때부터 두 발이 닿을 때까지 기다린 시간 · 스틱을 놓은 때부터 다시 누른 때까지 · 놓은 때부터 골반이 선 때까지.
#  쓰기: bash stand_feet.sh <칸> <무기> <동작 dig|backburst> <흔듦 범위>   (r69/walk_act.mjs 의 한 줄을 바꾼 임시 본을 돌리고 지움)
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp --suffix=.mjs)"
python3 - "$here/../r69/walk_act.mjs" "$tmp" <<'PY'
import sys
s = open(sys.argv[1], encoding='utf-8').read()
old = "if ((Math.hypot(g.vf.x, g.vf.z) < 0.25 && !g.walking) || t - st0 > 1.5) { sph = 'go'; st0 = t; cur.t0 = t; }"
new = "{ const c1 = Math.hypot(g.vf.x, g.vf.z) < 0.25 && !g.walking; if (c1 && globalThis.__t1 == null) globalThis.__t1 = t; if ((c1 && g.legs.F.stance && g.legs.B.stance) || t - st0 > 1.5) { console.log('GAP ' + (globalThis.__t1 == null ? 'cap' : (t - globalThis.__t1).toFixed(3)) + ' REL ' + (t - st0).toFixed(3) + ' STOP ' + (globalThis.__t1 == null ? 'cap' : (globalThis.__t1 - st0).toFixed(3))); globalThis.__t1 = null; sph = 'go'; st0 = t; cur.t0 = t; } }"
assert s.count(old) == 1
open(sys.argv[2], 'w', encoding='utf-8').write(s.replace(old, new))
PY
node "$tmp" --root="$1" --weapon="$2" --act="$3" --period=3.2 --rows --variants="$4" 2>&1
rm -f "$tmp"
