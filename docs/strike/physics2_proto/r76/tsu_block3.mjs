// tsu_block3.mjs — 제비 베기 견줌 판: 내 다리 · 발 콜라이더에 닿는 것 모두 + 상대 칼과의 가장 가까운 거리(촘촘히) (재기만): node tsu_block3.mjs <뿌리> [부터] [끝]
const root = process.argv[2], from = +(process.argv[3] ?? 9.3), dur = +(process.argv[4] ?? 12.5);
const M = await import(`${root}/tools/sim/schielhau_strike.mjs`);
const { THREE } = await import(`${root}/tools/sim/harness_m.mjs`);
const segNear = (a, b, p) => { const ab = b.clone().sub(a); const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return a.clone().addScaledVector(ab, t).distanceTo(p); };
let names = null, n = 0, last = ''; const tally = new Map();
M.tsubameRun(1, { immortal: true, dur, ghostDown: true, onStep: (G) => {
  const P = G.player, D = G.enemy;
  if (!names) {
    names = new Map();
    for (const [who, F] of [['내', P], ['상대', D]]) { for (const [k, b] of Object.entries(F.bodies)) for (let i = 0; i < b.numColliders(); i++) names.set(b.collider(i).handle, `${who} ${k}`); for (let i = 0; i < (F.sword?.numColliders?.() ?? 0); i++) names.set(F.sword.collider(i).handle, `${who} 칼`); }
    console.log(`상대 칼 콜라이더 수 ${D.sword?.numColliders?.()} · 내 칼 ${P.sword?.numColliders?.()} · 이름 붙인 콜라이더 ${names.size}`);
  }
  if (G.t < from) return;
  const hit = new Set();
  for (const k of ['footF', 'footB', 'shinF', 'shinB', 'thighF', 'thighB', 'pelvis', 'chest']) { const b = P.bodies[k]; if (!b) continue; for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); G.world.contactPairsWith(c, (o) => { let has = false; G.world.contactPair(c, o, (m) => { if (m.numContacts() > 0) has = true; }); const nm = names.get(o.handle) ?? '바닥/벽'; if (has && !nm.startsWith('내 ') && nm !== '바닥/벽') hit.add(`${k}↔${nm}`); }); } }
  for (const h of hit) tally.set(h, (tally.get(h) ?? 0) + 1);
  const d0 = D.bladePoint(0).clone(), d1 = D.bladePoint(1).clone();
  const dd = ['footF', 'footB', 'shinF', 'shinB'].map((k) => { const t = P.bodies[k].translation(); return `${k} ${segNear(d0, d1, new THREE.Vector3(t.x, t.y, t.z)).toFixed(2)}`; }).join(' ');
  const s = [...hit].sort().join(',') || '-';
  const f = P.forward(), v = P.bodies.pelvis.linvel();
  if (s !== last || n % 24 === 0) console.log(`${G.t.toFixed(2)} s: 거리 ${P.foeDistance().toFixed(2)} · 골반 앞 빠르기 ${(v.x * f.x + v.z * f.z).toFixed(2)} · 닿음 [${s}] · 상대 칼까지 ${dd} · 상대 칼끝 높이 ${d1.y.toFixed(2)}`);
  last = s; n++;
} });
console.log('닿은 스텝 수:', JSON.stringify([...tally]));
