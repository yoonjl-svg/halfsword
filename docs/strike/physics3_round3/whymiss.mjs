// 3 바퀴: 싸움(손가락 봇 대 AI) 안에서 봇의 베기가 왜 빗나가나 — 벤 순간의 거리 · 다가가던 빠르기 · 칼이 지나간 가장 가까운 틈. 재기만.
//  SCORE_ROOT=<몸> [FORM=<reach.mjs 의 꼴>] node whymiss.mjs --seeds=1-8 --json=파일 [--cells=…]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const root = resolve(process.env.SCORE_ROOT ?? '.'), u = (p) => pathToFileURL(join(root, p)).href, arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
if (globalThis.document && typeof globalThis.document.createElement !== 'function') globalThis.document.createElement = () => ({});
await import(u('tools/sim/cut_parity.mjs')); // document 껍데기
const { fightOne } = await import(u('tools/sim/school_balance.mjs')), { CONFIG, THREE } = await import(u('tools/sim/harness_m.mjs'));
if (process.env.FORM) await (await import(pathToFileURL(resolve('docs/strike/physics3_round3/forms.mjs')).href)).install(root, process.env.FORM);
const K = CONFIG.TIME.k, RAD = { pelvis: 0.15, abdomen: 0.14, chest: 0.16, head: 0.11, neck: 0.06 }, TAIL = 0.35;
function probe() {
  let G, P, A, h = null; const out = [], v = new THREE.Vector3();
  return {
    init(o) {
      ({ G, P, A } = o);
      const an0 = G.combat.analyze.bind(G.combat);
      G.combat.analyze = (pr, pt, S, Pp, pred = false) => { const r = an0(pr, pt, S, Pp, pred); if (!pred && r && pr.w?.fighter === P && pr.v?.fighter === A && h && G.t / K - (h.t1 ?? G.t / K) <= TAIL && r.energy > 0) h.E = Math.max(h.E ?? 0, r.energy); return r; };
      const st0 = G.combat.strike.bind(G.combat);
      G.combat.strike = (pr, pt, passing) => { const mine = pr.w.fighter === P && pr.v.fighter === A && h && G.t / K - (h.t1 ?? G.t / K) <= TAIL; if (mine) { h.touch = (h.touch ?? 0) + 1; if (A.hitCooldowns.has(`${P.index}:${pr.v.part}`)) h.cool = (h.cool ?? 0) + 1; h.tTouch ??= G.t / K - h.t0; h.sp = Math.max(h.sp ?? 0, P.tipVel.length()); } const r = st0(pr, pt, passing); if (mine && r) h.judged = true; return r; };
    },
    step(cur) {
      const t = G.t / K, c = P.bodies.chest.translation(), e = A.bodies.chest.translation(), d = Math.hypot(e.x - c.x, e.z - c.z), f = { x: (e.x - c.x) / d, z: (e.z - c.z) / d };
      const pv = P.bodies.pelvis.linvel(), av = A.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation();
      if (cur && cur.cls === 'swing' && (!h || h.cur !== cur)) { h = { cur, t0: t, t1: null, E: null, d, v: pv.x * f.x + pv.z * f.z, av: -(av.x * f.x + av.z * f.z), stick: P.move.y, gap: 9, dG: d, p0: { x: pp.x, z: pp.z, f }, adv: 0, jolt: 0, st: P.state }; out.push(h); }
      if (h) {
        if (h.cur === cur && P.skill.swinging) h.t1 = null; else if (h.t1 == null) h.t1 = t;
        h.tip = Math.max(h.tip ?? 0, P.tipVel.length());
        if (P.tipVel.length() > 4 * K && t - (h.t1 ?? t) <= 0.1 && P.sword && P.armed) { // 칼이 빠르게 지나가는 동안만(드는 동안 스친 것은 안 셈)
          if (h.tFast == null) { h.tFast = t - h.t0; h.dFast = d; h.fst = A.state; h.fdown = A.state !== 'stand' || A.finish?.amt > 0.5; h.e0 = { x: A.bodies.pelvis.translation().x, z: A.bodies.pelvis.translation().z, f }; h.fk = G.ai.mode + ':' + (G.ai.phase ?? ''); h.ftilt = A.tiltDeg(); }
          for (const s of [0.35, 0.55, 0.75, 0.9, 1]) { P.bladePoint(s, v); for (const [n, b] of Object.entries(A.bodies)) { if (!b) continue; const q = b.translation(), g = Math.hypot(v.x - q.x, v.y - q.y, v.z - q.z) - (RAD[n] ?? 0.05); if (g < h.gap) { h.gap = g; h.dG = d; h.sh = (q.x - v.x) * f.x + (q.z - v.z) * f.z; h.adv = (pp.x - h.p0.x) * h.p0.f.x + (pp.z - h.p0.z) * h.p0.f.z; h.tG = t - h.t0; const ep = A.bodies.pelvis.translation(); h.fback = (ep.x - h.e0.x) * h.e0.f.x + (ep.z - h.e0.z) * h.e0.f.z; } } }
          h.jolt = Math.max(h.jolt, P.jolt ?? 0);
        }
      }
    },
    done() { return out.filter((x) => x.cur.name === 'basic' && x.cur.base).map((x) => ({ n: x.cur.base, hit: x.E != null, E: x.E, d: x.d, v: x.v, av: x.av, stick: x.stick, gap: x.gap, dG: x.dG, sh: x.sh, adv: x.adv, tG: x.tG, jolt: x.jolt, st: x.st, touch: x.touch ?? 0, cool: x.cool ?? 0, judged: !!x.judged, sp: x.sp, tip: x.tip, tFast: x.tFast, dFast: x.dFast, tTouch: x.tTouch, fst: x.fst, fdown: x.fdown, fk: x.fk, fback: x.fback, ftilt: x.ftilt })); },
  };
}
const [s0, s1] = arg('seeds', '1-8').split('-').map(Number), all = [];
for (const cell of arg('cells', 'german:longsword:longsword,italian:rapier:longsword,iberian:zweihander:longsword,japanese:uchigatana:longsword,chinese:hwando:longsword').split(',')) for (let seed = s0; seed <= s1; seed++) {
  const [school, weapon, opp] = cell.split(':'), pr = probe(), r = fightOne({ school, weapon, opp, seed, probe: pr });
  all.push({ cell, seed, win: r.win, lose: r.lose, falls: r.falls, dealt: r.dealt, recv: r.recv, cuts: pr.done() });
}
writeFileSync(arg('json'), JSON.stringify(all));
