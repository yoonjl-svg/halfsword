// 차례 P → E → P (한 몸이 한 틱에 두 번 — 사이에 상대가 밟음): world.step 바로 앞 두 가슴의 밖 힘(P → E 줄에 비춤)
const [root] = process.argv.slice(2);
const { newRound, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const g = newRound({ weapon: 'longsword', weapon2: 'longsword', seed: 1, walls: true, gap: 0.66 });
const { player: P, enemy: E } = g;
P.foe = E; E.foe = P;
P.faceTarget = E.bodies.pelvis.translation(); E.faceTarget = P.bodies.pelvis.translation();
g.ai.update(DT);
P.move.set(0, -1); E.move.set(0, 0);
P.step(DT); E.step(DT); P.step(DT);
const a = P.bodies.chest.translation(), b = E.bodies.chest.translation();
const n = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / n, uz = (b.z - a.z) / n;
const fp = P.bodies.chest.userForce(), fe = E.bodies.chest.userForce();
console.log(`PEP: P가슴 ${(fp.x * ux + fp.z * uz).toFixed(0)} N · E가슴 ${(fe.x * ux + fe.z * uz).toFixed(0)} N`);
