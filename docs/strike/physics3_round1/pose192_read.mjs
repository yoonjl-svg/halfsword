// 레이피어 꼴들의 자세를 같은 앞 192 판끼리 견줌: node pose192_read.mjs <when 폴더> <1-1 cause 폴더>
import {readFileSync as r,existsSync} from 'node:fs';const O=process.argv[2],C=process.argv[3];
const J=(d,k,n)=>[...Array(n).keys()].map(i=>`${d}/${k}_${i}.json`).filter(existsSync).map(f=>JSON.parse(r(f)));
for(const k of ['none','len','wid','back','stanceh','stance']){const p={};for(let i=0;i<4;i++){const m=r(`${O}/std_${k}_${i}.txt`,'utf8').match(/^pose: (.*)$/m);for(const[w,t]of Object.entries(JSON.parse(m[1])))if(w.includes('rapier')||Object.keys(JSON.parse(m[1])).length==1)for(const[d,q]of Object.entries(t)){const x=p[d]??={};for(const[a,b]of Object.entries(q))x[a]=(x[a]??0)+b}}
const f=(a,s)=>['섬','앞으로','뒤로'].map(d=>(p[d][a]/p[d][s]*100).toFixed(1)).join(' · ');
const F=J(O,`std_${k}`,4).flatMap(j=>j.falls).filter(x=>x.self&&x.weapon==='rapier').length;
console.log(k,'골반',f('y','s'),'| 앞뒤',f('len','s2'),'| 좌우',f('wid','s2'),'| 제풀(192)',F)}
for(const[d,k]of[[C,'std_none'],[C,'std_stance'],[O,'std_stanceh']]){const j=J(d,k,24);const a=j.flatMap(j=>j.falls);const o={};for(const x of a)if(x.self)o[x.weapon]=(o[x.weapon]??0)+1;console.log(k,j.length,a.length,o)}
