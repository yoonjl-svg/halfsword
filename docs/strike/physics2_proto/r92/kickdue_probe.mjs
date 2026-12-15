// kickdue_probe.mjs — (재기만 · 12/15 감사 서른일곱째 6 ①) 서 있다 파고드는 독일 긴칼: 사람 몸과 AI 몸에 걸린 도움의 힘 × 시간(N·s)을 이름별로.
//  덩이 2 의 문 aidPlainWalk 는 '곧 박찰 몸'(gait.kickDue)을 읽는데, 그 줄은 본판의 사람 전용 파고들기 조건(f.humanInput)을 비춘 것 — AI 의 파고들기는 걸음 장치의 burst 로만 보인다.
//  쓰기: node kickdue_probe.mjs <칸 뿌리> [무기=longsword] [판=16] — 세 갈래: human(사람 입력 · 스틱 앞) · aiDig(AI 표시 몸 · 스틱 앞 + 같은 스텝에 gait.deDigAi()) · aiWalk(AI 표시 몸 · 스틱 앞만)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const [root, weapon = 'longsword', N = '16'] = process.argv.slice(2);
const H = await import(pathToFileURL(join(resolve(root), 'tools/sim/harness_m.mjs')).href);
const DT = H.DT;
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const out = {};
for (const mode of ['human', 'aiDig', 'aiWalk']) {
  const acc = { firstStep: 0, stopBrake: 0, kickPush: 0, d06: 0, d12: 0, kicked: 0, falls: 0, dug: 0 };
  for (let v = 0; v < +N; v++) {
    const G = H.newRound({ walls: false, weapon, seed: 100 + v, AIClass: Dummy, gap: 3 });
    const P = G.player, E = G.enemy, g = P.gait;
    for (const { rb } of E.meshes) { const t = rb.translation(); rb.setTranslation({ x: t.x + 25, y: t.y, z: t.z }, true); }
    if (mode === 'human') P.humanInput = true; else { P.humanInput = false; P.aiControlled = true; }
    const stick = (mx, my) => { P.move.set(mx, my); P.stickX = mx; P.stickY = my; P.runReach = 0; };
    for (let i = 0; i < Math.round((2.0 + 0.11 * v) / DT); i++) { stick(0, 0); G.step(); }
    const p0 = P.bodies.pelvis.translation(), fw = P.forward(), o = { x: p0.x, z: p0.z }, f = { x: fw.x, z: fw.z };
    let kicked = false, fell = false, dug = null;
    for (let i = 0; i < Math.round(2.0 / DT); i++) {
      const t = i * DT;
      if (t < 1.2) stick(0, 1); else stick(0, 0);
      if (mode === 'aiDig' && i === 0) dug = g.deDigAi?.() ?? null;
      G.step();
      const r = P.aidRec ?? {};
      for (const k of ['firstStep', 'stopBrake', 'kickPush']) if (r[k]) acc[k] += Math.hypot(r[k].fx || 0, r[k].fz || 0) * DT;
      if (g.fastK > 1 && g.kickStep) kicked = true;
      if (P.state !== 'stand') fell = true;
      const pp = P.bodies.pelvis.translation(), d = (pp.x - o.x) * f.x + (pp.z - o.z) * f.z;
      if (Math.abs(t + DT - 0.6) < DT / 2) acc.d06 += d; if (Math.abs(t + DT - 1.2) < DT / 2) acc.d12 += d;
    }
    acc.kicked += kicked ? 1 : 0; acc.falls += fell ? 1 : 0; acc.dug += dug ? 1 : 0;
    G.world.free();
  }
  const r2 = (x) => +(x / +N).toFixed(2);
  out[mode] = { n: +N, firstStepNs: r2(acc.firstStep), stopBrakeNs: r2(acc.stopBrake), kickPushNs: r2(acc.kickPush), d06: r2(acc.d06), d12: r2(acc.d12), kicked: acc.kicked, dug: acc.dug, falls: acc.falls };
}
console.log(JSON.stringify({ root: root.split('/').pop(), weapon, ...out }));
