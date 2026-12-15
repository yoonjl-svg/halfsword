// shove_feel.mjs — 밀쳐내기 한 번의 '손맛' 값: 가슴 사이 0.66 m 에 마주 세우고 한쪽만 1.0 s 동안 뒤로 당김(상대는 조종 없음 — 가만히 섬). 스텝 차례는 게임 그대로(P → E).
//  쓰기: node shove_feel.mjs <칸 뿌리>   (재기만 · r84 shove 줄)
//  읽는 값: 가슴 사이(m) 0 · 0.25 · 0.5 · 1.0 · 1.5 s / 0.25 s 때 두 가슴의 P → E 줄 빠르기(m/s · P − = 물러남 · E + = 밀려남) / 1.5 s 때 두 몸 상태
const [root] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
class Idle { constructor() {} update() {} }
for (const who of ['P', 'E']) {
  const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66, AIClass: Idle });
  const { player: P, enemy: E } = g;
  const gap = () => { const a = P.bodies.chest.translation(), b = E.bodies.chest.translation(); return Math.hypot(b.x - a.x, b.z - a.z); };
  const along = (f) => { const a = P.bodies.chest.translation(), b = E.bodies.chest.translation(); const n = Math.hypot(b.x - a.x, b.z - a.z) || 1; const v = f.bodies.chest.linvel(); return (v.x * (b.x - a.x) + v.z * (b.z - a.z)) / n; };
  const row = { back: who, gap: {}, v025: null, state15: null };
  g.before = () => { P.move.set(0, who === 'P' && g.t < 1.0 ? -1 : 0); E.move.set(0, who === 'E' && g.t < 1.0 ? -1 : 0); };
  row.gap['0'] = +gap().toFixed(3);
  for (let i = 1; i <= 180; i++) {
    g.step();
    if (i === 30) row.v025 = { P: +along(P).toFixed(2), E: +along(E).toFixed(2) };
    if (i === 30 || i === 60 || i === 120 || i === 180) row.gap[(i * DT).toFixed(2)] = +gap().toFixed(3);
  }
  row.state15 = [P.state, E.state];
  console.log(JSON.stringify(row));
}
