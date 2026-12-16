// (재기만) stamina_clinch 실물리 장면의 다가가는 구간 — 두 몸의 앞 빠르기 · 다리 목표 · 걸음 상태
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const { newRound, DT } = H;
const g = newRound({ weapon: 'longsword', seed: 7, gap: +(process.argv[3] ?? 1.6), sameLook: true });
const fs = [g.player, g.enemy]; g.ai.update = () => {};
fs[0].canShove = true; fs[1].canShove = false;
g.before = t => { fs.forEach((f) => { const v = t < 2 ? 0 : 1; f.move.set(0, v); f.stickX = 0; f.stickY = v; const off = f.handOffset, dx = 0.18 - off.x, dy = -0.28 - off.y; const k = Math.min(1, DT / Math.max(Math.hypot(dx, dy), 1e-9)); off.x += dx * k; off.y += dy * k; }); };
const r2 = (x) => (x == null ? '-' : x.toFixed(2));
for (let i = 0; i < 120 * 5; i++) {
  g.step();
  if (i % 12 === 0 && g.t > 1.95) {
    const row = [g.t.toFixed(2), 'd', fs[0].foeDistance().toFixed(2)];
    for (const f of fs) { const fw = f.forward(), v = f.bodies.pelvis.linvel(), w = f.legIntent?.want, c = f.cmdVel, G = f.gait, r = f.aidRec ?? {};
      row.push('|', 'v', r2(v.x * fw.x + v.z * fw.z), 'want', r2(w ? w.x * fw.x + w.z * fw.z : null), 'cmd', r2(c ? c.x * fw.x + c.z * fw.z : null), 'fastK', r2(G.fastK), G.burst ? 'burst' : '', G.kickDue ? 'due' : '', G.req ? 'req' : '', f.barge ? 'barge:' + f.barge.phase : '', (G.legs.F.stance ? 'F' : '-') + (G.legs.B.stance ? 'B' : '-'), 'go', r.firstStep?.on ? Math.round(Math.hypot(r.firstStep.fx, r.firstStep.fz)) : 0, f.skill?.swinging ? 'sw' : '', f.skill?.parry ? 'parry' : '', f.clash ? 'clash' : ''); }
    console.log(row.join(' '));
  }
}
