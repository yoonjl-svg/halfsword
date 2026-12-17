// 칼 씨름 장면 훑기(사이 6 × 씨 2 × 길이 2 = 24) — 칸의 tools/sim/ 에 복사해 그 칸에서 돌림: node tools/sim/ring_scan.mjs
import { ringRun } from './de_ring_feel.mjs';
const out = [];
for (const gap of [0.75, 0.8, 0.85, 0.9, 0.95, 1.0]) for (const seed of [4, 5]) for (const dur of [1.4, 1.8]) {
  let r = null; try { r = ringRun({ ring: 1, gap, seed, dur, again: true }); } catch (e) { r = { err: String(e.message).slice(0, 40) }; }
  out.push({ gap, seed, dur, ring: r.tRing != null, again: !!(r.again && r.again.shoves >= 1), hold0: r.again ? r.again.hold === 0 : null, hit: r.again ? !!r.again.ringHit : null, err: r.err });
}
const n = out.length, k = (f) => out.filter(f).length;
console.log(`장면 ${n} · 칼 씨름이 남 ${k((r) => r.ring)} · 그 뒤 새 밀치기 ${k((r) => r.again)} · 무너진 동안 남 ${k((r) => r.hit)} · 시험 넷이 다 섬 ${k((r) => r.ring && r.again && r.hold0 && r.hit)}`);
console.log(out.filter((r) => r.dur === 1.4 && r.seed === 4).map((r) => `${r.gap}:${r.ring ? 'O' : 'x'}${r.again ? 'O' : 'x'}${r.hit ? 'O' : 'x'}`).join(' '));
