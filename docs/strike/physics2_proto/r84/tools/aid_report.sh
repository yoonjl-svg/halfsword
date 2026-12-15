#!/usr/bin/env bash
# aid_report.sh — '도움 하나의 보고 틀'을 한 번에 낸다 (재기만 · 칸 안의 src/config.js AID.<이름> 값만 잠깐 바꿨다가 0 으로 되돌림 — 본판 · physics-2 저장소에는 쓰지 않음).
#  쓰기: bash aid_report.sh <칸 뿌리> <AID 칸 이름> <켠 값> [무기=longsword] [판 수=16] [낼 폴더=<칸>/../aid_<이름>]
#   예:  bash aid_report.sh $S/r84/rules/wt paceMax 0.1 longsword 16
#  앞서 갖출 것: 칸의 src/config.js AID 안에 `<이름>: 0,` 줄이 있고(올릴 때의 값 = 0), 도움 코드는 Fighter.driveAid 안에서 `AID.<이름> > 0` 일 때만 돈다.
#  내는 것 (차례대로 · 재는 프로세스는 늘 하나 · nice 3):
#   ① 0 이면 같음   — 값 0 인 칸의 honesty --scene=fight 지문(hon) · hon_share 가 tools/gate/expected.txt 와 같은가 (+ 바탕 칸을 BASE=<본판 칸> 로 주면 walk 출력을 글자까지 견줌)
#   ② 정직 심판 갈래 — 값 0 · 켠 값의 honesty walk · fight 의 '선언된 밖 도움' 줄(돌리는 토크 · 기울기 토크 · 드는 힘 · 수평 힘 — 평균 · 스텝 최고 · 걸린 스텝) · 힘 몫 · 일 몫 · hon · hon_share 앞 → 뒤
#   ③ 발 미끄럼     — foot_slip.mjs walk · run (사람 입력) 값 0 · 켠 값: 걸음마다 미끄럼 · 길 1 m 마다 미끄럼 · 넘어짐 · 빠르기 · 첫 1 s · 2 s 에 간 길
#   ④ 되찾는 것 · 맞바꿈 줄 — 이 대본이 재지 않음: 줄마다의 과녁 대본과 표준 묶음 명령을 끝에 적어 줌
set -u
CELL=$(cd "$1" && pwd); NAME=$2; VAL=$3; WEAPON=${4:-longsword}; N=${5:-16}; OUT=${6:-$CELL/../aid_$NAME}
HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
setv() { python3 - "$CELL/src/config.js" "$NAME" "$1" <<'EOF'
import re, sys
p, name, val = sys.argv[1:]
s = open(p, encoding='utf-8').read()
a = s.index('export const AID = {'); b = s.index('\n};', a)
blk, n = re.subn(r'(\n\s*' + re.escape(name) + r': )[-0-9.e]+(,)', r'\g<1>' + val + r'\g<2>', s[a:b])
if n != 1: sys.exit(f'AID.{name} 줄을 {n} 개 찾음 — 하나여야 함')
open(p, 'w', encoding='utf-8').write(s[:a] + blk + s[b:])
EOF
}
trap 'setv 0' EXIT
hon() { local w=(); [ "$1" != fight ] && [ "$WEAPON" != longsword ] && w=(--weapon="$WEAPON"); (cd "$CELL" && nice -n 3 node tools/sim/honesty.mjs --scene="$1" "${w[@]}" > "$OUT/hon_$1_$2.txt" 2> "$OUT/hon_$1_$2.err"); } # fight 는 관문과 같은 꼴(무기 인자 없음 — 지문을 expected.txt 와 견주려고)
slip() { nice -n 3 node "$HERE/foot_slip.mjs" --root="$CELL" --scene="$1" --weapon="$WEAPON" --variants=0-$((N - 1)) --secs="$3" --rows --json="$OUT/slip_$1_$2.json" > "$OUT/slip_$1_$2.txt" 2>&1; }
h8() { sha256sum < "$1" | cut -c1-8; }
share() { grep -m1 '선 힘 몫' "$1" | sed -E 's/^[^)]*\) +([0-9.]+) %.*/\1/'; }
for tag in zero on; do
  [ $tag = zero ] && setv 0 || setv "$VAL"
  hon walk $tag; hon fight $tag; slip walk $tag 8; slip run $tag 10
done
setv 0
{
  echo "== 도움 AID.$NAME = $VAL · 무기 $WEAPON · 발 미끄럼 $N 판 · 칸 $CELL =="
  echo "① 0 이면 같음: hon $(h8 "$OUT/hon_fight_zero.txt") · hon_share $(share "$OUT/hon_fight_zero.txt")  ←→  관문 기대값 $(grep -E '^hon(_share)? ' "$CELL/tools/gate/expected.txt" | tr '\n' ' ')"
  [ -n "${BASE:-}" ] && { (cd "$BASE" && nice -n 3 node tools/sim/honesty.mjs --scene=walk --weapon="$WEAPON" > "$OUT/hon_walk_base.txt" 2>/dev/null); cmp -s "$OUT/hon_walk_base.txt" "$OUT/hon_walk_zero.txt" && echo "   바탕 칸 walk 출력과 글자까지 같음" || echo "   바탕 칸 walk 출력과 다름 (!)"; }
  for sc in walk fight; do for tag in zero on; do
    echo "② honesty $sc · $([ $tag = zero ] && echo 0 || echo "$VAL"): hon $(h8 "$OUT/hon_${sc}_$tag.txt") · 힘 몫 $(share "$OUT/hon_${sc}_$tag.txt") %"
    grep -E '선언된 밖 도움|몸:' "$OUT/hon_${sc}_$tag.txt" | sed -E 's/ · 힘 크기 합.*(· 걸린 스텝)/ \1/; s/ · 골반 높이.*(· 옮긴 거리)/ \1/; s/ · 칼끝.*//' | sed 's/^/   /'
  done; done
  for sc in walk run; do for tag in zero on; do echo "③ 발 미끄럼 $sc · $([ $tag = zero ] && echo 0 || echo "$VAL"): $(tail -1 "$OUT/slip_${sc}_$tag.txt" | sed -E 's/,"ruler".*/}/')"; done; done
  echo "④ 되찾는 것(과녁 값) = 그 줄의 대본으로 값 0 · 켠 값 두 번 (예: node docs/strike/physics2_proto/r69/walk_act.mjs --root=<칸> --weapon=$WEAPON --act=<동작> --variants=0-15)"
  echo "   맞바꿈 줄 = S=<임시 뿌리> CELL=\"aid:<켠 칸>\" BASE=\"base:<본판 칸>\" bash docs/strike/physics2_proto/r77/gen_jobs_std.sh > jobs.txt → 돌린 뒤 node docs/strike/physics2_proto/r77/sum_all.mjs <폴더> base aid · 시험 전부 · 관문은 총괄 차례에"
} | tee "$OUT/report.txt"
