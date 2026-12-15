// (칸의 tools/sim/ 에 _diag_*.mjs 이름으로 베껴 넣고 그 칸 뿌리에서 돌림 — ./harness_m.mjs 를 그 칸 것으로 읽음)
// ai_intercept.test.mjs '판에서 쓰임' 장면을 씨앗마다 돌려 막기 굴림 · 겨눔 · 덮는 맞받기 셈을 적음 (재기만) — node tools/sim/_diag_icp.mjs seeds=1,2,3
import { newRound, AI } from './harness_m.mjs';
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
for (const seed of (arg.seeds ?? '1,2,3,8').split(',').map(Number)) {
  const G = newRound({ seed, walls: true, weapon: 'longsword', weapon2: 'longsword', AI2Class: AI, persona: { proficiency: 6 }, persona2: { proficiency: 6 } });
  while (G.t < 30 && G.player.alive && G.enemy.alive) G.step();
  let arm = 0, aim = 0, cv = 0;
  for (const a of [G.ai, G.ai2]) { arm += a.stats.icp?.arm ?? 0; aim += a.stats.icp?.aim ?? 0; cv += a.stats.icp?.cvTry ?? 0; }
  console.log(`seed ${seed} t ${G.t.toFixed(1)} arm ${arm} aim ${aim} cv ${cv}`);
  G.world.free();
}
