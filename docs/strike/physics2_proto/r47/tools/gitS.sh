#!/bin/bash
# 문자열마다 그 문자열이 처음 들어온 커밋 (읽기만)
cd /home/user/halfsword
while IFS='|' read -r name pat path; do
  [ -z "$name" ] && continue
  l=$(git log -S"$pat" --reverse --format='%h %ad %s' --date=short -- $path | head -1 | cut -c1-150)
  echo "$name | $l"
done
