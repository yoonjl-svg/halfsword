// hit_off_probe.mjs — (재기만 · 12/26) 실제 싸움(표준 묶음과 같은 무기 돌림 · AI 끼리 · 30 s)에서 상처를 입은 뒤 달아남 제동의 '맞으면 꺼짐'이 걸리는지 · 맞은 뒤 1 s 안에 그 몸에 제동이 켜지는지 셈
//  node hit_off_probe.mjs <칸 뿌리> <첫 씨> <끝 씨>  → JSON 한 줄 (상처 꼴 stab · cut · blunt 마다: n 상처 · off 0.1 s 안에 꺼짐이 걸림 · br 1 s 안에 제동이 켜짐 · jolt 0.1 s 안 한 스텝 튐의 가운데 · 90 %)
const [root, s0, s1] = process.argv.slice(2);
const { newRound, DT, AI } = await import(`${root}/tools/sim/harness_m.mjs`);
const FW = ['longsword', 'rapier', 'zweihander'], T = {}; let steps = 0, brk = 0, brkHit = 0;
for (let seed = +s0; seed <= +s1; seed++) {
  const g = newRound({ walls: true, seed, weapon: FW[(seed - 1) % 3], weapon2: FW[seed % 3], AI2Class: AI });
  const F = [g.player, g.enemy], ev = [[], []], last = F.map(() => null), hurt = [-9, -9];
  const w0 = g.combat.hooks.onWound;
  g.combat.hooks.onWound = (a, v, r, pt, pr, ...x) => { const i = F.indexOf(v); if (i >= 0) { ev[i].push({ t: g.t, kind: r.kind ?? r.type ?? pr?.kind ?? '?', off: false, br: false, j: 0 }); hurt[i] = g.t; } return w0?.(a, v, r, pt, pr, ...x); };
  for (let s = 0; s < Math.round(30 / DT); s++) {
    g.step();
    F.forEach((f, i) => {
      const c = f.bodies.chest.linvel(), q = last[i] ? Math.hypot(c.x - last[i].x, c.z - last[i].z) : 0; last[i] = { x: c.x, z: c.z };
      const on = !!f.aidRec?.fleeBrake?.on; steps++; if (on) { brk++; if (g.t - hurt[i] < 1) brkHit++; }
      for (const e of ev[i]) { const d = g.t - e.t; if (d < 0.1) { if (f.aidFleeOff > 0) e.off = true; if (q > e.j) e.j = q; } if (d < 1 && on) e.br = true; }
    });
  }
  for (const L of ev) for (const e of L) { const o = (T[e.kind] ||= { n: 0, off: 0, br: 0, j: [] }); o.n++; o.off += e.off; o.br += e.br; o.j.push(+e.j.toFixed(3)); }
  g.world.free();
}
console.log(JSON.stringify({ fights: +s1 - +s0 + 1, steps, brk, brkHit, T }));
