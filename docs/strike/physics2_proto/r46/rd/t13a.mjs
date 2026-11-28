// 읽는 쪽 T13 ① — 팔 없는 칼에 아는 힘 (재는 도구의 밖 힘 · 게임 코드 아님). 짓는 쪽 bone_known 의 장면 놓기만 본뜨고,
//  닿음 힘은 엔진에서 직접: world.contactPair(칼 콜라이더, 뼈 콜라이더) 의 contactImpulse 합 / dt (날 값) 와 그 (n/(n+1)) 고친 값,
//  그리고 칼 운동량 바뀜으로 낸 힘 (m Δv/dt − 도구 힘) 을 함께 적는다. 깨짐은 '뼈 모양 콜라이더가 칼과의 쌍에서 빠짐'(장부의 pierceEng 에 없음)으로 본다.
//  node t13a.mjs --root=<칸> [--ks=0.8,0.9,0.95,1.05,1.2]
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.'));
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const THREE = H.THREE; const CFG = await imp('src/config.js'); const PIERCE = CFG.PIERCE;
const DT = H.DT; const W = String(args.w ?? 'rapier');
const LV = { chest: { low: 69, mid: 137, high: 261 }, head: { low: 435, mid: 550, high: 1368 } };
const KS = String(args.ks ?? '0.8,0.9,0.95,1.05,1.2').split(',').map(Number);
function one(zone, lv, k) {
  const B = PIERCE.bone[zone]; const F0 = B.F; B.F = LV[zone][lv];
  const G = H.newRound({ walls: false, gap: 2.2, seed: 1, weapon: W, weapon2: 'longsword', sameLook: true }); G.ai.update = () => {};
  const P = G.player, E = G.enemy, C = G.combat, world = G.world;
  const nIt = world.integrationParameters.numSolverIterations; const KC = nIt / (nIt + 1);
  for (const c of E.swordColliders) c.setCollisionGroups(0);
  P.step = () => {}; E.step = () => {}; E.hasHelmet = false;
  const vb = E.bodies[zone]; vb.lockTranslations(true, true); vb.lockRotations(true, true); vb.setLinvel({ x: 0, y: 0, z: 0 }, true); vb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  world.removeImpulseJoint(P.gripJoint, true); for (const j of P.gripCone || []) world.removeImpulseJoint(j, true); P.gripCone = null;
  const sw = P.sword; sw.setGravityScale(0, true); const cfg = P.weaponCfg; const Ltot = cfg.hiltLength + cfg.bladeLength;
  const vcol = vb.collider(0); const vc = new THREE.Vector3().copy(vcol.translation());
  const pp = P.bodies.pelvis.translation(); const toP = new THREE.Vector3(pp.x - vc.x, 0, pp.z - vc.z).normalize();
  const o = vc.clone().addScaledVector(toP, 1.0);
  const hit = vcol.castRayAndGetNormal(new H.RAPIER.Ray(o, { x: -toP.x, y: -toP.y, z: -toP.z }), 2, true);
  const hp = o.clone().addScaledVector(toP, -hit.timeOfImpact); const n = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
  const ax = n.clone().negate(); const tip0 = hp.clone().addScaledVector(n, 0.003);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
  sw.setTranslation(tip0.clone().addScaledVector(ax, -Ltot), true); sw.setRotation(q, true); sw.setLinvel({ x: ax.x * 0.55, y: ax.y * 0.55, z: ax.z * 0.55 }, true); sw.setAngvel({ x: 0, y: 0, z: 0 }, true);
  C.pierceShapes(world);
  const m = sw.mass(); let phase = 'approach', kPush = 0, settleAt = 0; const Fp = k * B.F;
  const out = { zone, lv, F: B.F, k, push: +Fp.toFixed(1), broke: false, breakStep: null, passMax: null, rawAtBreak: null, corrAtBreak: null, momAtBreak: null, rawMaxNoBreak: 0, corrMaxNoBreak: 0, momMaxNoBreak: 0, restRaw: null, restMom: null, mass0: null, mass1: null };
  out.mass0 = +vb.mass().toFixed(6); const in0 = vb.principalInertia(); out.inert0 = [in0.x, in0.y, in0.z].map((x) => +x.toFixed(7));
  const tipNow = () => { const a = new THREE.Vector3(0, 1, 0).applyQuaternion(sw.rotation()); return { a, tip: new THREE.Vector3().copy(sw.translation()).addScaledVector(a, Ltot) }; };
  const depthOf = (tip) => { const pj = vcol.projectPoint(tip, false); const d = Math.hypot(pj.point.x - tip.x, pj.point.y - tip.y, pj.point.z - tip.z); return pj.isInside ? d : -d; };
  let fTool = 0, va0 = 0;
  G.before = () => {
    const { a, tip } = tipNow(); const v = sw.linvel(); const va = v.x * a.x + v.y * a.y + v.z * a.z; const dep = depthOf(tip);
    sw.resetForces(true); va0 = va;
    if (phase !== 'push') { if (phase === 'approach' && dep > B.depth - 0.008) phase = 'slow'; const vt = phase === 'approach' ? 0.55 : 0.02; fTool = (m * (vt - va)) / DT; }
    else fTool = Fp;
    sw.addForce({ x: a.x * fTool, y: a.y * fTool, z: a.z * fTool }, true);
  };
  let boneH = null, seenMass = false;
  for (let i = 0; i < Math.round(3 / DT); i++) {
    G.step();
    // 뼈 콜라이더 찾기: 과녁 토막 몸에 붙은 콜라이더 가운데 그 토막 콜라이더가 아닌 것 (게임 Map 은 handle 을 찾는 데만)
    let bc = null; for (const [h] of C.pierceEng) { const c = world.getCollider(h); if (c && c.parent()?.handle === vb.handle) bc = c; }
    if (bc && !seenMass) { seenMass = true; out.mass1 = +vb.mass().toFixed(6); const in1 = vb.principalInertia(); out.inert1 = [in1.x, in1.y, in1.z].map((x) => +x.toFixed(7)); out.boneDensity = bc.density(); }
    if (bc) boneH = bc.handle;
    let J = 0; if (boneH != null) { const c = world.getCollider(boneH); if (c) for (const s of P.swordColliders) world.contactPair(s, c, (man) => { for (let q2 = 0; q2 < man.numContacts(); q2++) J += man.contactImpulse(q2); }); }
    const { a, tip } = tipNow(); const v = sw.linvel(); const va = v.x * a.x + v.y * a.y + v.z * a.z;
    const raw = J / DT, corr = raw * KC, mom = -((m * (va - va0)) / DT - fTool); // 칼 축 방향으로 칼에 걸린 닿음 힘 (운동량)
    const broken = !bc && boneH != null; // 서 있던 뼈 콜라이더가 장부 Map 에서 빠짐
    if (phase !== 'push' && raw > 0 && phase !== 'settle') { phase = 'settle'; settleAt = i; }
    if (phase === 'settle' && i - settleAt >= 12) { phase = 'push'; kPush = i; out.restRaw = +raw.toFixed(2); out.restMom = +mom.toFixed(2); }
    if (phase === 'push') {
      if (broken && !out.broke) { out.broke = true; out.breakStep = i - kPush; out.rawAtBreak = +out._lastRaw.toFixed(1); out.corrAtBreak = +(out._lastRaw * KC).toFixed(1); out.momAtBreak = +out._lastMom.toFixed(1); }
      if (!out.broke) { out.rawMaxNoBreak = Math.max(out.rawMaxNoBreak, +raw.toFixed(1)); out.corrMaxNoBreak = Math.max(out.corrMaxNoBreak, +corr.toFixed(1)); out.momMaxNoBreak = Math.max(out.momMaxNoBreak, +mom.toFixed(1)); const pass = depthOf(tip) - B.depth; out.passMax = Math.max(out.passMax ?? -1, +pass.toFixed(4)); }
      if (i - kPush >= Math.round(0.6 / DT)) break;
    }
    out._lastRaw = raw; out._lastMom = mom;
    if (bc && raw > 0) out._lastRaw = raw;
  }
  delete out._lastRaw; delete out._lastMom;
  B.F = F0; G.eventQueue.free(); G.world.free();
  return out;
}
for (const zone of ['chest', 'head']) for (const lv of ['low', 'mid', 'high']) for (const k of KS) console.log(JSON.stringify(one(zone, lv, k)));
