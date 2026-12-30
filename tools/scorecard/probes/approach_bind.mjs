// approach_bind.mjs — (재기만 · 12/16) 두 몸이 칼을 낮게 든 채 마주 걸어 들어갈 때 0.7 m 안에 드는지: stamina_clinch.test.mjs '실물리' 장면의 다가가는 구간을 씨앗 · 거리를 바꿔 돌림.
//  node approach_bind.mjs <칸 뿌리> [씨앗 처음-끝=1-16] [gap m=1.6 또는 처음:끝:칸] [무기=longsword] [둘째 몸 늦게 누름 s=0] [human = 첫 몸을 사람 입력 몸으로]  → 판마다 0.7 m 에 든 때(누른 뒤 s · 9 s 안에 못 들면 없음) · 가장 가까운 거리 m, 끝에 JSON 한 줄
//   (씨앗은 이 장면을 거의 안 바꿈 — AI 를 끈 두 몸이라. 출발 거리를 바꿔야 걸음 박자가 달라짐)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2]);
const [s0, s1] = String(process.argv[3] ?? '1-16').split('-').map(Number), weapon = process.argv[5] ?? 'longsword';
const gs = String(process.argv[4] ?? '1.6').split(':').map(Number), gaps = []; if (gs.length === 3) for (let x = gs[0]; x <= gs[1] + 1e-9; x += gs[2]) gaps.push(+x.toFixed(3)); else gaps.push(gs[0]);
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const { newRound, DT } = H;
const HUMAN = process.argv[7] === 'human', digs = [];
const LAG = +(process.argv[6] ?? 0); // 둘째 몸이 스틱을 늦게 누르는 s (0 = 같은 때 — 본판에서 두 몸이 거울처럼 같은 박자로 걷는 특별한 경우)
const out = [];
for (const gap of gaps) for (let seed = s0; seed <= s1; seed++) {
  const g = newRound({ weapon, seed, gap, sameLook: true });
  const fs = [g.player, g.enemy]; g.ai.update = () => {};
  fs[0].canShove = true; fs[1].canShove = false;
  if (HUMAN) { fs[0].humanInput = true; fs[0].skill.autoGuard = true; fs[0].skill.corr = H.CONFIG.SKILL.corr; } // 첫 몸을 사람 입력 몸으로(독일 긴칼이면 선 채 앞으로 누를 때 파고들기가 걸림)
  let tIn = null, dMin = 9, stuck = 0;
  g.before = (t) => { fs.forEach((f, fi) => { const v = t < 2 + (fi === 1 ? LAG : 0) ? 0 : 1; f.move.set(0, v); f.stickX = 0; f.stickY = v; const off = f.handOffset, dx = 0.18 - off.x, dy = -0.28 - off.y; const k = Math.min(1, DT / Math.max(Math.hypot(dx, dy), 1e-9)); off.x += dx * k; off.y += dy * k; }); };
  for (let i = 0; i < 120 * 9 && fs.every((f) => f.alive) && tIn == null; i++) {
    g.step(); const d = fs[0].foeDistance(); dMin = Math.min(dMin, d);
    if (g.t > 2 && d < 0.7) tIn = +(g.t - 2).toFixed(2);
    if (g.t > 3 && d > 1.0) stuck += DT;
  }
  digs.push(fs[0].gait?.digs ?? 0);
  out.push({ seed, gap, tIn, dMin: +dMin.toFixed(2), down: fs.some((f) => f.state !== 'stand') ? 1 : 0 });
  g.world.free?.();
}
const inN = out.filter((r) => r.tIn != null);
const srt = inN.map((r) => r.tIn).sort((a, b) => a - b);
console.log(JSON.stringify({ lag: LAG, human: HUMAN, digs: digs.reduce((a, b) => a + b, 0), gaps: gaps.length > 1 ? `${gaps[0]}~${gaps[gaps.length - 1]}` : gaps[0], weapon, n: out.length, reached: inN.length, tInMean: inN.length ? +(inN.reduce((a, r) => a + r.tIn, 0) / inN.length).toFixed(2) : null, tInMed: srt.length ? srt[srt.length >> 1] : null, tInMax: srt.length ? srt[srt.length - 1] : null, over2s: inN.filter((r) => r.tIn > 2).length, notReached: out.filter((r) => r.tIn == null).map((r) => `${r.gap}:${r.dMin}`).join(' '), rows: out.map((r) => [r.gap, r.tIn]) }));
