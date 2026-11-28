// T13 ① 뼈가 버티고 내줌 — 아는 힘. 재는 도구만 쓰는 밖 힘 (게임 코드 아님):
//  팔 없는 칼(쥔 관절을 뗌 · 칼 몸은 무게 0 · 칼 쪽 몸짓 없음)을 과녁 토막(붙박음 — 옮김 · 돌림 잠금)의 겉에 칼끝 3 mm 밖 · 겉 안쪽 법선으로 놓고,
//  ① 다가감: 칼 축 빠르기를 문 바닥(0.5 m/s) 위 0.55 m/s 로 맞추는 도구 힘 → 칼끝이 뼈 깊이 8 mm 앞에 오면 0.02 m/s 로 늦춤 → 뼈 모양에 엔진 닿음 힘이 처음 서면 12 스텝 빠르기 0 으로 쉼
//  ② 밀기: 칼 축으로 아는 힘 k × 뼈 값 을 0.6 s (도구 힘 하나 · 늦춤 없음).
//  재는 것: 깨졌나(장부 boneBroke) · 칼끝이 뼈 겉(겉에서 depth)을 지난 깊이의 최고(엔진 projectPoint) · 엔진이 푼 뼈 닿음 힘의 최고 · 장부 끝.
//  node bone_known.mjs --root=<칸> [--w=rapier] → 줄마다 JSON
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const THREE = H.THREE; const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE;
const DT = H.DT; const W = String(args.w ?? 'rapier');
const LV = { chest: { low: 69, mid: 137, high: 261 }, head: { low: 435, mid: 550, high: 1368 } };
const PART = { chest: 'chest', head: 'head' };
function one(zone, lv, k) {
  const B = PIERCE.bone[zone]; const F0 = B.F; B.F = LV[zone][lv];
  const G = H.newRound({ walls: false, gap: 2.2, seed: 1, weapon: W, weapon2: 'longsword', sameLook: true }); G.ai.update = () => {};
  const P = G.player, E = G.enemy, C = G.combat, world = G.world;
  for (const c of E.swordColliders) c.setCollisionGroups(0);
  P.step = () => {}; E.step = () => {}; E.hasHelmet = false; // 재는 장면: 맨머리 (투구는 문 밖 — 뼈를 재려고)
  const vb = E.bodies[PART[zone]]; vb.lockTranslations(true, true); vb.lockRotations(true, true); vb.setLinvel({ x: 0, y: 0, z: 0 }, true); vb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  world.removeImpulseJoint(P.gripJoint, true); for (const j of P.gripCone || []) world.removeImpulseJoint(j, true); P.gripCone = null;
  const sw = P.sword; sw.setGravityScale(0, true); const cfg = P.weaponCfg; const Ltot = cfg.hiltLength + cfg.bladeLength;
  const vcol = vb.collider(0); const vc = new THREE.Vector3().copy(vcol.translation());
  const pp = P.bodies.pelvis.translation(); const toP = new THREE.Vector3(pp.x - vc.x, 0, pp.z - vc.z).normalize();
  const o = vc.clone().addScaledVector(toP, 1.0);
  const hit = vcol.castRayAndGetNormal(new H.RAPIER.Ray(o, { x: -toP.x, y: -toP.y, z: -toP.z }), 2, true);
  const hp = o.clone().addScaledVector(toP, -hit.timeOfImpact); const n = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
  const ax = n.clone().negate(); const tip0 = hp.clone().addScaledVector(n, 0.003);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
  const org = tip0.clone().addScaledVector(ax, -Ltot);
  sw.setTranslation(org, true); sw.setRotation(q, true); sw.setLinvel({ x: ax.x * 0.55, y: ax.y * 0.55, z: ax.z * 0.55 }, true); sw.setAngvel({ x: 0, y: 0, z: 0 }, true);
  C.pierceShapes(world); // 걸이가 첫 스텝에 쓸 모양 (게임에서는 첫 afterStep 이 뜸)
  const m = sw.mass(); let phase = 'approach', kPush = 0, Fp = k * B.F;
  const out = { zone, lv, F: B.F, k, push: +Fp.toFixed(1), opened: false, broke: false, passMax: -1, engFmax: 0, end: null, phaseAt: null, gate: null, firstF: null };
  let entry = null; const nPush = Math.round(0.6 / DT);
  const tipNow = () => { const a = new THREE.Vector3(0, 1, 0).applyQuaternion(sw.rotation()); return { a, tip: new THREE.Vector3().copy(sw.translation()).addScaledVector(a, Ltot) }; };
  const depthOf = (tip) => { const pj = vcol.projectPoint(tip, false); const d = Math.hypot(pj.point.x - tip.x, pj.point.y - tip.y, pj.point.z - tip.z); return pj.isInside ? d : -d; };
  G.before = () => {
    const { a, tip } = tipNow(); const v = sw.linvel(); const va = v.x * a.x + v.y * a.y + v.z * a.z; const dep = depthOf(tip);
    sw.resetForces(true);
    if (args.trace) { if (out._va0 != null) console.log('M', ((m * (va - out._va0)) / DT).toFixed(1), 'judgeJ/dt', ((entry?.Jstep ?? 0) / DT).toFixed(1), 'pushF', out._fp); out._va0 = va; }
    if (phase === 'approach' || phase === 'slow' || phase === 'settle') {
      if (phase === 'approach' && dep > B.depth - 0.008) phase = 'slow';
      const vt = phase === 'approach' ? 0.55 : 0.02; const f = (m * (vt - va)) / DT; sw.addForce({ x: a.x * f, y: a.y * f, z: a.z * f }, true); // 쉼(settle)도 0.02 m/s 로 대어 둠 — 살갗 스프링이 칼을 뼈에서 떼지 않게
    } else if (phase === 'push') { sw.addForce({ x: a.x * Fp, y: a.y * Fp, z: a.z * Fp }, true); }
    out._fp = phase === 'push' ? Fp : 'servo';
  };
  for (let i = 0; i < Math.round(3 / DT); i++) {
    G.step();
    if (!entry) { for (const p of C.pierce.values()) if (p.pr.w.fighter === P) entry = p; if (entry) out.opened = true; }
    if (!entry && i <= 3 && args.dbg) { const pr = [...C.info.entries()].find(([h, inf]) => inf.fighter === P && inf.part === 'blade'); out.gate = pr ? JSON.stringify(C.pierceGate(C.pairOf(pr[0], vcol.handle))) : "noblade"; out.cs = JSON.stringify(P.cache?.sword?.v); out.sv = JSON.stringify(sw.linvel()); console.log(i, out.gate, out.cs); }
    if (entry) {
      if (args.trace && entry) { const { a, tip } = tipNow(); const v = sw.linvel(); let mJ = 0; if (entry.eng) { for (const bc of P.swordColliders) world.contactPair(bc, entry.eng.col, (man) => { out._nc = man.numContacts() + "/" + man.numSolverContacts(); for (let c = 0; c < man.numContacts(); c++) mJ += man.contactImpulse(c); }); } let oth = ''; for (const bc of P.swordColliders) world.contactPairsWith(bc, (o2) => { if (o2.handle === entry.eng?.h) return; let j = 0; world.contactPair(bc, o2, (man) => { for (let c = 0; c < man.numContacts(); c++) j += man.contactImpulse(c); }); if (j > 0) oth += ` ${C.info.get(o2.handle)?.part ?? o2.handle}:${(j / DT).toFixed(1)}`; }); console.log("T", i, phase, "oth", oth, "man", (mJ / DT).toFixed(1), out._nc, entry.boneF.toFixed(1), (v.x * a.x + v.y * a.y + v.z * a.z).toFixed(4), (depthOf(tip) - B.depth).toFixed(5), entry.eng?.kind ?? "-", entry.pierced); }
      if (entry.boneF > out.engFmax) out.engFmax = +entry.boneF.toFixed(1);
      if ((phase === 'slow' || phase === 'approach') && entry.boneF > 0) { phase = 'settle'; out.settleAt = i; out.firstF = +entry.boneF.toFixed(2); }
      if (phase === 'settle' && i - out.settleAt >= 12) { phase = 'push'; kPush = i; out.phaseAt = +(i * DT).toFixed(3); out.restF = +entry.boneF.toFixed(2); }
      if (phase === 'push') { const { tip } = tipNow(); const pass = depthOf(tip) - B.depth; if (!entry.boneBroke && pass > out.passMax) out.passMax = +pass.toFixed(4); if (entry.boneBroke && !out.broke) { out.broke = true; out.breakT = +((i - kPush) * DT).toFixed(3); } if (i - kPush >= nPush) break; }
      if (entry.end && !out.end) { out.end = entry.end; if (phase !== 'push') break; }
    }
  }
  out.boneSkip = entry?.boneSkip ?? null; out.inset = entry?.eng?.inset ?? null; out.zoneOpen = entry?.zone0 ?? null;
  B.F = F0; H.RAPIER && G.eventQueue.free(); G.world.free();
  return out;
}
for (const zone of (args.zone ? [args.zone] : ["chest", "head"])) for (const lv of (args.lv ? [args.lv] : ["low", "mid", "high"])) for (const k of (args.k ? [+args.k] : [0.8, 1.2])) console.log(JSON.stringify(one(zone, lv, k)));
