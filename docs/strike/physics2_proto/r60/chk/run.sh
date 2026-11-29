#!/bin/bash
# 다른 씨앗(7001~7020 · 8001~8020) 네 칸 + 깨뜨리기 판 · base / try
cd "$(dirname "$0")"; mkdir -p out; SD=7001-7020,8001-8020
C="--cfAt=stop --seeds=$SD --post=2.5 --postRun=3.2"
jobs=()
for c in base try; do for w in rapier longsword; do
  jobs+=("node pull4.mjs --root=../$c --w=$w $C --json=out/${c}_${w}_s.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --walk=1 $C --json=out/${c}_${w}_w.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --walk=-1 $C --json=out/${c}_${w}_back.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --ev=fallE $C --json=out/${c}_${w}_fallE.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --ev=fallP $C --json=out/${c}_${w}_fallP.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --gapAdd=-0.15 $C --json=out/${c}_${w}_deep.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --ev=mutual $C --json=out/${c}_${w}_mut.json")
  jobs+=("node pull4.mjs --root=../$c --w=$w --walk=1.6 $C --json=out/${c}_${w}_push.json")
done; done
printf '%s\n' "${jobs[@]}" | xargs -P 3 -I{} bash -c "{} > /dev/null 2>&1"
