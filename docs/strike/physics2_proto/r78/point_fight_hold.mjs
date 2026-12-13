// point_fight2.mjs — AI 끼리 실제 싸움: 가슴 사이 1.5 ~ 2.4 m 에서 앞으로 가려 하는 동안 '내 앞걸음 · 상대의 뒷걸음 · 사이가 좁혀지는 빠르기'를 가름 (재기만 · 감사 12/13)  — 환경 변수 HOLD=<초> 이면 AI 의 앞으로 밀기를 적어도 그만큼 이어 가게 함(r78/hold_ai.mjs · 임시)
import { holdForward } from './hold_ai.mjs';
//  환경 변수 GAITOV=이름=값,이름=값 이면 GAIT 값을 이 판에서만 바꿈(임시 · 몸 · 조종 쪽 후보를 같은 잣대로 재려는 것)
//  node point_fight2.mjs <뿌리> <무기> <상대 무기> <씨앗 처음> <씨앗 끝> [초=40]   (P5=1 이면 두 AI 독일 숙련 5)
//  칸: all = 앞으로 가려 한 모든 스텝 · swing = 내가 휘두르는 · 찌르는 · 비기 중 · touch = 상대 칼이 내 몸통에 닿음 · foeBack = 상대가 뒤로 가려 함(스틱 뒤 몫 < −0.3) · foeFwd = 상대도 앞으로 가려 함 ·
//      clean = 내가 안 휘두르고 칼도 안 닿음. 칸마다 시간 · 내 앞걸음(상대 쪽 골반 빠르기) · 상대의 물러남(같은 쪽 골반 빠르기) · 좁혀짐(둘의 차).
const [root, w1, w2, s0, s1, secs = '40'] = process.argv.slice(2);
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const gaitOv = {}; if (process.env.GAITOV) { const { GAIT } = await import(`${root}/src/config.js`); for (const kv of process.env.GAITOV.split(',')) { const [k, v] = kv.split('='); if (!(k in GAIT)) throw new Error(`GAIT.${k} 없음`); GAIT[k] = +v; gaitOv[k] = +v; } }
const P5 = process.env.P5 ? { proficiency: { german: 5 } } : null;
const K = ['all', 'swing', 'touch', 'foeBack', 'foeFwd', 'foeStill', 'clean', 'cleanFoeStill'];
const T = Object.fromEntries(K.map((k) => [k, { t: 0, me: 0, foe: 0 }]));
const X = { fights: 0, time: 0, farT: 0, farMe: 0, farStick: 0, bandStick: 0, backT: 0, backV: 0, eps: [], epGain: [] };
for (let seed = +s0; seed <= +s1; seed++) {
  const g = newRound({ weapon: w1, weapon2: w2, seed, walls: true, AIClass: AI, AI2Class: AI, ...(P5 ? { persona: P5, persona2: P5 } : {}) });
  holdForward(g, +(process.env.HOLD ?? 0));
  const F = [g.player, g.enemy];
  const trunk = F.map((f) => new Set(['chest', 'pelvis', 'head', 'belly', 'abdomen', 'neck'].flatMap((k) => { const b = f.bodies[k]; if (!b) return []; const o = []; for (let i = 0; i < b.numColliders(); i++) o.push(b.collider(i).handle); return o; })));
  const chest = (f) => f.bodies.chest.translation();
  const ep = [null, null];
  const n = Math.round(+secs / DT); let i = 0;
  for (; i < n && F[0].alive && F[1].alive; i++) {
    g.step();
    const a = chest(F[0]), b = chest(F[1]); const d = Math.hypot(a.x - b.x, a.z - b.z);
    F.forEach((f, k) => {
      const o = F[1 - k];
      const ux = (chest(o).x - chest(f).x) / d, uz = (chest(o).z - chest(f).z) / d;
      const vf = f.bodies.pelvis.linvel(), vo = o.bodies.pelvis.linvel();
      const me = vf.x * ux + vf.z * uz, foe = vo.x * ux + vo.z * uz;
      const my = f.move?.y ?? 0, oy = o.move?.y ?? 0;
      if (o.state === 'stand' && oy < -0.3) { X.backT += DT; X.backV += (-(vo.x * -ux + vo.z * -uz)) * DT; } // 상대가 뒤로 가려 할 때 나에게서 멀어지는 빠르기
      const fwd = f.state === 'stand' && my > 0.3;
      if (!fwd) { if (ep[k]) { X.eps.push(ep[k].t); X.epGain.push(ep[k].d0 - d); ep[k] = null; } return; }
      if (!ep[k]) ep[k] = { t: 0, d0: d }; ep[k].t += DT;
      if (d > 2.4 && d < 4.5) { X.farT += DT; X.farMe += me * DT; X.farStick += my * DT; }
      if (d < 1.5 || d > 2.4) return;
      X.bandStick += my * DT;
      let touch = false;
      if (o.sword && o.armed) for (let j = 0; j < o.sword.numColliders() && !touch; j++) { const c = o.sword.collider(j); g.world.contactPairsWith(c, (x) => { if (touch || !trunk[k].has(x.handle)) return; g.world.contactPair(c, x, (m) => { if (m.numContacts() > 0) touch = true; }); }); }
      const swing = !!(f.skill?.swinging || f.skill?.tap || f.skill?.sec);
      const add = (key) => { T[key].t += DT; T[key].me += me * DT; T[key].foe += foe * DT; };
      add('all'); if (swing) add('swing'); if (touch) add('touch');
      if (oy < -0.3) add('foeBack'); else if (oy > 0.3) add('foeFwd'); else add('foeStill');
      if (!swing && !touch) { add('clean'); if (Math.abs(oy) <= 0.3) add('cleanFoeStill'); }
    });
  }
  X.fights++; X.time += i * DT; g.world.free();
}
const r2 = (x) => +x.toFixed(2);
const out = { root: root.split('/').pop(), hold: +(process.env.HOLD ?? 0), gaitOv, p5: !!process.env.P5, w1, w2, seeds: `${s0}-${s1}`, fights: X.fights, simS: r2(X.time) };
for (const k of K) out[k] = { s: r2(T[k].t), meSum: r2(T[k].me), foeSum: r2(T[k].foe) };
Object.assign(out, { bandStickSum: r2(X.bandStick), farS: r2(X.farT), farMeSum: r2(X.farMe), farStickSum: r2(X.farStick), foeBackS: r2(X.backT), foeBackVSum: r2(X.backV), eps: X.eps.length, epSumS: r2(X.eps.reduce((a, x) => a + x, 0)), epShort: X.eps.filter((x) => x < 0.4).length, epGainSum: r2(X.epGain.reduce((a, x) => a + x, 0)) });
console.log(JSON.stringify(out));
