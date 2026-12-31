// cause_split.mjs — 걸음 1-1 의 원본을 값을 본 뒤에 더 갈라 본 것(문 아님). node cause_split.mjs <원본 폴더>
import {readFileSync as r,readdirSync as d} from 'fs';
const O=process.argv[2];const J=k=>d(O).filter(f=>f.startsWith(k)&&f.endsWith('.json')).map(f=>JSON.parse(r(O+'/'+f)));
const isB=x=>x.vfOn<-0.3&&-x.vfOn>=Math.abs(x.vrOn);
for(const k of ['std_none','std_back','std_clash','std_arm']){const j=J(k),F=j.flatMap(x=>x.falls).filter(x=>x.self),E={};for(const x of j)for(const[a,b]of Object.entries(x.expo))E[a]=(E[a]??0)+b;
 for(const w of ['longsword','rapier','zweihander'])for(const b of [1,0]){const m=Object.entries(E).filter(([q])=>{const v=q.split('|');return v[0]===w&&+v[1]===b}).reduce((s,x)=>s+x[1],0),n=F.filter(x=>x.weapon===w&&isB(x)===!!b).length;console.log(k,w,b?'뒤':'안뒤',n,m.toFixed(0)+'분',(n/m).toFixed(3))}}
for(const k of ['uch_none','ls_gjp','uch_gde','ls_none']){const F=J(k).flatMap(x=>x.falls).filter(x=>x.self);const c=f=>F.filter(f).length;console.log(k,F.length,'draw 든',c(x=>x.kinds?.includes('draw')),'req 든',c(x=>x.kinds?.includes('req')),'gather 든',c(x=>x.kinds?.includes('gather')),'req·draw·gather 뿌리',c(x=>['req','draw','gather'].includes(x.root?.kind)),'셋 중 하나',c(x=>x.kinds?.some(q=>['req','draw','gather'].includes(q))))}
