// walk_touch.mjs — 가만히 선 상대의 기본 겨눔으로 걸어 들어갈 때 무엇이 무엇에 닿아 서나 (재기만): node walk_touch.mjs <뿌리> <무기> <스틱> <세운 거리> [상대 칼 free|hold] [끝 s]
const root = process.argv[2], w = process.argv[3] ?? 'longsword', stick = +(process.argv[4] ?? 1), gap = +(process.argv[5] ?? 5.0), mode = process.argv[6] ?? 'free', dur = +(process.argv[7] ?? 12);
const { newRound, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const G = newRound({ walls: true, seed: 1, weapon: w, weapon2: 'longsword', gap, AIClass: AI, persona: { proficiency: 4 } });
const P = G.player, D = G.enemy; G.ai.update = () => {}; D.applyWound = () => {};
const names = new Map();
for (const [who, F] of [['내', P], ['상대', D]]) { for (const [k, b] of Object.entries(F.bodies)) for (let i = 0; i < b.numColliders(); i++) names.set(b.collider(i).handle, `${who} ${k}`); for (let i = 0; i < (F.sword?.numColliders?.() ?? 0); i++) names.set(F.sword.collider(i).handle, `${who} 칼`); }
G.before = () => { if (mode === 'hold') { D.handOffset.set(0, -0.5); const sk = D.skill; for (const k of ['prev', 'aim', 'aimRaw', 'anchor']) sk[k]?.set(0, -0.5); for (const k of ['aimVel', 'vel', 'follow']) sk[k]?.set(0, 0); } const y = G.t > 1.5 ? stick : 0; P.move.set(0, y); P.stickX = 0; P.stickY = y; };
const tally = new Map(); let n = 0, last = '';
const mine = [...Object.values(P.bodies), P.sword].filter(Boolean);
const ow = G.combat.hooks.onWound; G.combat.hooks.onWound = (att, vic, r, ...rest) => { ow?.(att, vic, r, ...rest); console.log(`  ${G.t.toFixed(2)} s 상처: ${att === P ? '내가' : '상대가'} → ${vic === P ? '나' : '상대'} ${r.type} ${r.energy?.toFixed(1)} J`); };
const oc = G.combat.hooks.onClash; let clash = 0; G.combat.hooks.onClash = (...a) => { oc?.(...a); clash++; };
while (G.t < dur) {
  G.step();
  const hit = new Set();
  for (const b of mine) for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); G.world.contactPairsWith(c, (o) => { const nm = names.get(o.handle); if (!nm || !nm.startsWith('상대')) return; let has = false; G.world.contactPair(c, o, (m) => { if (m.numContacts() > 0) has = true; }); if (has) hit.add(`${names.get(c.handle)}↔${nm}`); }); }
  for (const h of hit) tally.set(h, (tally.get(h) ?? 0) + 1);
  const s = [...hit].sort().join(' , ') || '-';
  if (G.t > 3 && (n % 120 === 0)) { const f = P.forward(), v = P.bodies.pelvis.linvel(); const c = P.bodies.chest.translation(), b = D.bladePoint(1), a = D.bladePoint(0); const rel = (p) => `${((p.x - c.x) * f.x + (p.z - c.z) * f.z).toFixed(2)}/${p.y.toFixed(2)}`; console.log(`${G.t.toFixed(1)} s: 거리 ${P.foeDistance().toFixed(2)} · 꼴 ${P.state} · 골반 앞 빠르기 ${(v.x * f.x + v.z * f.z).toFixed(2)} · 상대 칼(내 가슴에서 앞/높이) 뿌리 ${rel(a)} 끝 ${rel(b)} · 내 가슴 높이 ${c.y.toFixed(2)} · 닿음 [${s}]`); }
  n++;
}
console.log(`닿은 스텝 수(120 스텝 = 1 s): ${JSON.stringify([...tally].sort((a, b) => b[1] - a[1]))} · 칼 부딪힘 알림 ${clash}`);
G.world.free();
