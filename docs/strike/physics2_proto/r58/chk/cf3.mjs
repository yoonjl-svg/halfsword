// r58 cf.mjs — 넘어짐 판정 반사실. 게임 코드는 그대로, 싸움꾼 객체의 함수만 감싼다.
//  node cf.mjs <트리> [--fights=24] [--offset=0] [--from=1] [--to=24] [--json=out.json]
//  node cf.mjs <트리> --shove [--json=...]
//  판은 fall_context.mjs 와 같다: newRound({walls, seed: seed+offset, weapon: FW[(seed-1)%3], weapon2: FW[seed%3], AI2Class: AI}) · 30 s.
//  판마다 두 번 돌린다: (가) 바탕 — 첫 판정(updateState 안에서 서 있는 몸에 knockDown)을 찾고 그 뒤 2 s.
//  (나) 반사실 — 같은 판을 처음부터, 그 싸움꾼의 updateState 판정을 그 스텝부터 2 s 동안 버림(머리 맞음 같은 다른 knockDown 은 그대로).
//  두 갈래의 몸 자리 체크섬을 판정 스텝 앞까지 스텝마다 견준다.
const ROOT = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const H = await import(ROOT + '/tools/sim/harness_m.mjs');
const CFG = await import(ROOT + '/src/config.js');
const { writeFileSync } = await import('node:fs');
const { BALANCE, BODY } = CFG;
const DT = H.DT, WIN = Math.round(+(args.win ?? 4) / DT), W2 = Math.round(2.0 / DT);
const FW = String(args.fightWeapons ?? 'longsword,rapier,zweihander').split(',');
const HALF = BODY.standHeight * 0.5; // 실제 쓰러짐: 골반 < 0.475 m
const GROUND_PARTS = ['farmS', 'farmO', 'pelvis', 'abdomen', 'chest', 'head']; // 손(아래팔 끝) · 엉덩이 · 몸통 · 머리

const strokeOf = (ai) => {
  if (!ai) return 'none';
  if (ai.mode === 'attack') return ai.phase === 'windup' || ai.phase === 'approach' || ai.phase === 'rdWind' ? 'windup' : ai.phase === 'strike' || ai.phase === 'rdStrike' || ai.phase === 'ibLink' ? 'cut' : ai.phase === 'follow' ? 'recover' : 'idle';
  return ai.mode || 'idle';
};
const fallTiltOf = (f) => f.tiltDeg() - (f.hunch || 0) * 180 / Math.PI;
const conds = (f) => {
  const c = [];
  if (fallTiltOf(f) > BODY.fallTiltDeg) c.push('tilt');
  if (f.balance <= 0) c.push('balance0');
  if (f.offBalanceTime > BALANCE.fallDelay) c.push('footing');
  if (f.legsCannotSupport) c.push('legs');
  if (f.sitTime > BALANCE.sitDelay) c.push('sit');
  return c;
};
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, pz - az - t * dz); }
const V3 = () => new H.THREE.Vector3();
function comFoot(f) {
  const c = f.com; if (!c) return null;
  const a = f.solePoint('footF', V3()), b = f.solePoint('footB', V3());
  const ga = a.y < 0.09, gb = b.y < 0.09;
  if (ga && gb) return segDist(c.x, c.z, a.x, a.z, b.x, b.z);
  if (ga || gb) { const p = ga ? a : b; return Math.hypot(c.x - p.x, c.z - p.z); }
  return null; // 두 발 뜸
}
function isGround(col) { const p = col.parent(); if (!p || !p.isFixed()) return false; const he = col.halfExtents?.(); return !!he && he.x > 20; }
function groundTouch(G, f) {
  let hit = null;
  for (const n of GROUND_PARTS) {
    const b = f.bodies[n]; if (!b || f.detachedParts?.has(n)) continue;
    for (let k = 0; k < b.numColliders(); k++) {
      const c = b.collider(k);
      G.world.contactPairsWith(c, (o) => { if (hit || !isGround(o)) return; G.world.contactPair(c, o, (m) => { if (m.numContacts() > 0) hit = n; }); });
    }
  }
  return hit;
}
function foeTouch(G, f, foe) {
  const info = G.combat.info; let n = 0;
  for (const b of Object.values(f.bodies)) for (let k = 0; k < b.numColliders(); k++) {
    const c = b.collider(k);
    G.world.contactPairsWith(c, (o) => { const io = info.get(o.handle); if (!io || io.fighter !== foe) return; G.world.contactPair(c, o, (m) => { if (m.numContacts() > 0) n++; }); });
  }
  return n;
}
/** 실제로 쓰러졌나 — 골반 < 선 높이 절반 · 몸통 75° 넘게 · 손/엉덩이/몸통/머리가 땅에 */
function realFall(G, f) {
  const y = f.bodies.pelvis.translation().y;
  if (y < HALF) return 'pelvis';
  if (f.tiltDeg() > 75) return 'tilt75';
  const g = groundTouch(G, f); if (g) return 'ground:' + g;
  return null;
}
function hashOf(G) {
  let h = 0, k = 1;
  for (const f of [G.player, G.enemy]) for (const b of Object.values(f.bodies)) { const p = b.translation(), v = b.linvel(); h += k * (p.x + 3 * p.y + 7 * p.z + 11 * v.x + 13 * v.y + 17 * v.z); k++; }
  return h;
}

/** 판 하나. sup = {who: 0|1, step} 이면 반사실. stopAfter = 판정 뒤 몇 스텝 더 */
function runFight(seed, offset, sup) {
  const w1 = FW[(seed - 1) % FW.length], w2 = FW[seed % FW.length];
  const G = H.newRound({ walls: true, seed: seed + offset, weapon: w1, weapon2: w2, AI2Class: H.AI });
  const fs = [G.player, G.enemy].map((f, i) => ({ f, i, ai: i === 0 ? G.ai2 : G.ai, foe: i === 0 ? G.enemy : G.player, lastWound: -9, inUS: false }));
  G.onWound = (att, vic) => { const e = fs.find((x) => x.f === vic); if (e) e.lastWound = G.t; };
  let step = 0, judge = null, suppressed = 0, otherKO = null; const supC = {};
  for (const e of fs) {
    const f = e.f, oUS = f.updateState, oK = f.knockDown;
    f.updateState = function (dt) { e.inUS = true; try { return oUS.call(this, dt); } finally { e.inUS = false; } };
    f.knockDown = function (heavy) {
      const fromRule = e.inUS && this.state === 'stand';
      if (fromRule && !judge && !sup) {
        const c = conds(this);
        judge = {
          who: e.i, step, t: +G.t.toFixed(3), heavy: !!heavy, cond: c[0] ?? 'other', all: c,
          tilt: +fallTiltOf(this).toFixed(1), tiltRaw: +this.tiltDeg().toFixed(1), pelvis: +this.bodies.pelvis.translation().y.toFixed(3),
          comFoot: comFoot(this), offBal: +(this.offBalance ?? 0).toFixed(3), offT: +(this.offBalanceTime ?? 0).toFixed(3), bal: +(this.balance ?? 0).toFixed(1), sit: +(this.sitTime ?? 0).toFixed(3),
          foeTouch: foeTouch(G, this, e.foe), swinging: !!this.skill?.swinging, stroke: strokeOf(e.ai), woundRecent: G.t - e.lastWound <= 1.5,
          realAtJudge: realFall(G, this), upright: this.bodies.pelvis.translation().y > 0.7 && this.tiltDeg() < 45,
          barge: this.barge?.phase ?? null,
        };
        if (judge.comFoot != null) judge.comFoot = +judge.comFoot.toFixed(3);
      }
      if (sup && e.i === sup.who && step >= sup.step && step < sup.step + WIN) {
        if (fromRule) { suppressed++; for (const c of conds(this)) supC[c] = supC[c] ?? +((step - sup.step) * DT).toFixed(3); return; }
        if (this.state === 'stand' && !otherKO) otherKO = { dt: +((step - sup.step) * DT).toFixed(3), heavy: !!heavy };
      }
      return oK.call(this, heavy);
    };
  }
  const n = Math.round(30 / DT), hashes = [];
  let end = n, track = null;
  for (; step < n && step < end; step++) {
    const pre = !!judge;
    G.step();
    hashes.push(hashOf(G));
    if (!sup && !pre && judge) { end = step + WIN + 1; track = { e: fs[judge.who], s0: step }; }
    if (sup && step === sup.step) { end = step + WIN + 1; track = { e: fs[sup.who], s0: step }; }
    if (track && step >= track.s0) {
      const e = track.e, f = e.f, tt = +((step - track.s0) * DT).toFixed(3);
      const T = (track.out ||= { realT: null, realHow: null, pelvisLowT: null, clearT: null, steps: 0, attackT: null, stepT: null, stateEnd: null, minPelvis: 9, maxTilt: 0, prevSt: null, wasSwing: !!f.skill?.swinging, wasAtk: strokeOf(e.ai) === 'cut' });
      const r = realFall(G, f);
      if (r && T.realT == null) { T.realT = tt; T.realHow = r; }
      const py = f.bodies.pelvis.translation().y; T.minPelvis = Math.min(T.minPelvis, py); T.maxTilt = Math.max(T.maxTilt, f.tiltDeg());
      if (py < HALF && T.pelvisLowT == null) T.pelvisLowT = tt;
      if (f.state === 'stand' && conds(f).length === 0 && T.clearT == null) T.clearT = tt;
      const g = f.gait, st = (g?.legs?.F?.stance ? 1 : 0) + (g?.legs?.B?.stance ? 2 : 0);
      if (T.prevSt != null && ((T.prevSt & 1) && !(st & 1) || (T.prevSt & 2) && !(st & 2))) { T.steps++; if (T.stepT == null && tt > 0) T.stepT = tt; }
      T.prevSt = st;
      const sw = !!f.skill?.swinging, atk = strokeOf(e.ai) === 'cut';
      if (((sw && !T.wasSwing) || (atk && !T.wasAtk)) && T.attackT == null) T.attackT = tt;
      T.wasSwing = sw; T.wasAtk = atk; T.stateEnd = f.state;
      const ds = step - track.s0; const md = e.ai?.mode;
      if (md === 'defend' && T.prevMd !== 'defend') { T.defN = (T.defN || 0) + 1; }
      if (((sw && !T.pSw) || (atk && !T.pAtk))) T.atkN = (T.atkN || 0) + 1;
      T.pSw = sw; T.pAtk = atk; T.prevMd = md;
      if (T.groundT == null) { const gg = groundTouch(G, f); if (gg) { T.groundT = +(ds*DT).toFixed(3); T.groundHow = gg; } }
      if (ds === 30 || ds === 60 || ds === 120) (T.ptrace ||= []).push([+py.toFixed(2), +f.tiltDeg().toFixed(0)]);
      if (ds < W2) { T.minP2 = Math.min(T.minP2 ?? 9, py); T.maxT2 = Math.max(T.maxT2 ?? 0, f.tiltDeg()); T.real2 = T.real2 ?? r; }
      if (ds === W2 || ds === WIN - 1) { T['at' + (ds === W2 ? 2 : 4)] = { p: +py.toFixed(3), tilt: +f.tiltDeg().toFixed(1), st: f.state, bal: +(f.balance ?? 0).toFixed(1), c: conds(f).join('+'), steps: T.steps, atk: T.atkN || 0, def: T.defN || 0, mode: md, hp: f.state }; }
    }
  }
  G.world.free();
  return { judge, hashes, out: track?.out ?? null, suppressed, otherKO, w1, w2, supC };
}

function shoveScene(sup) {
  const { CONFIG } = H; const K = CONFIG.TIME.k;
  const G = H.newRound({ weapon: 'longsword', seed: 4, gap: 0.85, onFighter(f) { if (f.index === 0) f.humanInput = true; } });
  G.ai.update = () => {}; const P = G.player, A = G.enemy; P.canShove = true;
  let inUS = false, step = 0, judge = null, supd = 0;
  const oUS = P.updateState, oK = P.knockDown;
  P.updateState = function (dt) { inUS = true; try { return oUS.call(this, dt); } finally { inUS = false; } };
  P.knockDown = function (heavy) {
    const fromRule = inUS && this.state === 'stand';
    if (fromRule && !judge) { const c = conds(this); judge = { step, cond: c[0], all: c, heavy, tilt: +fallTiltOf(this).toFixed(1), pelvis: +this.bodies.pelvis.translation().y.toFixed(3), offBal: +this.offBalance.toFixed(3), offT: +this.offBalanceTime.toFixed(3), bal: +this.balance.toFixed(1), comFoot: comFoot(this), foeTouch: foeTouch(G, this, A), barge: this.barge?.phase ?? null, realAtJudge: realFall(G, this) }; }
    if (sup && fromRule && step >= sup.step && step < sup.step + WIN) { supd++; return; }
    return oK.call(this, heavy);
  };
  const hashes = [];
  const st = () => { G.step(); hashes.push(hashOf(G)); step++; };
  for (let i = 0; i < Math.round((CONFIG.ARENA.startHold + 0.4) / CONFIG.PHYSICS.timestep); i++) st();
  const push = (y) => { P.move.set(0, y); P.stickX = 0; P.stickY = y; };
  push(0.9); let tPress = null;
  for (let i = 0; i < 400 && tPress == null; i++) { st(); if (P.barge?.phase === 'press') tPress = G.t; }
  push(0); let tEnd = null, fallT = null, realT = null, realHow = null, minPel = 9, clearT = null, judgeT = null;
  for (let i = 0; i < 600; i++) {
    st();
    if (judge && judgeT == null) judgeT = G.t;
    if (P.state !== 'stand' && fallT == null) fallT = G.t;
    const r = realFall(G, P); if (r && realT == null) { realT = G.t; realHow = r; }
    minPel = Math.min(minPel, P.bodies.pelvis.translation().y);
    if (judge && P.state === 'stand' && conds(P).length === 0 && clearT == null) clearT = G.t;
    if (!P.barge && tEnd == null) tEnd = G.t;
    if (tEnd != null && judgeT != null && G.t - judgeT > 2.0) break;
    if (tEnd != null && judgeT == null && G.t - tEnd > 2.0) break;
  }
  const rel = (x) => (x == null ? null : +((x - tPress) / K).toFixed(3));
  const r = { judge, held: rel(tEnd), end: P.bargeEnd ?? null, stateFallRel: rel(fallT), judgeRel: rel(judgeT), realRel: rel(realT), realHow, clearRel: rel(clearT), minPel: +minPel.toFixed(3), Pstate: P.state, Astate: A.state, supd, K };
  G.world.free();
  return { r, hashes };
}

if (args.shove) {
  const A = shoveScene(null);
  const B = A.r.judge ? shoveScene({ step: A.r.judge.step }) : null;
  let same = null;
  if (B) { same = true; for (let i = 0; i < A.r.judge.step; i++) if (A.hashes[i] !== B.hashes[i]) { same = i; break; } }
  const out = { base: A.r, cf: B?.r ?? null, sameUntilJudge: same };
  console.log(JSON.stringify(out));
  if (args.json) writeFileSync(String(args.json), JSON.stringify(out, null, 1));
} else {
  const OFF = +(args.offset ?? 0), from = +(args.from ?? 1), to = +(args.to ?? args.fights ?? 24);
  const rows = [];
  for (let seed = from; seed <= to; seed++) {
    const s = seed + OFF; if (s >= 9000 && s <= 9999) continue;
    const A = runFight(seed, OFF, null);
    if (!A.judge) { rows.push({ seed: s, judge: null }); console.log(s, 'no judge'); continue; }
    const B = runFight(seed, OFF, { who: A.judge.who, step: A.judge.step });
    let same = true; for (let i = 0; i < A.judge.step; i++) if (A.hashes[i] !== B.hashes[i]) { same = i; break; }
    const strip = (o) => { if (!o) return o; const { prevSt, wasSwing, wasAtk, pSw, pAtk, prevMd, ...r } = o; r.minPelvis = +r.minPelvis.toFixed(3); r.maxTilt = +r.maxTilt.toFixed(1); return r; };
    const row = { seed: s, w: [A.w1, A.w2], judge: A.judge, base: strip(A.out), cf: strip(B.out), sameUntilJudge: same, sameAtJudgeStep: A.hashes[A.judge.step] === B.hashes[A.judge.step], suppressed: B.suppressed, otherKO: B.otherKO, supC: B.supC };
    rows.push(row);
    if (!args.quiet) console.log(s, A.judge.who ? 'E' : 'P', A.judge.cond, 't', A.judge.t, 'same', same, 'base real', row.base?.realT, 'cf real', row.cf?.realT, 'cf clear', row.cf?.clearT, 'sup', B.suppressed);
  }
  if (args.json) writeFileSync(String(args.json), JSON.stringify(rows, null, 1));
}
