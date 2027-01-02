// 3 바퀴: 베기 한 번이 '닿는가'와 '제대로 맞는가(판정)'를 벤 순간의 실제 가슴 사이 거리 칸마다.  node cutland.mjs <몸의 폴더> [섬|걸음] [첫 씨앗 1] [씨앗 수 6] — 사람 손 베기(패드 3.6 ~ 5 m/s 일곱 · 놓는 거리는 잘게 — 선 장면은 씨앗을 타지 않아 씨앗으로는 획이 안 늘어남) · 상대는 서 있음(AI 끔)
import { pathToFileURL } from 'node:url';
const root = process.argv[2], mode = process.argv[3] ?? '섬', s0 = +(process.argv[4] ?? 1), NS = +(process.argv[5] ?? 6), u = (p) => pathToFileURL(root + p).href;
const { newRound, DT, CONFIG } = await import(u('/tools/sim/harness_m.mjs')), { allNodeIds, kitFromNodes } = await import(u('/src/skill_tree_data.js')), { TECH_BY_NAME } = await import(u('/src/ai_techniques.js'));
CONFIG.ARENA.startHold = 0; const K = CONFIG.TIME.k, FR = 1 / 60, T = TECH_BY_NAME.zornhau, B = [1.2, 1.4, 1.6, 1.8, 2.0, 2.2];
let tot = [0, 0, 0, 0, 0, 0];
for (const [s, w] of [['german', 'longsword'], ['italian', 'rapier'], ['iberian', 'zweihander'], ['japanese', 'uchigatana'], ['chinese', 'hwando']]) {
  const R = [];
  for (let at = 1.2; at < 2.35; at += 0.1) for (let i = 0; i < NS; i++) {
    const v = [3.6, 4.25, 5, 3.9, 4.6, 4.1, 4.8][i % 7], G = newRound({ weapon: w, weapon2: 'longsword', seed: s0 + i, gap: mode === '섬' ? at - 0.15 + (0.1 * i) / NS : at + 1.1 + (0.12 * i) / NS, walls: false, kit: kitFromNodes(s, allNodeIds(s)), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
    const P = G.player, E = G.enemy; G.ai.update = () => E.move.set(0, 0); P.skill.autoGuard = true; let on = false, touch = false, hit = false, sev = 0;
    const C = G.combat, st = C.strike.bind(C); C.strike = (pr, pt, ps) => { const r = st(pr, pt, ps); if (on && pr.w.fighter === P && pr.v.fighter === E) { touch = true; if (r) { hit = true; sev += r.severity ?? 0; } } return r; };
    const fwd = mode === '섬' ? 0 : 1;
    if (!fwd) for (let t = 0; t < 4 * K; t += DT) { P.move.set(0, 0); G.step(); } else for (let t = 0; t < 6 * K && P.foeDistance() > at; t += DT) { P.move.set(0, 1); G.step(); }
    const q = []; let fx = P.handOffset.x, fy = P.handOffset.y; const to = (p, sp, k) => { for (let n = 0; n < 400; n++) { const dx = p[0] - fx, dy = p[1] - fy, d = Math.hypot(dx, dy); if (d < 1e-6) break; const m = Math.min(d, sp * FR); fx += dx / d * m; fy += dy / d * m; q.push([dx / d * m, dy / d * m, k]); } };
    to(T.from, 1.6, 0); for (const p of T.path) to(p, v, 1);
    const d0 = P.foeDistance(), a = { ...P.bodies.pelvis.translation() }; let d1 = null, t1 = 0, next = G.t, fell = 0; on = true;
    for (let t = 0; t < 2.2 * K; t += DT) { if (G.t >= next - 1e-9) { next += FR * K; const f = q.shift(); if (f) { if (f[2] && d1 == null) d1 = P.foeDistance(); P.handOffset.x += f[0]; P.handOffset.y += f[1]; P.handHeld = true; P.inputActive = true; } else { P.handHeld = false; P.inputActive = false; if (!t1) t1 = t; } } P.move.set(0, q.length ? fwd : 0); G.step(); if (t1 && t - t1 > 0.8 * K) break; if (P.state !== 'stand') { fell = 1; break; } }
    const b = P.bodies.pelvis.translation(); R.push({ d: d1 ?? d0, touch, hit, sev, go: Math.hypot(b.x - a.x, b.z - a.z), fell }); G.world.free();
  }
  const cell = B.map((b, k) => { const c = R.filter((r) => r.d >= b && r.d < b + 0.2); tot[k] += 0; return c.length ? `${Math.round(100 * c.filter((r) => r.touch).length / c.length)}·${Math.round(100 * c.filter((r) => r.hit).length / c.length)} (${c.length})` : '–'; });
  const A = R.filter((r) => r.d >= 1.4 && r.d < 2.2), m = (k) => A.reduce((x, r) => x + +r[k], 0) / A.length;
  console.log(`| ${s} ${mode} | ${cell.join(' | ')} | ${Math.round(100 * m('touch'))} · ${Math.round(100 * m('hit'))} (${A.length}) | ${m('sev').toFixed(2)} | ${Math.round(100 * m('go'))} cm | ${R.reduce((x, r) => x + r.fell, 0)} |`);
}
