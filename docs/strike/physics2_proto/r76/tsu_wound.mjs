// tsu_wound.mjs — 제비 베기 견줌 판: 걸어 들어가는 몸이 받는 상처 · 몸 상태 (재기만): node tsu_wound.mjs <뿌리> [끝 s]
const root = process.argv[2], dur = +(process.argv[3] ?? 13);
const M = await import(`${root}/tools/sim/schielhau_strike.mjs`);
let hooked = false, n = 0;
M.tsubameRun(1, { immortal: true, dur, ghostDown: true, onStep: (G) => {
  const P = G.player, D = G.enemy;
  if (!hooked) {
    hooked = true;
    const ow = G.combat.hooks.onWound;
    G.combat.hooks.onWound = (att, vic, r, ...rest) => { ow?.(att, vic, r, ...rest); console.log(`  ${G.t.toFixed(2)} s 상처: ${att === P ? '내가' : '상대가'} → ${vic === P ? '나' : '상대'} · ${r.type} · ${r.energy?.toFixed(1)} J · 심각도 ${(r.severity ?? 0).toFixed(3)} · 곳 ${r.zone ?? '?'} / ${rest[1]?.v?.part ?? rest[0]?.part ?? '?'} · 거리 ${P.foeDistance().toFixed(2)}`); };
    const oc = G.combat.hooks.onClash;
    G.combat.hooks.onClash = (...a) => { oc?.(...a); console.log(`  ${G.t.toFixed(2)} s 칼 부딪힘 · 거리 ${P.foeDistance().toFixed(2)}`); };
  }
  if (n++ % 120 === 0 && G.t > 8.9) console.log(`${G.t.toFixed(1)} s: 거리 ${P.foeDistance().toFixed(2)} · 꼴 ${P.state} · 아픔 ${(P.pain ?? P.hurt ?? 0).toFixed?.(2) ?? '?'} · 피 ${(P.blood ?? 0).toFixed?.(2) ?? '?'} · 다리 상처 ${JSON.stringify(P.legHurt ?? P.wounds?.length ?? null)} · 비틀 ${P.stagger?.toFixed?.(2) ?? P.stun ?? '?'}`);
} });
