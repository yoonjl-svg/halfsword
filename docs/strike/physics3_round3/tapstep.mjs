// 탭 · 베기 한 번: 서서(4 s) / 걸어 들어가며(스틱 앞, 그 거리에서 탭) — 몸 나감 · 가장 가까워진 거리 · 닿음 · 판정 · 심각도 · 넘어짐
import { pathToFileURL } from 'node:url'; const root = process.argv[2];
const { newRound, DT, CONFIG } = await import(pathToFileURL(root + '/tools/sim/harness_m.mjs').href); const { allNodeIds, kitFromNodes } = await import(pathToFileURL(root + '/src/skill_tree_data.js').href);
CONFIG.ARENA.startHold = 0; const K = CONFIG.TIME.k;
for (const [s, w] of [['german', 'longsword'], ['italian', 'rapier'], ['iberian', 'zweihander'], ['japanese', 'uchigatana'], ['chinese', 'hwando']]) for (const mode of ['섬', '걸음']) {
  const o = [];
  for (const at of [1.2, 1.5, 1.8, 2.1]) { let go = 0, near = 0, hit = 0, sev = 0, fell = 0, N = 6;
    for (let i = 0; i < N; i++) {
      const g0 = mode === '섬' ? at + 0.01 * i : at + 1 + 0.01 * i;
      const G = newRound({ weapon: w, weapon2: 'longsword', seed: 1 + i, gap: g0, walls: false, kit: kitFromNodes(s, allNodeIds(s)), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
      const P = G.player, E = G.enemy; G.ai.update = () => E.move.set(0, 0); P.skill.autoGuard = true; let on = false, h = false, sv = 0;
      const C = G.combat, st = C.strike.bind(C); C.strike = (pr, pt, ps) => { const r = st(pr, pt, ps); if (on && pr.w.fighter === P && pr.v.fighter === E && r) { h = true; sv += r.severity ?? 0; } return r; };
      if (mode === '섬') for (let t = 0; t < 4 * K; t += DT) { P.move.set(0, 0); G.step(); }
      else for (let t = 0; t < 5 * K && P.foeDistance() > at; t += DT) { P.move.set(0, 1); G.step(); }
      const a = { ...P.bodies.pelvis.translation() }; let m = 9; on = true; P.skill.thrust();
      for (let t = 0; t < 1.6 * K; t += DT) { P.move.set(0, 0); G.step(); m = Math.min(m, P.foeDistance()); if (P.state !== 'stand') { fell++; break; } }
      const b = P.bodies.pelvis.translation(); go += Math.hypot(b.x - a.x, b.z - a.z); near += m; hit += h; sev += sv; G.world.free();
    }
    o.push(`${at}: 나감 ${(100 * go / N).toFixed(0)} cm · 최근접 ${(near / N).toFixed(2)} · 맞음 ${hit}/${N} · 상처 ${(sev / N).toFixed(1)}${fell ? ' · 넘어짐 ' + fell : ''}`);
  }
  console.log(s.padEnd(9), mode, '|', o.join(' | '));
}
