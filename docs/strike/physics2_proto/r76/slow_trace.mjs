// slow_trace.mjs — 천천히 걸어 들어가는 몸의 걸음 상태 자취 (재기만): node slow_trace.mjs <뿌리> <무기> <스틱> <세운 거리> [끝 s]
const root = process.argv[2], w = process.argv[3] ?? 'uchigatana', stick = +(process.argv[4] ?? 0.3), gap = +(process.argv[5] ?? 5.0), dur = +(process.argv[6] ?? 22);
const { newRound, AI, CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
const P = G.player, D = G.enemy; G.ai.update = () => {}; D.applyWound = () => {};
G.before = () => { D.handOffset.set(0, -0.5); const sk = D.skill; for (const k of ['prev', 'aim', 'aimRaw', 'anchor']) sk[k]?.set(0, -0.5); for (const k of ['aimVel', 'vel', 'follow']) sk[k]?.set(0, 0); const y = G.t > 1.5 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
const g = P.gait; let n = 0, flips = 0, lastW = null, walkT = 0, idleT = 0, kinds = {}, lastKind = null, fell = null; const rows = [];
while (G.t < dur && fell == null && P.foeDistance() > 1.6) {
  G.step();
  if (G.t < 2) continue;
  if (lastW != null && g.walking !== lastW) flips++; lastW = g.walking;
  if (g.walking) walkT += 1 / 120; else idleT += 1 / 120;
  const k = g.lastTDKind ?? '-'; if (k !== lastKind) { kinds[k] = (kinds[k] ?? 0) + 1; lastKind = k; }
  if (P.state !== 'stand') fell = G.t;
  if (n++ % (+process.env.EVERY || 60) === 0 && G.t >= (+process.env.FROM || 0)) { const f = P.forward(), v = P.bodies.pelvis.linvel(); rows.push(`${G.t.toFixed(1)}:d${P.foeDistance().toFixed(2)}:v${(v.x * f.x + v.z * f.z).toFixed(2)}:sF${(g.speedF ?? 0).toFixed(2)}:${g.walking ? 'W' : 'i'}${g.follow ? 'f' : ''}:h${P.bodies.pelvis.translation().y.toFixed(2)}:sw${g.swing ?? g.swingLeg ?? "?"}:st${(g.stumble ?? g.stumbleN ?? 0)}:sl${(g.slow ?? 0).toFixed(1)}:ft${["footF","footB"].map((k) => { const t = P.bodies[k].translation(), c = P.bodies.pelvis.translation(); return (((t.x - c.x) * f.x + (t.z - c.z) * f.z)).toFixed(2) + "/" + t.y.toFixed(2); }).join(",")}:pit${(() => { const r = P.bodies.chest.rotation(); const up = { x: 2 * (r.x * r.y - r.w * r.z), y: 1 - 2 * (r.x * r.x + r.z * r.z), z: 2 * (r.y * r.z + r.w * r.x) }; return (Math.asin(Math.max(-1, Math.min(1, up.x * f.x + up.z * f.z))) * 57.3).toFixed(0); })()}`); }
}
console.log(`${w} · 스틱 ${stick} · 세운 ${gap} m — 걷기 문턱 walkMin ${CONFIG.GAIT.walkMin} · 걷는 한도 legVmax ${CONFIG.GAIT.legVmax} · 유파 빠르기 배율 ${g.P?.speedMul ?? 1}`);
console.log(`걷기 ↔ 제자리 바뀜 ${flips} 번 · 걷는 시간 ${walkT.toFixed(1)} s · 제자리 ${idleT.toFixed(1)} s · 디딤 꼴 바뀜 ${JSON.stringify(kinds)} · 넘어진 때 ${fell?.toFixed(1) ?? '없음'} · 끝 거리 ${P.foeDistance().toFixed(2)}`);
console.log(rows.join(' '));
