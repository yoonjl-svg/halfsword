// AI 가 채찍을 든 판(시험 셋째 판 · 씨앗 13 과 다른 씨앗)에서 채찍 쪽이 낸 상처와 꿇음 굴림 — node whip.mjs <뿌리>
const root = process.argv[2];
const { newRound, DT, AI, CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const { WHIP_KNEEL } = await import(`${root}/src/config.js`);
class Quiet { update() {} }
CONFIG.ARENA.startHold = 0; WHIP_KNEEL.p = 1;
for (const seed of [13, 14, 15, 16, 17, 18]) {
  const g = newRound({ weapon: 'druid_whip', weapon2: 'longsword', seed, gap: 1.5, AIClass: Quiet, AI2Class: AI });
  const f = g.player, e = g.enemy; let kneeled = false;
  for (let i = 0; i < 4 * 1.8 / DT; i++) { g.step(); if (e.state === 'getup') kneeled = true; }
  const ws = g.wounds.filter((x) => x.att === f).map((x) => `${x.t.toFixed(2)}:${x.zone}:${x.type}:${x.part ?? x.src ?? x.kind ?? ''}:${Math.round(x.energy ?? 0)}`);
  const log = (g.combat.whipKneelLog ?? []).map((x) => `${x.t}:att${x.att}:${x.part}:획${x.stroke}:${x.hit ? '꿇림' : '안'}`);
  console.log(`씨앗 ${seed}: 채찍 쪽 상처 ${ws.length} [${ws.join(' ')}] · 굴림 ${log.length} [${log.join(' ')}] · 꿇음 ${kneeled} · f.index ${f.index} · 상대 상태 ${e.state} · 내 상태 ${f.state}`);
  g.world.free();
}
