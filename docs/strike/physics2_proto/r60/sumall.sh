#!/bin/bash
# node sum3 를 네 칸에 · TAG = 실험 칸 이름 꼬리
cd "$(dirname "$0")"; for w in rapier longsword; do for m in s w; do node sum3.mjs out/base_${w}_$m.json out/try${TAG}_${w}_$m.json; done; done > out/sum${TAG}.jsonl
node -e "
const L=require('fs').readFileSync('out/sum${TAG}.jsonl','utf8').trim().split('\n').map(JSON.parse);
const K=['W1','noStop','tOut','Lm','pushed','exMed','exMax','mvEndMed','mvEndMax','dhTmax','ovSh','ovEl','ovWr','ovAmS','ovAmE','shF3max','amSF3max','re02','reBump','ghost','fellP','fellE'];
for(const j of L){console.log(j.file);for(const c of ['base','try'])console.log(' ',c,K.map(k=>k+'='+j[c][k]).join(' '));}"
