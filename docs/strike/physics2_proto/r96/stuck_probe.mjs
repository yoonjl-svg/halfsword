// stuck_probe.mjs — 찌른 칼이 상대 몸에 박혀 안 빠지는지 재기 (재기만 · 고치지 않음)
//  사장님 말: '칼로 찌르면 몸에 박혀서 빠지지도 않아' (사람 대 AI)
//  node stuck_probe.mjs --root=<칸> --weapon=rapier [--variants=0-31] [--foe=2.2] [--at=<m>] [--ai] [--release] [--secs=4] [--walk=0.3] [--rows] [--trace=<판 번호>]
//   --foe   : 두 몸 사이 처음 거리 (m) · 사람 몸이 앞으로 걷다가 탭 찌르기 한 번
//   --ai    : 상대가 보통 AI (없으면 서 있기만 하는 상대)
//   --at    : 주면 가슴 사이가 이만큼(m, ± 0.1 흔듦) 가까워지면 탭 · 안 주면 0.2 ~ 1.0 초에 탭
//             (걸으며 낸 탭은 런지 발을 기다리느라 겨눈 채 머물러 칼끝이 몸 앞 0.4 m 에서 멈추는 일이 잦음 — 이번엔 안 팜)
//   --walk  : 탭 뒤 몇 초 더 앞으로 걷나 (그 뒤 스틱 놓음 · 기본 0.3)
//   --release : 견줌 — 판정 없이 맞부딪힘만 꺼진 장부를 스텝마다 지움 (원인 확인용 · 게임엔 없음)
//   --trace : 그 판을 0.05 초마다 한 줄씩 찍음
//  한 판에 재는 것:
//   - 상처 꼴(stab 이면 뚫음) · 박힘 장부(stuck)가 섰나
//   - 칼날(뿌리 0.3 ~ 끝 1.0 사이 여덟 점)이 상대 몸 충돌체 안에 든 시간: 처음 닿음부터 마지막으로 안에 있던 때까지
//   - 안에 든 동안 장부 꼴별 몫: 기다림(pend — 가른다고 예측해 맞부딪힘을 껐는데 아직 상처가 안 남) · 끌림(drag) · 붙잡음(hold) · 맞부딪힘 꺼짐(off — 장부는 있고 붙잡지 않음) · 장부 없음(solver — 맞부딪힘이 칼을 밀어냄)
//   - 손(칼 뿌리)이 칼 길이 방향으로 빼는 빠르기(+ 면 뺌) · 그 동안 팔 단계(aim · ext · hold · rec · none)
//   - 끝남: out(빠짐) · foeDown(상대 넘어짐) · stillIn(판 끝까지 안) · 다시 붙잡힘(같은 짝이 붙잡음이 끝난 뒤 또 붙잡힘) 횟수
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const CFG = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
const THREE = H.THREE;
const DT = H.DT, weapon = String(args.weapon ?? 'rapier'), secs = +(args.secs ?? 4), foeD = +(args.foe ?? 2.2), walk = +(args.walk ?? 0.3), at = +(args.at ?? 1.3);
const [v0, v1] = String(args.variants ?? '0-31').split('-').map(Number);
const traceV = args.trace != null ? +args.trace : null;
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))].toFixed(3) : null; };
const FR = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
const pts = FR.map(() => new THREE.Vector3());
const base = new THREE.Vector3(), tipV = new THREE.Vector3(), ax = new THREE.Vector3(), basePrev = new THREE.Vector3();
const rows = [];
for (let v = v0; v <= v1; v++) {
  const G = H.newRound({ walls: false, weapon, seed: 100 + v, ...(args.ai ? {} : { AIClass: Dummy }), gap: foeD });
  const P = G.player, E = G.enemy, R = rng(1000 + v * 7919);
  P.humanInput = true; P.canShove = true; P.skill.autoGuard = true; P.skill.corr = CFG.SKILL.corr; // 게임 차림 (r69 --game 과 같음)
  const settle = Math.round((1.0 + 0.03 * v) / DT);
  for (let i = 0; i < settle; i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
  const eCols = [];
  for (const [h, inf] of G.combat.info) if (inf.fighter === E && inf.kind !== 'weapon') eCols.push(G.world.getCollider(h));
  const tTap = 0.2 + 0.8 * R(), atJ = 0.2 * (R() - 0.5), n = Math.round(secs / DT);
  let tapped = false, tapT = null, first = null, last = null, outFor = 0, stab = false, nStab = 0, stuckSeen = false, eDown = false, tEDown = null;
  const share = { pend: 0, drag: 0, hold: 0, off: 0, solver: 0 }, phase = { aim: 0, ext: 0, hold: 0, rec: 0, none: 0 };
  const wTypes = [], kinds = { stuck: 0, pierce: 0, none: 0 };
  let pullSum = 0, pullN = 0, inSteps = 0, holds = 0, reholds = 0, holdEnded = false, holdPrev = false;
  const wSeen0 = G.wounds.length;
  P.bladePoint(0.3, basePrev);
  const ep0 = E.bodies.pelvis.translation(), ex0 = ep0.x, ez0 = ep0.z;
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    const on = !tapped || t < tapT + walk;
    P.move.set(0, on ? 1 : 0); P.stickX = 0; P.stickY = on ? 1 : 0;
    const ecT = E.bodies.chest.translation(), pcT = P.bodies.chest.translation();
    if (!tapped && (args.at == null ? t >= tTap : (t >= tTap + 3 || Math.hypot(ecT.x - pcT.x, ecT.z - pcT.z) < at + atJ))) { tapped = !!P.skill.thrust(); if (tapped) tapT = t; }
    G.step();
    if (E.state !== 'stand' && !eDown) { eDown = true; tEDown = t; }
    for (let j = wSeen0 + nStab; j < G.wounds.length; j++) { const w = G.wounds[j]; nStab++; if (w.att === P) { wTypes.push(w.type + ':' + w.zone + ':' + Math.round(w.energy)); if (w.type === 'stab') stab = true; } }
    // 칼날 점이 상대 몸 안에 있나
    let inside = false;
    for (let k = 0; k < FR.length; k++) { P.bladePoint(FR[k], pts[k]); if (!inside) for (const c of eCols) if (c.containsPoint(pts[k])) { inside = true; break; } }
    P.bladePoint(0.3, base); P.bladePoint(1, tipV); ax.subVectors(tipV, base).normalize();
    const pull = -((base.x - basePrev.x) * ax.x + (base.y - basePrev.y) * ax.y + (base.z - basePrev.z) * ax.z) / DT; // + = 칼을 뒤로 뺌
    basePrev.copy(base);
    // 장부 꼴
    let mode = 'solver', holdNow = false;
    for (const [key, c] of [...G.combat.cutting.entries()]) {
      if (c.pr.w.fighter !== P || c.pr.v.fighter !== E) continue;
      // 처음 상처가 난 순간의 꼴: stuck(박힘) · pierce(가르고 지나감 — 끌림 남음) · none(판정 없음 — 문턱 밑이라 strike 가 아무것도 안 돌려줌)
      if (c.applied && !c._k) { c._k = c.stuck ? 'stuck' : c.Eleft > 0 ? 'pierce' : 'none'; kinds[c._k]++; }
      // --release : 견줌 재기 (src 는 안 건드림) — 판정 없는 장부(none)를 스텝마다 지워 맞부딪힘을 되살림
      if (args.release && c._k === 'none') { G.combat.cutting.delete(key); continue; }
      if (c.applied && c.stuck) stuckSeen = true;
      const m = !c.applied ? 'pend' : c.Eleft > 0 ? 'drag' : c.stuckT > 0 ? 'hold' : 'off';
      if (c.stuckT > 0) holdNow = true;
      if (mode === 'solver' || m === 'hold' || (m === 'drag' && mode !== 'hold') || (m === 'off' && mode === 'pend')) mode = m;
    }
    if (holdNow && !holdPrev) { holds++; if (holdEnded) reholds++; }
    if (!holdNow && holdPrev) holdEnded = true;
    holdPrev = holdNow;
    const tp = P.skill.tap, K = tp?.K;
    const ph = !tp || !K ? 'none' : tp.t < K.aim ? 'aim' : tp.t < K.aim + K.extend ? 'ext' : tp.t < K.aim + K.extend + K.hold ? 'hold' : 'rec';
    if (inside) {
      if (first == null) first = t;
      last = t; outFor = 0; inSteps++;
      share[mode]++; phase[ph]++; pullSum += pull; pullN++;
    } else if (first != null) outFor += DT;
    if (v === traceV && tapped && i % 6 === 0) {
      const ec = E.bodies.chest.translation(), pc = P.bodies.chest.translation();
      console.log(`#trace t=${t.toFixed(2)} in=${inside ? 1 : 0} mode=${mode} arm=${ph} pull=${pull.toFixed(2)} chestGap=${Math.hypot(ec.x - pc.x, ec.z - pc.z).toFixed(2)} tipY=${tipV.y.toFixed(2)} cut=${[...G.combat.cutting.values()].filter((c) => c.pr.w.fighter === P).map((c) => `${c.pr.v.part}:${c.applied ? 'A' : 'p'}${c.stuck ? 'S' : ''}${c.Eleft > 0 ? 'E' + c.Eleft.toFixed(1) : ''}${c.stuckT > 0 ? 'T' + c.stuckT.toFixed(2) : ''}`).join(',')} eState=${E.state}`);
    }
  }
  const ep = E.bodies.pelvis.translation();
  const r = { v, tapped, tapT: tapT == null ? null : +tapT.toFixed(2), contact: first != null, kinds, wounds: wTypes.join(' '), stab, stuck: stuckSeen,
    tIn: first == null ? null : +(last - first + DT).toFixed(3), inSteps, share: Object.fromEntries(Object.entries(share).map(([k, x]) => [k, inSteps ? +(x / inSteps).toFixed(2) : 0])),
    arm: Object.fromEntries(Object.entries(phase).map(([k, x]) => [k, inSteps ? +(x / inSteps).toFixed(2) : 0])), pullMean: pullN ? +(pullSum / pullN).toFixed(2) : null,
    end: first == null ? 'none' : outFor < 0.05 ? 'stillIn' : eDown && tEDown <= last ? 'foeDown' : 'out', holds, reholds, eDown, eMoved: +Math.hypot(ep.x - ex0, ep.z - ez0).toFixed(2) };
  rows.push(r);
  if (args.rows) console.log('#R ' + JSON.stringify(r));
  try { G.world.free(); } catch { /* */ }
}
const c = rows.filter((r) => r.contact), ti = c.map((r) => r.tIn);
const fr = (f) => (c.length ? +(c.filter(f).length / c.length).toFixed(2) : null);
const mshare = (k) => (c.length ? +(c.reduce((s, r) => s + r.share[k] * r.inSteps, 0) / Math.max(1, c.reduce((s, r) => s + r.inSteps, 0))).toFixed(2) : null);
console.log(JSON.stringify({ weapon, ai: !!args.ai, foe: foeD, runs: rows.length, tapped: rows.filter((r) => r.tapped).length, contact: c.length, stab: c.filter((r) => r.stab).length, kindNone: c.filter((r) => r.kinds.none > 0).length, kindPierce: c.filter((r) => r.kinds.pierce > 0).length, kindStuck: c.filter((r) => r.kinds.stuck > 0).length, release: !!args.release, stuck: c.filter((r) => r.stuck).length,
  tInMed: q(ti, 0.5), tInP90: q(ti, 0.9), tInMax: q(ti, 1), over1s: fr((r) => r.tIn > 1), over3s: fr((r) => r.tIn > 3), stillIn: fr((r) => r.end === 'stillIn'), foeDown: fr((r) => r.end === 'foeDown'), out: fr((r) => r.end === 'out'),
  modeShareInside: { pend: mshare('pend'), drag: mshare('drag'), hold: mshare('hold'), off: mshare('off'), solver: mshare('solver') }, rehold: fr((r) => r.reholds > 0), pullMed: q(c.map((r) => r.pullMean), 0.5) }));
