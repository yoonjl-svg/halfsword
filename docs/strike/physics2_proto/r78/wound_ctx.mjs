// wound_ctx.mjs — 무기끼리 싸움(duel_tally 와 같은 판 · 같은 씨앗)에서 상처가 날 때의 자리 · 빠르기를 적음 (재기만 · 12/14)
//  node wound_ctx.mjs <칸> <첫 씨앗> <끝 씨앗> [무기 — 이 무기가 낀 판만]   → 판마다 JSON 한 줄
//  상처(무딘 것 빼고 · 세기 > 0)마다: 때 · 친 몸의 무기 · 자리 · 꼴 · 에너지 · 세기 · 가슴 사이 거리 · 친 몸 골반이 맞은 몸 쪽으로 가던 빠르기 · 맞은 몸이 다가오던 빠르기 · 친 몸의 조종 속도 크기 · 스틱 앞 몫
//  판마다: 두 몸의 평균 가슴 사이 거리 · 2 m 안에 머문 시간 · 걷는 중이던 시간 몫 · 골반 빠르기 평균
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const root = resolve(process.argv[2]); const s0 = +process.argv[3], s1 = +process.argv[4], only = process.argv[5] ?? null;
const H = await import(pathToFileURL(join(root, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, FW = ['longsword', 'rapier', 'zweihander'];
const r3 = (x) => +x.toFixed(3);
for (let seed = s0; seed <= s1; seed++) {
  const wP = FW[(seed - 1) % FW.length], wE = FW[seed % FW.length];
  if (only && wP !== only && wE !== only) continue;
  const G = H.newRound({ walls: true, seed, weapon: wP, weapon2: wE, AI2Class: H.AI });
  const P = G.player, E = G.enemy; const wOf = { P: wP, E: wE };
  const wounds = [];
  const chest = (f) => f.bodies.chest.translation();
  G.onWound = (att, vic, r) => { if (!r || r.type === 'blunt' || !((r.severity || 0) > 0)) return;
    const a = att.bodies.pelvis.translation(), v = vic.bodies.pelvis.translation(); const dx = v.x - a.x, dz = v.z - a.z, d = Math.hypot(dx, dz) || 1;
    const va = att.bodies.pelvis.linvel(), vv = vic.bodies.pelvis.linvel();
    const ca = chest(att), cv = chest(vic);
    wounds.push({ t: r3(G.t), w: wOf[att.name], zone: r.zone, type: r.type, e: r3(r.energy), sev: r3(r.severity), gap: r3(Math.hypot(ca.x - cv.x, ca.z - cv.z)), aClose: r3((va.x * dx + va.z * dz) / d), vClose: r3(-(vv.x * dx + vv.z * dz) / d), cmd: r3(Math.hypot(att.cmdVel?.x ?? 0, att.cmdVel?.z ?? 0)), stickY: r3(att.move?.y ?? 0), walking: !!att.gait?.walking }); };
  const acc = { P: { walk: 0, sp: 0, n: 0 }, E: { walk: 0, sp: 0, n: 0 } }; let gapSum = 0, nearT = 0, n = 0; const tDead = { P: null, E: null }, downs = { P: 0, E: 0 }; const prev = new Map();
  for (let i = 0; i < 30 / DT; i++) {
    G.step();
    const g = Math.hypot(chest(P).x - chest(E).x, chest(P).z - chest(E).z); gapSum += g; if (g < 2) nearT += DT; n++;
    for (const f of [P, E]) { if (f.state === 'stand') { const v = f.bodies.pelvis.linvel(); acc[f.name].sp += Math.hypot(v.x, v.z); acc[f.name].walk += f.gait?.walking ? 1 : 0; acc[f.name].n++; }
      if (prev.get(f) === 'stand' && (f.state === 'down' || f.state === 'getup')) downs[f.name]++; prev.set(f, f.state);
      if (tDead[f.name] == null && f.state === 'dead') tDead[f.name] = r3(G.t); }
  }
  const side = (k) => ({ w: wOf[k], dead: tDead[k], downs: downs[k], walkFrac: r3(acc[k].walk / Math.max(1, acc[k].n)), spAvg: r3(acc[k].sp / Math.max(1, acc[k].n)) });
  console.log(JSON.stringify({ seed, P: side('P'), E: side('E'), gapAvg: r3(gapSum / n), nearT: r3(nearT), wounds }));
  try { G.world.free(); } catch { /* */ }
}
