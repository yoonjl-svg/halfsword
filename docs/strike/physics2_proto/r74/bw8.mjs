// 서 있던 독일 사람 몸이 스틱을 곧장 뒤로 밀 때: 박찬 걸음이 언제 뜨고 표시가 언제 남는지 — node bw8.mjs <뿌리>
const root = process.argv[2];
const { newRound, CONFIG, DT } = await import(`${root}/tools/sim/harness_m.mjs`);
const bw = await import(`${root}/src/burst_whiff.js`);
const { ARENA } = CONFIG;
for (const gap of [1.3, 1.6]) {
  const G = newRound({ seed: 2, walls: true, weapon: 'longsword', weapon2: 'longsword', gap });
  G.ai.update = () => {}; G.enemy.strength = 0.7;
  while (G.t < ARENA.startHold + 0.1) G.step();
  const X = G.player, Y = G.enemy, g = X.gait;
  X.move.set(0, 0);
  let k = 0; for (; k < 900 && (g.walking || !g.legs.F.stance || !g.legs.B.stance || g.burstBrake); k++) G.step();
  const stood = !g.walking && g.legs.F.stance && g.legs.B.stance && !g.burstBrake;
  G.ai.mode = 'attack'; G.ai.phase = 'strike'; bw.bwAtkStart(Y);
  X.move.set(0, -1);
  let tFast = null, tMark = null, tLift = null, tWalk = null; const z0 = X.bodies.pelvis.translation();
  for (let i = 1; i <= 240; i++) { G.step(); if (tFast == null && g.fastK > 1) tFast = i; if (tMark == null && Y.bwAtk?.burst) tMark = i; if (tLift == null && (!g.legs.F.stance || !g.legs.B.stance)) tLift = i; if (tWalk == null && g.walking) tWalk = i; }
  const z1 = X.bodies.pelvis.translation();
  console.log(`가슴 사이 ${gap}: 서 있음 ${stood}(${k} 스텝) · 걷기 시작 ${tWalk} · 발 뗌 ${tLift} · 박찬 걸음(fastK > 1) ${tFast} · 표시 ${tMark} 스텝 (1 스텝 = ${DT.toFixed(4)} s) · 2 s 동안 골반 옮김 ${Math.hypot(z1.x - z0.x, z1.z - z0.z).toFixed(2)} m · 상태 ${X.state} · bwAtk ${JSON.stringify(Y.bwAtk ? { burst: Y.bwAtk.burst, inReach: Y.bwAtk.inReach } : null)} · burst ${JSON.stringify(g.burst ?? null)} · fastK ${g.fastK}`);
  G.world.free();
}
