import { TRADITIONS } from '../../src/schools.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, DT } from './harness_m.mjs';
import { PlayerParryGuard } from '../../src/parry_button.js';
import { PlayerUniqueAssist } from '../../src/unique_assist.js';
import { requestIai } from '../../src/secret_instant.js';
import { STAMINA, SECRET, realS } from '../../src/config.js'; // realS: 표준 시간(10/25) — 0.6 s 기다림 · 초당 21 · 15 · 탈진 시간은 실제 초
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function game(fn,weapon='longsword',seed=7){const g=newRound({weapon,seed});try{return fn(g);}finally{g.world.free();}}
test('실제 사람/AI는0.6초 뒤 각각21/s·15/s 회복하며100을 넘지 않음',()=>game(g=>{
 g.ai.update=()=>{};for(let i=0;i<240;i++)g.step();
 for(const f of [g.player,g.enemy]){f.stamina.value=20;f.stamina.rest=0;}
 const s=(sec)=>Math.round(realS(sec)/DT); // 실제 초 → 물리 스텝
 for(let i=0;i<s(0.6);i++)g.step();near(g.player.stamina.value,20);near(g.enemy.stamina.value,20);
 const T=(s(0.6)+s(2))*DT-STAMINA.recoverDelay; // 기다림 뒤 게임 초 (실제 약 2 초)
 for(let i=0;i<s(2);i++)g.step();near(g.player.stamina.value,20+STAMINA.playerRecoverPerSecond*T);near(g.enemy.stamina.value,20+STAMINA.recoverPerSecond*T);
 assert.ok(Math.abs(g.player.stamina.value-62)<0.1&&Math.abs(g.enemy.stamina.value-50)<0.1); // 실제 2 초 × 21 · 15
 for(let i=0;i<480;i++)g.step();near(g.player.stamina.value,100);near(g.enemy.stamina.value,100);
}));
test('실제 파손 전 강체 질량을 고정',()=>{for(const id of ['rapier','zweihander'])game(g=>{const p=g.player;const k=p.stamina.weight;p.breakWeapon();assert.ok(p.swordMass<p.stamina.originalMass);p.stamina.attack();near(p.stamina.spent.attack,12*k);},id);});
test('고유 동작 해금0/5에서 같은 입력의 공격 횟수와 비용이 같음',()=>{
 const rows=[];for(const stage of [0,5])game(g=>{g.ai.update=()=>{};const p=g.player;new PlayerUniqueAssist(p,{stage});
 for(let i=0;i<80;i++){p.handOffset.set(.4-i*.01,.1);p.inputActive=true;g.step();}rows.push({n:p.stamina.counts.cut,c:p.stamina.spent.attack});});
 assert.ok(rows[0].c>0);assert.deepEqual(rows[0],rows[1]);
});
test('실제 막기 버튼의 자세 이동은 비용 없음, 유지 중 회복 중단',()=>game(g=>{
 g.ai.update=()=>{};const p=g.player;const guard=new PlayerParryGuard(p,g.enemy);p.stamina.controller=guard;p.stamina.value=50;guard.held=true;
 for(let i=0;i<120;i++){guard.step(DT);g.step();}near(p.stamina.spent.attack,0);near(p.stamina.spent.block,0);near(p.stamina.value,50);
 guard.held=false;for(let i=0;i<120;i++){guard.step(DT);g.step();}assert.ok(p.stamina.value>50);
}));
test('실제 탭 찌르기 한 번은10, 프레임 수와 관계없이 한 번',()=>game(g=>{
 g.ai.update=()=>{};g.step();assert.ok(g.player.skill.thrust());for(let i=0;i<120;i++)g.step();near(g.player.stamina.spent.attack,10);
}));
test('AI 실제 공격은 기술당 한 번, 기력 부족 시 휴식 결심',()=>game(g=>{
 const a=g.ai;const t=a.school.techs?.[0]??a.school.techByName.zornhau;
 assert.ok(t);a.startAttack(t,'test',{noFeint:true});a.startStrike();near(g.enemy.stamina.spent.attack,t.kind==='thrust'?10:12);
 g.enemy.stamina.value=5;a.mode='watch';a.update(DT);assert.ok(a.staminaRest);assert.equal(a.startAttack(t,'test'),false);
}));
test('탈진 중 이동·찌르기·막기·비기 예약 차단, 자연 회복 1.667초 뒤 −35 · 심한 지침으로 복귀',()=>game(g=>{
 g.ai.update=()=>{};const p=g.player;const guard=new PlayerParryGuard(p,g.enemy);p.stamina.controller=guard;guard.held=true;p.stamina.spend('attack',STAMINA.max-STAMINA.floor);
 p.instantReq={};p.iaiReq={};p.move.set(1,1);assert.equal(p.skill.thrust(),false);
 const N=Math.round((STAMINA.severeAt-STAMINA.floor)/STAMINA.playerRecoverPerSecond/DT);assert.equal(N,Math.round(realS(35/21)/DT)); // 실제 1.667 초 (게임 220 스텝)
 for(let i=0;i<N;i++){p.move.set(1,1);guard.step(DT);g.step();if(i<N-1){assert.ok(p.feetHeld);near(p.move.length(),0);assert.equal(guard.active,false);assert.equal(p.skill.swinging,false);}}
 near(p.stamina.value,STAMINA.severeAt);assert.equal(p.stamina.exhausted,false);assert.equal(p.stamina.level,2);assert.equal(p.instantReq,null);assert.equal(p.iaiReq,null);assert.equal(p.state,'stand');
}));
test('AI 탈진은 지형 우회보다 우선하여 자발적 이동을 막음',()=>game(g=>{g.enemy.stamina.spend('attack',STAMINA.max-STAMINA.floor);g.ai.update(DT);near(g.enemy.move.length(),0);assert.equal(g.ai.mode,'watch');}));
test('진행 중 발도는 탈진 때 끝나고 팔·칼의 동적 물리와 양손 잡기를 복구',()=>{
 game(g=>{
  g.ai.update=()=>{};const p=g.player;for(let i=0;i<240;i++)g.step();
  requestIai(p,{player:true});g.step();assert.ok(p.iai);assert.equal(p.sword.isKinematic(),false);
  p.iaiOneHold=true;p.stamina.spend('attack',STAMINA.max-STAMINA.floor);g.step();
  assert.equal(p.iai,null);assert.equal(p.iaiOneHold,false);assert.equal(p.sword.isDynamic(),true);
  for(const part of ['uarmS','farmS'])assert.equal(p.bodies[part].isDynamic(),true);
  for(let i=0;i<60;i++)g.step();assert.ok(Number.isFinite(p.bodies.pelvis.translation().y));
 },'uchigatana');
});
// 한 판에 묶으면 걸음 하나만 달라져도 뒤집힌다 — 씨앗 여럿으로 본다: 씨앗마다 장부 줄은 그대로 · 막기 수는 상대가 낸 공격 수를 못 넘음 · 같은 공격 번호에 두 번 청구 없음 · 막기가 난 씨앗이 절반 이상 · 막기보다 부딪힘이 많은 씨앗이 있음
test('실제 칼 충돌을 상대 공격당 한 번의 막기 비용으로 셈',()=>{
 const seeds=[1,2,3,4,5,6,7,8],rows=[];
 for(const seed of seeds)game(g=>{
  const guard=new PlayerParryGuard(g.player,g.enemy);g.player.stamina.controller=guard;guard.held=true;g.before=()=>guard.step(DT);
  const ids=[];let pb=0; // 막기 비용이 청구될 때마다 그때의 상대 공격 번호 — 같은 번호가 두 번 나오면 한 공격에 두 번 청구한 것
  for(let i=0;i<2400&&g.player.alive;i++){g.step();const c=g.player.stamina.counts.block;for(;pb<c;pb++)ids.push(g.enemy.stamina.attackId);}
  assert.equal(new Set(ids).size,ids.length,`씨앗 ${seed}: 같은 공격에 막기 비용 두 번 (공격 번호 ${ids.join(' ')})`);
  const s=g.player.stamina,foe=g.enemy.stamina.attackId; // foe: 상대가 낸 공격 수 (공격 번호는 하나씩 오른다)
  near(s.spent.block,s.counts.block*3);near(s.spent.attack,0);
  assert.ok(s.counts.block<=foe,`씨앗 ${seed}: 막기 ${s.counts.block} > 상대 공격 ${foe}`);
  rows.push({seed,clashes:g.clashes,block:s.counts.block});
 },'longsword',seed);
 const txt=rows.map(r=>`${r.seed}:${r.clashes}/${r.block}`).join(' '); // 씨앗:부딪힘/막기
 assert.ok(rows.filter(r=>r.block>0).length*2>=seeds.length,`막기가 난 씨앗이 절반이 안 됨 (${txt})`);
 assert.ok(rows.some(r=>r.block>0&&r.clashes>r.block),`막기가 났고 부딪힘 > 막기인 씨앗이 없음 (${txt})`);
});
test('실제 플레이어 비기의 구성 찌르기는35에 포함',()=>game(g=>{
 g.ai.update=()=>{};g.step();const p=g.player;assert.ok(p.skill.secret({S:TRADITIONS.italian.secret}));
 for(let i=0;i<120;i++)g.step();near(p.stamina.spent.secret,35);near(p.stamina.spent.attack,0);near(p.stamina.spent.move,0);
},'rapier'));
