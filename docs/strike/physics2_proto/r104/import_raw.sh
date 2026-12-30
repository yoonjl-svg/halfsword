#!/bin/bash
# import_raw.sh — 덩이 6 의 원본 넷을 성적표 온 층의 꼴로 풀어 놓음 (파일 이름만 바꿈 · 값은 안 건드림)
#  bash docs/strike/physics2_proto/r104/import_raw.sh <풀 폴더>   (저장소 뿌리에서) → <풀 폴더>/{base,side,go,go2}
#   base = 본판 e68509ea · side = 옆걸음 고침(= 지금 본판 3bdfa314) · go = 출발만 2 · go2 = 2 / 2.67 (뒤의 둘은 문이 안 선 뒤 끊어 원본이 다 있지 않음)
set -e; O=$(realpath -m "$1"); P=docs/strike/physics2_proto; T=$(mktemp -d); trap 'rm -rf $T' EXIT; mkdir -p "$O"
for f in r102/raw/c6 r103/raw/s1 r103/raw/c8 r103/raw/c7 r104/raw/extra; do tar xzf $P/$f.tar.gz -C $T; done
lay() { # <이름> <원본 폴더> <탐침 폴더> <탐침 이름표>
  local n=$1 s=$2 p=$3 t=$4 d f b; mkdir -p $O/$n/pr
  for d in std cells scr ti1 ti2 ab; do [ -d $s/$d ] && [ -n "$(ls $s/$d)" ] && cp -rL $s/$d $O/$n/; done
  for f in $p/*; do b=$(basename $f); case $b in *_${t}_*|*_${t}.txt) b=${b/_${t}_/_}; b=${b/_${t}.txt/.txt};; circle_*|sidetap_*) [ $n = base ] && continue;; *) continue;; esac; cp -L $f $O/$n/pr/$b; done
}
lay base $T/c6 $T/pr7 ma; lay side $T/s1 $T/s1/pr s1; lay go $T/c8 $T/c8/pr d1; lay go2 $T/c7 $T/pr7 d1
cp -r $T/base/* $O/base/; cp -r $T/side/* $O/side/
for w in uchigatana monohoshizao rapier qinggang; do cp $T/half/ma_$w.txt $O/base/pr/circle_$w.txt; done
mkdir -p $O/side/{hon,sp,stp}; for f in $T/s1/hon/s1_*; do b=$(basename $f); cp $f $O/side/hon/${b#s1_}; done; for f in $T/s1/hon/f16_s1_*; do b=$(basename $f); cp $f $O/side/hon/${b/_s1/}; done
for d in sp stp; do for f in $T/s1/$d/*; do b=$(basename $f); cp $f $O/side/$d/${b#s1_}; done; done
cp -r $T/base/hon $T/base/sp $T/base/stp $O/base/ 2>/dev/null || true
J=$(node -e "import('./tools/scorecard/card.mjs').then(m=>console.log(m.layerPrint('full')))")
m() { echo "{\"layer\":\"full\",\"commit\":\"$2\",\"src\":\"$3\",\"cfg\":\"$4\",\"jobs\":\"$J\",\"note\":\"$5\"}" > $O/$1/meta.json; }
m base e68509ea 4ea616543614 "" "덩이 6 의 원본"; m side 3bdfa314 07a0267a7b25 "" "덩이 6 의 원본(옆걸음 고침 = 지금 본판)"
m go 3bdfa314 07a0267a7b25 "GAIT.goAccel=2" "덩이 6 의 원본(문이 안 선 뒤 끊음)"; m go2 3bdfa314 07a0267a7b25 "GAIT.goAccel=2,GAIT.stopDecel=2.67" "덩이 6 의 원본(문이 안 선 뒤 끊음)"
for n in base side go go2; do echo "$n $(find $O/$n -type f | wc -l)"; done
