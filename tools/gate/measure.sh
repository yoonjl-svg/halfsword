#!/usr/bin/env bash
# 관문 재기 (12/09 감사 N-049) — 관문 값을 한 번에 재어 'key value' 줄로 낸다. 재기만 한다(올리기 · 커밋 없음).
#  쓰는 법: bash tools/gate/measure.sh            → 재어 낸 값
#           bash tools/gate/measure.sh --check    → 재어 낸 값을 tools/gate/expected.txt 와 견줌 (다르면 종료 코드 1 · 다른 줄을 적음)
#  값: 싸움 결과 대조 여덟(fights12 · live · ft · ftd · corr · smoke · match_twin · team_fights) + 정직 심판(hon · 밖 힘 몫) + 빌드 · 이름 규칙.
#   지문 = 표준 출력의 sha256 앞 8자. corr 는 출력에 초 단위 시간이 들어 'IDENTICAL' 줄 수로 · smoke 는 OK 수/전체 수와 지문 둘 다.
#  값이 바뀌는 커밋은 expected.txt 를 같은 커밋에서 고치고, 그 커밋 글에 바뀐 값과 까닭을 적는다 (값 하나만 적지 않는다 — 모두 파일에 있다).
#  아는 깨짐 대조(npm test)는 따로 — 이 대본 앞에 돌린다.
set -u
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT" || exit 2
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
h() { sha256sum < "$1" | cut -c1-8; }
run() { local k=$1; shift; node "$@" > "$TMP/$k.out" 2> "$TMP/$k.err"; echo $? > "$TMP/$k.rc"; }

run fights12 tools/sim/fights12.mjs
run live tools/sim/live_battery.mjs
run ft tools/sim/finish_thrust.mjs 1 --stand
run ftd tools/sim/finish_thrust.mjs 1
run hon tools/sim/honesty.mjs --scene=fight
run corr tools/sim/corr_s0.mjs --limits=off,on
run smoke tools/sim/weapon_smoke.mjs
run match_twin tools/sim/match_twin.mjs
run team_fights tools/sim/team_fights.mjs 6 60 --modes=2v2,3v3,2v1 --jobs=1
npm run -s build > "$TMP/build.out" 2>&1; BUILD=$?
node tools/text/name_policy.mjs > "$TMP/np.out" 2>&1; NP=$?

{
  echo "fights12 $(h "$TMP/fights12.out")"
  echo "live $(h "$TMP/live.out")"
  echo "ft $(h "$TMP/ft.out")"
  echo "ftd $(h "$TMP/ftd.out")"
  echo "hon $(h "$TMP/hon.out")"
  echo "hon_share $(grep -m1 '선 힘 몫' "$TMP/hon.out" | sed -E 's/^[^)]*\) +([0-9.]+) %.*/\1/')"
  echo "corr $(grep -c 'IDENTICAL' "$TMP/corr.out")/12"
  echo "smoke $(grep -c ' OK ' "$TMP/smoke.out")/$(grep -cE ' (OK|FAIL|NAN|ERR)' "$TMP/smoke.out")"
  echo "smoke_hash $(h "$TMP/smoke.out")"
  echo "match_twin $(h "$TMP/match_twin.out")"
  echo "team_fights $(h "$TMP/team_fights.out")"
  echo "build $BUILD"
  echo "namepolicy $NP"
} > "$TMP/values.txt"
for k in fights12 live ft ftd hon corr smoke match_twin team_fights; do
  [ "$(cat "$TMP/$k.rc")" = 0 ] || echo "exit_$k $(cat "$TMP/$k.rc")" >> "$TMP/values.txt"
done
cat "$TMP/values.txt"
[ "$BUILD" = 0 ] || tail -5 "$TMP/build.out" >&2
[ "$NP" = 0 ] || tail -5 "$TMP/np.out" >&2

if [ "${1:-}" = "--check" ]; then
  grep -vE '^\s*(#|$)' tools/gate/expected.txt | sort > "$TMP/want.txt"
  sort "$TMP/values.txt" > "$TMP/got.txt"
  if diff -u "$TMP/want.txt" "$TMP/got.txt" > "$TMP/diff.txt"; then
    echo "GATE OK"
  else
    echo "GATE MISMATCH"; grep -E '^[-+][^-+]' "$TMP/diff.txt"
    exit 1
  fi
fi
