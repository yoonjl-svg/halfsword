// 3 바퀴: 가만히 선 몸이 발을 얼마나 고쳐 딛나.  SCORE_ROOT=<몸> [FORM=…] node idle.mjs [초=10] [자세히=유파]
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
const root = resolve(process.env.SCORE_ROOT ?? '.'), u = (p) => pathToFileURL(join(root, p)).href, T = +(process.argv[2] ?? 10), SHOW = process.argv[3];
const { newRound, DT, CONFIG } = await import(u('tools/sim/harness_m.mjs')), { allNodeIds, kitFromNodes } = await import(u('src/skill_tree_data.js'));
if (process.env.FORM) await (await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), 'forms.mjs')).href)).install(root, process.env.FORM);
CONFIG.ARENA.startHold = 0; const K = CONFIG.TIME.k;
for (const [s, w] of [['german', 'longsword'], ['italian', 'rapier'], ['iberian', 'zweihander'], ['japanese', 'uchigatana'], ['japanese', 'monohoshizao'], ['chinese', 'hwando']]) {
  const A = [];
  for (const seed of [1, 2, 3]) {
    const G = newRound({ weapon: w, weapon2: 'longsword', seed, gap: 2.4, walls: false, kit: kitFromNodes(s, allNodeIds(s)), onFighter(f) { if (f.index === 0) f.humanInput = true; } });
    G.ai.update = () => G.enemy.move.set(0, 0); const P = G.player, ev = []; let up = { F: false, B: false }, sp = [], calm = 0, N = 0, d0 = null;
    for (let i = 0; i * DT < T * K; i++) {
      P.move.set(0, 0); G.step(); const t = (i * DT) / K, L = P.gait.legs; d0 ??= P.foeDistance(); if (!('stance' in L.F)) continue;
      for (const k of ['F', 'B']) { const a = !L[k].stance; if (a && !up[k]) ev.push([t, k, L[k].kind]); up[k] = a; }
      const p = P.com, e = G.enemy.bodies.pelvis.translation(), l = Math.hypot(e.x - p.x, e.z - p.z), f = (k) => (((L[k].pinC.x - p.x) * (e.x - p.x) + (L[k].pinC.z - p.z) * (e.z - p.z)) / l) * 100;
      if (t > 3) { N++; sp.push(Math.abs(f('F') - f('B'))); if (L.F.stance && L.B.stance) calm++; }
      if (SHOW === s && seed === 1 && i % Math.round(0.2 * K / DT) === 0 && t < 8) console.log(`   ${t.toFixed(1)} 앞${L.F.stance ? '딛' : '뜸 ' + L.F.kind} ${f('F').toFixed(0)} 뒤${L.B.stance ? '딛' : '뜸 ' + L.B.kind} ${f('B').toFixed(0)} 무게중심 속도 ${(((P.comVel?.x ?? P.bodies.pelvis.linvel().x) * (e.x - p.x) + (P.comVel?.z ?? P.bodies.pelvis.linvel().z) * (e.z - p.z)) / l).toFixed(2)} 사이 ${P.foeDistance().toFixed(2)}`);
    }
    sp.sort((a, b) => a - b); const late = ev.filter((x) => x[0] > 3), kn = {}; for (const x of late) kn[x[2]] = (kn[x[2]] ?? 0) + 1;
    A.push(`${late.length}걸음(${Object.entries(kn).map(([a, b]) => `${a} ${b}`).join(' ')}) 벌림 ${sp[Math.floor(sp.length * 0.1)].toFixed(0)}·${sp[sp.length >> 1].toFixed(0)}·${sp[Math.floor(sp.length * 0.9)].toFixed(0)}cm 두발 ${((100 * calm) / N).toFixed(0)}% 밀림 ${((P.foeDistance() - d0) * 100).toFixed(0)}cm`); G.world.free();
  }
  console.log(`${s}:${w} 자세 ${CONFIG ? '' : ''}`, A.join(' | '));
}
