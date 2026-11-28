// r47 찔린 상처 설계 — 칼끝 장부마다 겉에서 잰 깊이 · 지난 겹 · 부위 · 들어온 방향 · 흩은 일 · 지금 다리가 낸 상처를 적는 걸이 (읽기만 · 몸에 힘 · 자리 · 빠르기를 걸지 않음)
//  쓰는 법 ① 다른 대본 앞에 싣기: WOUT=<json> node --import <이 파일> <대본> … (칸 폴더에서 · process.cwd()/src/combat.js 를 감쌈)
//         ② pwound.mjs 가 import 해서 globalThis.__wctx 로 판 이름을 붙임
//  적는 것 (장부 하나): 판 이름 · 공격자 · 토막 · zone · 옷 · 들어옴 · 뚫림 · depS(칼끝이 토막 안일 때 칼끝 → 토막 겉 가장 짧은 거리의 최고 · 엔진 projectPoint) ·
//   depB(칼날 20 점 가운데 토막 안 점의 겉까지 거리 최고) · LinMax(몸 안 칼날 길이 · 장부) · 뼈 만남 / 깨짐 · 깨진 뒤 depS 최고 · 등으로 나감 · cosIn(들 때 칼 축 ↔ 안쪽 법선) ·
//   W(장부가 센 흩은 일) · 다리(0.25 / 0.75)가 낸 상처 sev · deep · 그 장부 스텝에 맞은 몸이 죽었나 · 죽은 까닭
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

const ROOT = process.cwd();
const CM = await import(pathToFileURL(join(ROOT, 'src/combat.js')).href);
const THREE = await import(pathToFileURL(join(ROOT, 'node_modules/three/build/three.module.js')).href);
const CFG = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
const { Combat } = CM;
export const LEDGERS = [];
export const DEATHS = [];
let nCombat = 0;
const r5 = (x) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(5));
const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z);
const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);

function depthIn(vcol, pt) {
  if (!vcol.containsPoint(pt)) return 0;
  const pj = vcol.projectPoint(pt, false);
  if (!pj) return 0;
  const p = pj.point;
  return Math.hypot(p.x - pt.x, p.y - pt.y, p.z - pt.z);
}

const oPS = Combat.prototype.pierceStep;
Combat.prototype.pierceStep = function (world, p, dt) {
  if (this.__wid == null) this.__wid = ++nCombat;
  const att = p.pr.w.fighter, vic = p.pr.v.fighter;
  const alive0 = vic.state !== 'dead';
  const nW0 = vic.wounds.length;
  oPS.call(this, world, p, dt);
  const vcol = world.getCollider(p.pr.vc);
  if (!p.__w) {
    p.__w = { ctx: globalThis.__wctx ? { ...globalThis.__wctx } : { combat: this.__wid }, att: att.index, vic: vic.index, part: p.pr.v.part, zone: null, cloth: null, entered: false, pierced: false, depS: 0, depB: 0, depSafterBone: 0, LinMax: 0, boneHit: 0, boneBroke: 0, through: false, cosIn: null, W: 0, Wp: null, sev: null, deep: false, killed: null, killedAt: null, end: null, steps: 0, k0: this.stepNo };
    LEDGERS.push(p.__w);
  }
  const R = p.__w;
  if (p.entered) {
    R.steps++;
    if (!R.entered) {
      R.entered = true; R.zone = p.zone; R.cloth = p.cloth;
      const sw = p.pr.w.body; const cfg = att.weaponCfg;
      const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation()));
      const tip = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength + cfg.bladeLength);
      if (vcol) {
        const pj = vcol.projectPoint(tip, false);
        if (pj) { const n = new THREE.Vector3(pj.point.x - tip.x, pj.point.y - tip.y, pj.point.z - tip.z); const L = n.length(); if (L > 1e-6) { n.divideScalar(L); R.cosIn = r5(pj.isInside ? -ax.dot(n) : ax.dot(n)); } }
      }
    }
    if (vcol) {
      const sw = p.pr.w.body; const cfg = att.weaponCfg;
      const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(sw.rotation()));
      const b0 = v3(sw.translation()).addScaledVector(ax, cfg.hiltLength);
      const tip = b0.clone().addScaledVector(ax, cfg.bladeLength);
      const dS = depthIn(vcol, tip);
      if (dS > R.depS) R.depS = dS;
      if (R.boneBroke > 0 && dS > R.depSafterBone) R.depSafterBone = dS;
      for (let i = 0; i < 20; i++) { const d = depthIn(vcol, b0.clone().addScaledVector(ax, (cfg.bladeLength * (i + 0.5)) / 20)); if (d > R.depB) R.depB = d; }
    }
    if (p.Lin > R.LinMax) R.LinMax = p.Lin;
  }
  if (p.pierced && !R.pierced) { R.pierced = true; R.Wp = r5(p.W); }
  R.boneHit = p.boneHit; R.boneBroke = p.boneBroke; R.through = !!p.through; R.W = r5(p.W); R.deep = !!p.deep;
  if (p.woundObj) R.sev = r5(p.woundObj.severity);
  if (alive0 && vic.state === 'dead' && R.killed == null) { R.killed = vic.causeOfDeath; R.killedAt = this.stepNo; R.newWound = vic.wounds.length > nW0; }
};
const oPE = Combat.prototype.pierceEnd;
Combat.prototype.pierceEnd = function (p, why) { oPE.call(this, p, why); if (p.__w) { p.__w.end = why; for (const k of ['depS', 'depB', 'depSafterBone', 'LinMax']) p.__w[k] = r5(p.__w[k]); } };

export function finish(file) {
  for (const R of LEDGERS) for (const k of ['depS', 'depB', 'depSafterBone', 'LinMax']) R[k] = r5(R[k]);
  writeFileSync(file, JSON.stringify({ pierce: CFG.PIERCE, ledgers: LEDGERS, deaths: DEATHS }));
}
if (process.env.WOUT && !globalThis.__wnoexit) process.on('exit', () => finish(process.env.WOUT));
