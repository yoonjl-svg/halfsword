// 한 틱의 할당량 어림: 붙어 누르는 판(둘 다 앞으로 밂 — 몸통이 닿아 shove 의 닿음 몫이 틱마다 걸림) N 틱 · node --trace-gc 로 돌려 Scavenge 줄의 줄어든 MB 를 더함
const [root, nStr = '2400'] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
class Idle { constructor() {} update() {} }
const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66, AIClass: Idle });
const { player: P, enemy: E } = g;
let sh = 0, owed = 0;
const s0 = P.shove.bind(P);
for (let i = 0; i < +nStr; i++) {
  g.before = () => { P.move.set(0, 1); E.move.set(0, 1); };
  P.move.set(0, 1); E.move.set(0, 1);
  const before = P.bodies.chest.userForce();
  g.step();
  if (P.foeDistance() < 0.75) sh++;
}
console.log(`ALLOC_PROBE ticks ${nStr} · 가슴 사이 0.75 m 안인 틱 ${sh} · 끝의 가슴 사이 ${P.foeDistance().toFixed(2)} m · 상태 ${P.state}/${E.state}`);
