// point_fight.mjs — AI 끼리 실제 싸움에서 '상대 칼에 몸이 걸려 선 시간'을 잰다 (재기만): node point_fight.mjs <뿌리> <무기> <상대 무기> <씨앗 처음> <씨앗 끝> [초=40]
//  환경 변수 P5=1 이면 두 AI 를 독일 숙련 5 로. 몸마다 스텝마다: 앞으로 가려 함(스틱 앞 몫 > 0.3) · 상대 칼이 내 몸통(가슴 · 골반 · 머리)에 닿아 있음 · 상대가 휘두르는 중이 아님 ·
//  상대 쪽으로 좁히는 빠르기 < 0.2 m/s → '걸려 선 시간'. 아울러 앞으로 가려 한 시간 · 그 가운데 가슴 사이 1.5 ~ 2.4 m 에서의 좁히는 빠르기 · 1.5 m 안으로 든 수
const [root, w1, w2, s0, s1, secs = '40'] = process.argv.slice(2);
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const P5 = process.env.P5 ? { proficiency: { german: 5 } } : null;
const T = { fights: 0, time: 0, fwdT: 0, heldT: 0, touchFwdT: 0, bandFwdT: 0, bandClose: 0, in15: 0, heldEps: 0, heldLong: 0, falls: 0 };
for (let seed = +s0; seed <= +s1; seed++) {
  const g = newRound({ weapon: w1, weapon2: w2, seed, walls: true, AIClass: AI, AI2Class: AI, ...(P5 ? { persona: P5, persona2: P5 } : {}) });
  const F = [g.player, g.enemy];
  const trunk = F.map((f) => new Set(['chest', 'pelvis', 'head', 'belly', 'abdomen', 'neck'].flatMap((k) => { const b = f.bodies[k]; if (!b) return []; const o = []; for (let i = 0; i < b.numColliders(); i++) o.push(b.collider(i).handle); return o; })));
  const chest = (f) => f.bodies.chest.translation();
  let prevD = null, run = [0, 0]; const prevState = ['stand', 'stand'];
  const n = Math.round(+secs / DT); let i = 0;
  for (; i < n && F[0].alive && F[1].alive; i++) {
    g.step();
    const a = chest(F[0]), b = chest(F[1]); const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (prevD != null && prevD >= 1.5 && d < 1.5) T.in15++;
    F.forEach((f, k) => {
      const o = F[1 - k];
      if (f.state !== 'stand' && prevState[k] === 'stand') T.falls++; prevState[k] = f.state;
      const fwd = f.state === 'stand' && (f.move?.y ?? 0) > 0.3;
      if (!fwd) { if (run[k] > 0) { T.heldEps++; if (run[k] >= 1) T.heldLong++; } run[k] = 0; return; }
      T.fwdT += DT;
      const ux = (chest(o).x - chest(f).x) / d, uz = (chest(o).z - chest(f).z) / d; const v = f.bodies.pelvis.linvel(); const close = v.x * ux + v.z * uz;
      if (d >= 1.5 && d <= 2.4) { T.bandFwdT += DT; T.bandClose += close * DT; }
      let touch = false;
      if (o.sword && o.armed) for (let j = 0; j < o.sword.numColliders() && !touch; j++) { const c = o.sword.collider(j); g.world.contactPairsWith(c, (x) => { if (touch || !trunk[k].has(x.handle)) return; g.world.contactPair(c, x, (m) => { if (m.numContacts() > 0) touch = true; }); }); }
      if (touch) T.touchFwdT += DT;
      const still = !(o.skill?.swinging) && !(o.skill?.tap);
      if (touch && still && close < 0.2) { T.heldT += DT; run[k] += DT; } else { if (run[k] > 0) { T.heldEps++; if (run[k] >= 1) T.heldLong++; } run[k] = 0; }
    });
    prevD = d;
  }
  T.fights++; T.time += i * DT; g.world.free();
}
const r2 = (x) => +x.toFixed(2);
console.log(JSON.stringify({ root: root.split('/').pop(), w1, w2, seeds: `${s0}-${s1}`, p5: !!P5, fights: T.fights, simS: r2(T.time), fwdS: r2(T.fwdT), touchFwdS: r2(T.touchFwdT), heldS: r2(T.heldT), heldShareOfFwd: r2(T.heldT / (T.fwdT || 1)), heldEps: T.heldEps, heldLong: T.heldLong, bandFwdS: r2(T.bandFwdT), bandCloseMps: r2(T.bandClose / (T.bandFwdT || 1)), in15: T.in15, falls: T.falls }));
