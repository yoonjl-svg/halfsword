// r47 요약 — pwound.mjs · pfinish.mjs 의 장부 줄을 상처 설계 안마다 다시 셈 (읽기만 · 게임을 돌리지 않음)
//  node wsum.mjs <json…>   · 탭 전에 열린 장부(가까운 장면 ctx.tapped false)는 따로 세고 뺌
//  안: 다리 = 지금 칸(뚫림 0.25 · 몸 안 칼날 5 cm 넘음 0.75 · 머리 / 목 찌름 sev > 0.5 죽음)
//      가 = sev = d ÷ Dv[zone] (자르지 않음) · 죽음 줄은 옛 그대로 (sev > 0.5)
//      다 = sev = min(1, d ÷ Dv[zone]) · 머리는 머리뼈가 깨진 장부만 뇌 깊이까지 셈(안 깨지면 d ≤ 뼈 깊이) · 죽음 = 머리: 머리뼈 깨짐 & d ≥ Dv · 목: d ≥ Dv
//  d = 겉에서 잰 깊이(칼끝 → 토막 겉 가장 짧은 거리의 최고 · depS). 출혈 몫 = sev × ANATOMY.bleed × (1.6 | 1) ÷ 굳음 0.12 = 한 상처가 끝까지 잃게 하는 피 [어림 · 버티는 힘 1]
import { readFileSync } from 'node:fs';
const BLEED = { head: 0.03, neck: 0.2, chest: 0.025, abdomen: 0.03, pelvis: 0.02, arm: 0.012, leg: 0.015 }; // config ANATOMY.*.bleed [읽은]
const BONE_HEAD = 0.006 + 0.007; // PIERCE.bone.head depth + thick [읽은 · 칸 값 확인 전]
// 급소 깊이 Dv (m) — 출처는 wound_design.md 표
const DV = { head: BONE_HEAD, neck: 0.02, chest: 0.019, abdomen: 0.017, pelvis: 0.057, arm: 0.02, leg: 0.02 };
const DV_ALT = { ...DV, chest: 0.034, abdomen: 0.057 }; // 가슴벽 겨드랑 앞 34 mm · 배꼽 대동맥 57 mm
const CLOT = 0.12;
const rows = [];
for (const f of process.argv.slice(2)) {
  const o = JSON.parse(readFileSync(f, 'utf8'));
  for (const L of o.ledgers) {
    if (!L.entered) continue;
    const scene = L.ctx.scene; const pre = scene === 'near' && !L.ctx.tapped;
    if (scene === 'near' && L.ctx.tapped && L.att !== L.ctx.P) continue;
    rows.push({ ...L, Wl: L.W, scene, W: L.ctx.W, seed: L.ctx.seed, pre });
  }
}
function design(L, dv, cap, oldDeath, sub = 0) {
  const z = L.zone; const broken = L.boneBroke > 0;
  let d = Math.max(0, L.depS - sub);
  if (z === 'head' && !broken) d = Math.min(d, 0.006);
  const raw = d / dv[z];
  const sev = cap ? Math.min(1, raw) : raw;
  const vital = raw >= 1 && (z !== 'head' || broken);
  let death = false;
  if (oldDeath) death = (z === 'neck' || z === 'head') && sev > 0.5;
  else death = (z === 'neck' && vital) || (z === 'head' && vital);
  return { sev, vital, death };
}
const fmt = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : '-');
const groups = new Map();
for (const L of rows) { const k = `${L.scene}:${L.W}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(L); }
for (const [k, Ls] of groups) {
  const P = Ls.filter((L) => L.pierced && !L.pre); const pre = Ls.filter((L) => L.pre);
  const zones = {}; for (const L of P) zones[L.zone] = (zones[L.zone] || 0) + 1;
  console.log(`## ${k} · 든 장부 ${Ls.filter((L) => !L.pre).length} · 뚫림 ${P.length} · 탭 전 장부 ${pre.length} (뚫림 ${pre.filter((L) => L.pierced).length}) · 부위 ${JSON.stringify(zones)}`);
  for (const z of Object.keys(zones)) {
    const Z = P.filter((L) => L.zone === z);
    const ds = Z.map((L) => L.depS).sort((a, b) => a - b); const med = ds[Math.floor((ds.length - 1) / 2)];
    const br = { sh: Z.filter((L) => !L.deep).length, dp: Z.filter((L) => L.deep).length, death: Z.filter((L) => (z === 'head' || z === 'neck') && (L.sev ?? 0) > 0.5).length };
    const A = Z.map((L) => design(L, DV, false, true)); const C = Z.map((L) => design(L, DV, true, false)); const C2 = Z.map((L) => design(L, DV_ALT, true, false)); const C3 = Z.map((L) => design(L, DV, true, false, 0.02));
    const lossB = Z.map((L) => ((L.sev ?? 0.25) * BLEED[z] * 1.6) / CLOT); const lossC = C.map((c) => (c.sev * BLEED[z] * 1.6) / CLOT); const lossC1 = C.map((c) => (c.sev * BLEED[z]) / CLOT); const lossA = A.map((c) => (c.sev * BLEED[z] * 1.6) / CLOT);
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const sevA = A.map((a) => a.sev).sort((a, b) => a - b);
    console.log(`  ${z} | n ${Z.length} | d ${fmt(med * 100, 1)} (${fmt(ds[0] * 100, 1)}~${fmt(ds[ds.length - 1] * 100, 1)}) | 뼈 ${Z.filter((L) => L.boneHit > 0).length}/${Z.filter((L) => L.boneBroke > 0).length} | 등 ${Z.filter((L) => L.through).length} | 다리 얕${br.sh}·깊${br.dp}·즉사${br.death}·피${fmt(mean(lossB))} | 가 sev${fmt(sevA[Math.floor((sevA.length - 1) / 2)])}·최고${fmt(sevA[sevA.length - 1])}·즉사${A.filter((a) => a.death).length}·피${fmt(mean(lossA))}·피>0.55 ${lossA.filter((x) => x >= 0.55).length} | 다 살만${C.filter((c) => !c.vital).length}·급소${C.filter((c) => c.vital).length}·즉사${C.filter((c) => c.death).length}·피${fmt(mean(lossC))}/${fmt(mean(lossC1))} | 다(Dv 다른) 급소${C2.filter((c) => c.vital).length} | 다(d−XP) 급소${C3.filter((c) => c.vital).length}·즉사${C3.filter((c) => c.death).length}`);
  }
  const dead = Ls.filter((L) => L.killed); if (dead.length) console.log(`  장부 스텝에 죽음: ${dead.map((L) => `${L.zone}/${L.killed}/d${fmt(L.depS * 100, 1)}cm/뼈깨짐${L.boneBroke}`).join(' · ')}`);
  const heads = P.filter((L) => L.zone === 'head'); if (heads.length) console.log(`  머리 장부: ${heads.map((L) => `s${L.seed} d${fmt(L.depS * 100, 1)} B${fmt(L.depB * 100, 1)} Lin${fmt(L.LinMax * 100, 1)} 뼈${L.boneHit}/${L.boneBroke} sev${L.sev}${L.killed ? ' 죽음' : ''}`).join(' · ')}`);
}
