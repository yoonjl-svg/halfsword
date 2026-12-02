// counter.mjs — 무기끼리 AI 싸움(duel_tally 와 같은 판: 벽 · 30 s · 무기 돌림 긴칼 · 레이피어 · 츠바이핸더)에서
//  '앞으로 내딛는 런지 부탁'이 새로 걸린 때마다 그 뒤 WIN s 동안 그 몸이 입은 상처(맞받아 찔림) · 낸 상처 · 넘어짐 · 지나 딛는 꼴로 떴나를 센다 (재기만 · 읽기만)
//  node counter.mjs <칸> <첫 씨앗> <끝 씨앗> [--rows]     → 끝 줄 요약 JSON
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const root = resolve(process.argv[2]); const s0 = +process.argv[3], s1 = +process.argv[4];
const H = await import(pathToFileURL(join(root, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, FW = ['longsword', 'rapier', 'zweihander'], WIN = 1.2, V0 = 0.4;
const all = [];
for (let seed = s0; seed <= s1; seed++) {
  const wP = FW[(seed - 1) % FW.length], wE = FW[seed % FW.length];
  const G = H.newRound({ walls: true, seed, weapon: wP, weapon2: wE, AI2Class: H.AI });
  const P = G.player, E = G.enemy; const wOf = new Map([[P, wP], [E, wE]]);
  const evs = []; const last = new Map();
  G.onWound = (att, vic, r) => {
    if (!r || r.type === 'blunt' || !((r.severity || 0) > 0)) return;
    for (const e of evs) { if (G.t - e.t > WIN) continue; if (e.f === vic) { e.got++; e.gotSev += r.severity; } else if (e.f === att) { e.gave++; e.gaveSev += r.severity; } }
  };
  for (let i = 0; i < 30 / DT; i++) {
    for (const f of [P, E]) {
      const r = f.gait?.req;
      if (r && r !== last.get(f) && r.kind === 'lunge' && r.fwd > 0 && f.state === 'stand') {
        const fw = f.forward(), cv = f.comVel ?? f.bodies.pelvis.linvel();
        evs.push({ f, req: r, seed, who: f.name, weapon: wOf.get(f), t: G.t, vf: cv.x * fw.x + cv.z * fw.z, leg: r.leg ?? null, ltd: f.gait.lastTDKind ?? null, dfoe: f.foeDistance(), got: 0, gotSev: 0, gave: 0, gaveSev: 0, swap: false, lifted: false, fell: false });
      }
      last.set(f, r ?? null);
    }
    G.step();
    for (const e of evs) {
      if (G.t - e.t > WIN) continue;
      const g = e.f.gait;
      if (g.req === e.req) { const sw = !g.legs.F.stance && g.legs.F.kind === 'req' ? g.legs.F : !g.legs.B.stance && g.legs.B.kind === 'req' ? g.legs.B : null; if (sw) { e.lifted = true; if (g.req.swap) e.swap = true; } }
      if (e.f.state === 'down' || e.f.state === 'getup') e.fell = true;
    }
  }
  for (const e of evs) { const { f, req, ...o } = e; o.t = +o.t.toFixed(2); o.vf = +o.vf.toFixed(2); o.dfoe = +o.dfoe.toFixed(2); o.gotSev = +o.gotSev.toFixed(3); o.gaveSev = +o.gaveSev.toFixed(3); all.push(o); if (process.argv.includes('--rows')) console.log('#E ' + JSON.stringify(o)); }
  try { G.world.free(); } catch { /* */ }
}
const sum = (A) => ({ n: A.length, got: A.filter((e) => e.got > 0).length, gotN: A.reduce((a, e) => a + e.got, 0), gotSev: +A.reduce((a, e) => a + e.gotSev, 0).toFixed(1), gave: A.filter((e) => e.gave > 0).length, gaveSev: +A.reduce((a, e) => a + e.gaveSev, 0).toFixed(1), fell: A.filter((e) => e.fell).length, lifted: A.filter((e) => e.lifted).length, swap: A.filter((e) => e.swap).length });
const walk = all.filter((e) => e.vf > V0), free = walk.filter((e) => !e.leg);
const out = { seeds: [s0, s1], all: sum(all), walk: sum(walk), walkNoLeg: sum(free), still: sum(all.filter((e) => e.vf <= V0)) };
for (const w of FW) out['walk_' + w] = sum(walk.filter((e) => e.weapon === w));
console.log(JSON.stringify(out));
