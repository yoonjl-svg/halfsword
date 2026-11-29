// r60: r59 fights.mjs + 판정 수(hits — strike 가 판정을 낸 수) · 죽음 수(deaths — 30 s 끝에 죽은 몸). r59 P3: AI 싸움(넘어짐 도구와 같은 판 · 씨앗 1..24 + offset · 무기 돌림 · 30 s · 벽) 에서 몸에 든 칼(가르는 장부 · 박힌 칼이 멈춤)과 박힘 풀기를 센다. 읽기만.
//  node fights.mjs --root=<칸> [--from=1] [--to=24] [--offset=0] --json=<파일>
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root ?? '.')); const u = (p) => pathToFileURL(join(ROOT, p)).href;
const H = await import(u('tools/sim/harness_m.mjs')); const THREE = await import(u('node_modules/three/build/three.module.js'));
const DT = H.DT, OFFSET = +(args.offset ?? 0), FSECS = +(args.secs ?? 30); const FW = 'longsword,rapier,zweihander'.split(',');
const q3 = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w); const v3 = (v) => new THREE.Vector3(v.x, v.y, v.z);
const tipOf = (f) => { if (!f.sword || !f.armed) return null; const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q3(f.sword.rotation())); return { ax, tip: v3(f.sword.translation()).addScaledVector(ax, f.weaponCfg.hiltLength + f.weaponCfg.bladeLength) }; };
const out = [];
for (let seed = +(args.from ?? 1); seed <= +(args.to ?? 24); seed++) {
  const G = H.newRound({ walls: true, seed: seed + OFFSET, weapon: FW[(seed - 1) % FW.length], weapon2: FW[seed % FW.length], AI2Class: H.AI });
  const C = G.combat; const rec = { seed: seed + OFFSET, w: [FW[(seed - 1) % FW.length], FW[seed % FW.length]], open: 0, applied: 0, stuckHit: 0, stopped: 0, stoppedThrust: 0, released: 0, relThrust: 0, relMove: [], relMoveAx: [], relL: [], types: {} };
  const seen = new WeakSet(), stop = new WeakSet(); const lastR = new Map();
  rec.hits = 0; const oStrike = C.strike.bind(C); C.strike = function (pr, point, passing, pre) { const r = oStrike(pr, point, passing, pre); if (r) rec.hits++; if (passing) lastR.set(`${pr.wc}:${pr.vc}`, r); return r; };
  let inF = false; const rel = [];
  const cut = C.cutting; const rel2 = []; let inAS = false; const oDel = cut.delete.bind(cut); cut.delete = function (key) { const c = cut.get(key); if (inF) { if (c) rel.push(c); } else if (inAS && c && c.applied && c.stuckT > 0) rel2.push({ c, f: c.pr.w.fighter, t0: tipOf(c.pr.w.fighter) }); return oDel(key); };
  const oF = C.filterContactPair.bind(C); C.filterContactPair = function (a, b) { inF = true; try { return oF(a, b); } finally { inF = false; } };
  const prevTip = new Map();
  const oAS = C.afterStep.bind(C);
  C.afterStep = function (world, eq) {
    // 이번 스텝(world.step) 안에서 풀린 장부: 그 칼의 칼끝이 이 스텝에 움직인 거리 (판정 앞)
    for (const c of rel) { const f = c.pr.w.fighter; const now = tipOf(f), pv = prevTip.get(f); rec.released++; if (c.thrust) rec.relThrust++; if (now && pv) { rec.relMove.push(+now.tip.distanceTo(pv.tip).toFixed(4)); rec.relMoveAx.push(+(-now.tip.clone().sub(pv.tip).dot(pv.ax)).toFixed(4)); if (c.thrust) (rec.relMoveTh ||= []).push(+now.tip.distanceTo(pv.tip).toFixed(4)); } }
    rel.length = 0;
    for (const x of rel2.splice(0)) { const now = tipOf(x.f); rec.del2 = (rec.del2 || 0) + 1; if (x.c.thrust) rec.del2Th = (rec.del2Th || 0) + 1; if (now && x.t0) (rec.del2Mv ||= []).push(+now.tip.distanceTo(x.t0.tip).toFixed(4)); }
    inAS = true; let r; try { r = oAS(world, eq); } finally { inAS = false; }
    for (const [key, c] of cut) {
      if (!seen.has(c)) { seen.add(c); rec.open++; }
      if (c.applied && !c._r59a) { c._r59a = true; rec.applied++; const R = lastR.get(key); c.thrust = R?.type === 'stab'; const ty = R?.type ?? R?.kind ?? '-'; rec.types[ty] = (rec.types[ty] || 0) + 1; if (c.stuck) rec.stuckHit++; }
      if (c.applied && c.stuck && c.stuckT > 0 && !stop.has(c)) { stop.add(c); rec.stopped++; if (c.thrust) rec.stoppedThrust++; }
    }
    for (const f of [G.player, G.enemy]) { const t = tipOf(f); if (t) prevTip.set(f, t); else prevTip.delete(f); }
    return r;
  };
  const n = Math.round(FSECS / DT); for (let i = 0; i < n; i++) G.step();
  rec.deaths = [G.player, G.enemy].filter((f) => !f.alive).length;
  try { H.freeWorld?.(G); } catch { /* */ }
  out.push(rec); console.log(JSON.stringify({ seed: rec.seed, w: rec.w, applied: rec.applied, stopped: rec.stopped, released: rec.released, types: rec.types }));
}
writeFileSync(String(args.json), JSON.stringify(out));
