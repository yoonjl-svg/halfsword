// duel_tally_w.mjs — r68/duel_tally.mjs 에 무기 돌림 칸을 둠(환경 변수 FW · 기본 = 일본 칼 하나 + 다른 유파 칼 하나씩 번갈아). AI 대 AI 싸움(벽 · 30 s · 같은 씨앗)에서 판마다 두 몸의 무기 · 누가 죽었나 · 넘어짐 · 상처 (읽기만)
//  [FW=무기,무기,…] node duel_tally_w.mjs <칸> <첫 씨앗> <끝 씨앗>     → 판마다 JSON 한 줄
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const root = resolve(process.argv[2]); const s0 = +process.argv[3], s1 = +process.argv[4];
const H = await import(pathToFileURL(join(root, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, FW = (process.env.FW ?? 'uchigatana,longsword,kusanagi,rapier,muramasa,zweihander').split(',');
for (let seed = s0; seed <= s1; seed++) {
  const wP = FW[(seed - 1) % FW.length], wE = FW[seed % FW.length];
  const G = H.newRound({ walls: true, seed, weapon: wP, weapon2: wE, AI2Class: H.AI });
  const P = G.player, E = G.enemy;
  const w = { P: 0, E: 0 }, sev = { P: 0, E: 0 }; // 받은 상처 수 · 세기 합 (무딘 것 빼고)
  G.onWound = (att, vic, r) => { if (r && r.type !== 'blunt' && (r.severity || 0) > 0) { w[vic.name]++; sev[vic.name] += r.severity; } };
  const downs = { P: 0, E: 0 }, tDead = { P: null, E: null }; const prev = new Map();
  for (let i = 0; i < 30 / DT; i++) {
    G.step();
    for (const f of [P, E]) {
      if (prev.get(f) === 'stand' && (f.state === 'down' || f.state === 'getup')) downs[f.name]++;
      prev.set(f, f.state);
      if (tDead[f.name] == null && f.state === 'dead') tDead[f.name] = +G.t.toFixed(2);
    }
  }
  console.log(JSON.stringify({ seed, wP, wE, deadP: tDead.P != null, deadE: tDead.E != null, tP: tDead.P, tE: tDead.E, downsP: downs.P, downsE: downs.E, woundsP: w.P, woundsE: w.E, sevP: +sev.P.toFixed(2), sevE: +sev.E.toFixed(2) }));
  try { G.world.free(); } catch { /* */ }
}
