// kick_why.mjs — (재기만 · 12/16) AI 끼리 싸움에서 박찬 걸음 스텝(gait.fastK > 1 && (kickStep || fastSide))마다 박찬 걸음 밀기가 걸렸는지 · 안 걸렸으면 어느 줄이 막았는지를 셈.
//  쓰기: [P5=1] node kick_why.mjs <칸 뿌리> <무기> <상대 무기> <씨앗 처음> <씨앗 끝> [초=40]   (막은 줄은 driveAid ⓓ 의 차례대로 첫 번째 것)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const [root, w1, w2, s0, s1, secs = '40'] = process.argv.slice(2);
const R = resolve(root), imp = (p) => import(pathToFileURL(join(R, p)).href);
const { newRound, DT, AI, CONFIG } = await imp('tools/sim/harness_m.mjs');
const { closeStartD } = await imp('src/close_hold.js');
const P5 = process.env.P5 ? { proficiency: { german: 5 } } : null;
const T = { fights: 0, kickTicks: 0, pushed: 0, why: {}, kinds: {} }, bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
for (let seed = +s0; seed <= +s1; seed++) {
  const g = newRound({ weapon: w1, weapon2: w2, seed, walls: true, AIClass: AI, AI2Class: AI, ...(P5 ? { persona: P5, persona2: P5 } : {}) });
  const F = [g.player, g.enemy];
  for (let i = 0; i < Math.round(+secs / DT) && F[0].alive && F[1].alive; i++) {
    g.step();
    for (const f of F) {
      const G = f.gait; if (!G || !(G.fastK > 1) || !(G.kickStep || G.fastSide)) continue;
      T.kickTicks++; bump(T.kinds, G.fastSide ? (G.fastDash ? '옆(움직이는 몸)' : '옆(선 채)') : G.digStep ? '파고들기' : '뒤');
      if (f.aidRec?.kickPush && (f.aidRec.kickPush.fx || f.aidRec.kickPush.fz)) { T.pushed++; continue; }
      const sk = f.skill, L = G.legs, o = f.foe;
      const why = f.state !== 'stand' ? '서 있지 않음' : G.fastDash ? '움직이는 몸의 옆 박차기' : !G.burstLeg ? '박찬 발이 디딘 뒤' : f.aidAfter ? '일어선 직후' : f.run?.on ? '뛰기' : f.barge ? '내 밀치기' : o?.barge ? '상대의 밀치기'
        : G.req || (L && ((!L.F.stance && L.F.kind === 'req') || (!L.B.stance && L.B.kind === 'req'))) ? '기술 걸음' : sk && (sk.swinging || sk.tap || sk.lunge > 0 || sk.thrustPush || sk.pom || sk.sec || sk.cutPending) ? '공격' : G.parrying() ? '막기' : f.secretReaching() ? '비기 뻗음'
        : !(L.F.stance || L.B.stance) ? '딛은 발 없음' : (o && o.alive && f.foeDistance() <= closeStartD(f, CONFIG.CLOSE.reach(f.armed ? f.weapon : null))) ? '붙은 거리 안(상대 쪽이면)' : '모자란 몫 없음(이미 과녁)';
      bump(T.why, why);
    }
  }
  T.fights++; g.world.free();
}
console.log(JSON.stringify({ root: root.split('/').pop(), w1, w2, seeds: `${s0}-${s1}`, p5: !!P5, ...T }));
