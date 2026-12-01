#!/bin/bash
# 한 줄 = "<칸경로> <장면> <씨앗> <무기> [--hon]" → o/<칸>_<장면>_<씨앗>_<무기>.json
S=$S
read -r c sc sd w h <<< "$1"; n=$(basename $c)
nice -n 10 node $S/r64/chk/p1.mjs $c $sc $sd $w $h 2>/dev/null | tail -1 > $S/r64/chk/o/${n}_${sc}_${sd}_${w}.json
