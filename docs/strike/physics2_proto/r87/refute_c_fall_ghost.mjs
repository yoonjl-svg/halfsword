// mord_chain.mjs — close_fight_hold.mjs 에 '누르기 → 창 → 비기(죽음의 일격)' 사슬의 끊기는 곳 세기를 더함 (재기만 · 감사 12/13 차례 4). 바탕: AI 끼리 실제 싸움에서 '붙은 거리'를 잰다: node close_fight.mjs <뿌리> <무기> <상대 무기> <씨앗 처음> <씨앗 끝> [초=40]  — 환경 변수 HOLD=<초> 이면 AI 의 앞으로 밀기를 적어도 그만큼 이어 가게 함(r78/hold_ai.mjs · 임시)
import { holdForward } from '/home/user/halfsword/docs/strike/physics2_proto/r78/hold_ai.mjs';
//  환경 변수 GAITOV=이름=값,이름=값 이면 GAIT 값을 이 판에서만 바꿈(임시 · 몸 · 조종 쪽 후보를 같은 잣대로 재려는 것)
//  환경 변수 P5=1 이면 두 AI 를 독일 숙련 5 로(폼멜 찍기를 쓰는 몸).
//  판마다: 가슴 사이 0.8 m 안에 머문 시간 · 붙은 동안(0.8 안으로 든 때부터 나갈 때까지)의 수와 길이 · 그동안 두 몸이 서로를 잇는 줄에 수직(옆)으로 옮겨진 거리 ·
//  밀치기(barge) 걸음 · 누르기가 시작된 수와 누른 시간 · 누르기 1.5 s(SECRET.mordPress)를 채운 수 · 비기(폼멜 찍기 — 독일)를 낸 수와 칼자루로 머리 · 목을 맞힌 수 · 넘어짐
const MIX = !!process.env.MIX, FW = ['longsword', 'rapier', 'zweihander'];
const [root, w1, w2, s0, s1, secs = MIX ? '30' : '40'] = process.argv.slice(2);
//  환경 변수 COVER=<글> 이면(r83 · 감사 12/15 스물셋째) 감싸개를 '까닭 하나씩만 덮는' 꼴로(r83/hold_why.mjs — all = hold_ai.mjs 와 같음 · none = 세기만) + AI 발 뜻에 '어느 줄이 적었나' 꼬리표(r83/why_loader.mjs — 게임 파일은 그대로)
const COVER = process.env.COVER ?? null; let holdWhy = null; const WHY = { steps: 0, win: 0, starts: 0, held: 0, by: {} };
if (COVER != null) { const { register } = await import('node:module'); register('/home/user/halfsword/docs/strike/physics2_proto/r83/why_loader.mjs', import.meta.url); ({ holdWhy } = await import('/home/user/halfsword/docs/strike/physics2_proto/r83/hold_why.mjs')); }
const { newRound, DT, AI, CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
const gaitOv = {}; if (process.env.GAITOV) { const { GAIT } = await import(`${root}/src/config.js`); for (const kv of process.env.GAITOV.split(',')) { const [k, v] = kv.split('='); if (!(k in GAIT)) throw new Error(`GAIT.${k} 없음`); GAIT[k] = +v; gaitOv[k] = +v; } }
//  넘어짐 가르기 (12/14 감사 스무째 답 3): 붙은 사이(가슴 사이 0.8 m 안) 동안 fallsIn · 붙은 사이가 끝난 뒤 1.2 s 안 fallsAfter(밀쳐져 0.8 m 밖으로 나간 뒤 쓰러지는 몫 — 재는 쪽의 가름 값) · 그 밖 fallsOut. 붙은 사이 밖의 시간 outS = simS − closeS
//  넘어짐의 뜻 (12/14 고침): 선 몸이 쓰러짐(down · getup)으로 바뀐 것만 — r68/duel_tally.mjs 와 같은 뜻. 앞 셈은 선 채 죽음(dead) · 무릎 꿇음(kneel)까지 넘어짐에 넣었음 → 따로 셈(deadStanding · kneels).
//  fallsSelf = 넘어지기 앞 1.5 s 안에 받은 상처가 없는 넘어짐(fall_context 의 '스스로'와 같은 가름) · wStab / wCut / wBlunt = 상처 꼴(자루로 친 것은 hilt 셋에 따로) · atk / atkThrust = AI 가 공격 꼴로 든 수 · 그 가운데 찌르기
//  환경 변수 MIX=1 이면 표준 묶음의 판(무기 돌림 긴칼 · 레이피어 · 츠바이핸더 · 기본 인물 — fall_context · duel_tally 와 같은 씨앗 꼴 · 무기 인자는 안 씀 · 초 기본 30)
const T = { fallsSelf: 0, fallsSelfOut: 0, kneels: 0, deadStanding: 0, wStab: 0, wCut: 0, wBlunt: 0, atk: 0, atkThrust: 0, fallsIn: 0, fallsAfter: 0, fallsOut: 0, away: 0, endFall: 0, endShove: 0, endPlain: 0, fights: 0, time: 0, closeT: 0, eps: 0, epLong: 0, lat: 0, latN: 0, bargeStep: 0, press: 0, pressT: 0, pressFull: 0, mord: 0, hiltHead: 0, hiltNeck: 0, hiltOther: 0, falls: 0, deaths: 0, shoves: 0 };
const need = CONFIG.SECRET?.mordPress ?? 1.5;
const PB = { goT: 0, cmd: 0, pel: 0, short: 0, goFarT: 0, cmdFar: 0, pelFar: 0, shortFar: 0, closing: 0, closingT: 0, bothGoT: 0, stT: 0, slip: 0, slipFast: 0, fwdT: 0, cmdFwd: 0, pelFwd: 0, cmdMax: 0, standT: 0, mass: 0 }; // (r84 close · 읽기만) 좁히는 빠르기 · 발 미끄럼

const { mordHeadReach } = await import(`${root}/src/mordschlag.js`);
const SEC = await import(`${root}/src/secret.js`);
//  사슬: 누르기가 끝난 까닭(몸 쪽 fighter.bargeEnd) · 그 누르기 길이 / 창이 열린 수 · 창이 비기 없이 닫힌 까닭(창이 열려 있던 스텝에 가장 오래 막은 것) / 붙으러 간 까닭(ai.stats.mordGo)
const CH = { pressEnd: {}, pressLen: { '<0.5': 0, '0.5-1': 0, '1-1.5': 0, '>=1.5': 0 }, wins: 0, winFired: 0, winLost: {}, go: {}, stepEnd: {} };
const LA = [-9, -9]; const R2 = (x) => +x.toFixed(2);
const bump = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
const P5 = process.env.P5 ? { proficiency: { german: 5 } } : null; // P5=1: 두 AI 모두 독일 숙련 5(비기를 쓰는 몸) — 없으면 기본 인물
for (let seed = +s0; seed <= +s1; seed++) {
  if (MIX && process.env.PAIR != null && seed % 3 !== +process.env.PAIR) continue; // 표준 묶음을 무기 짝으로 가름: 씨앗 % 3 = 1 긴칼 대 레이피어 · 2 레이피어 대 츠바이핸더 · 0 츠바이핸더 대 긴칼
  const g = MIX ? newRound({ walls: true, seed, weapon: FW[(seed - 1) % FW.length], weapon2: FW[seed % FW.length], AI2Class: AI }) : newRound({ weapon: w1, weapon2: w2, seed, walls: true, AIClass: AI, AI2Class: AI, ...(P5 ? { persona: P5, persona2: P5 } : {}) });
  if (holdWhy) holdWhy(g, +(process.env.HOLD ?? 0), COVER, WHY); else holdForward(g, +(process.env.HOLD ?? 0));
  const win = [null, null]; LA[0] = LA[1] = -9;
  const F = [g.player, g.enemy], ais = [g.ai2, g.ai];
  const chest = (f) => f.bodies.chest.translation();
  const gap = () => Math.hypot(chest(F[0]).x - chest(F[1]).x, chest(F[0]).z - chest(F[1]).z);
  let ep = null, lastEpEnd = null; const lastW = [-9, -9], prevAtk = [false, false]; const prevB = [null, null], pressRun = [0, 0], prevMord = [false, false], prevState = ['stand', 'stand'];
  g.combat.hooks.onWound = (att, vic, r, pt, pr) => { const vk = vic === F[0] ? 0 : 1; if (r && (r.severity || 0) > 0) lastW[vk] = i * DT; if (pr?.w?.part !== 'hilt' && r) { if (r.type === 'stab') T.wStab++; else if (r.type === 'blunt') T.wBlunt++; else T.wCut++; } if (pr?.w?.part === 'hilt') { if (r.zone === 'head') T.hiltHead++; else if (r.zone === 'neck') T.hiltNeck++; else T.hiltOther++; } };
  const sh0 = (F[0].shoves ?? 0) + (F[1].shoves ?? 0);
  const n = Math.round(+secs / DT);
  let i = 0;
  for (; i < n && F[0].alive && F[1].alive; i++) {
    g.step();
    const d = gap();
    if (PB._d != null && d >= 0.8 && F[0].state === 'stand' && F[1].state === 'stand') { PB.closing += PB._d - d; PB.closingT += DT; } PB._d = d;
    if (d < 0.8) {
      T.closeT += DT;
      if (!ep) { const a = chest(F[0]), b = chest(F[1]); const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d; ep = { t: 0, px: -uz, pz: ux, ux, uz, a0: { x: a.x, z: a.z }, b0: { x: b.x, z: b.z }, sh: (F[0].shoves ?? 0) + (F[1].shoves ?? 0), fell: false }; T.eps++; }
      if (F.some((f) => f.state !== 'stand')) ep.fell = true;
      ep.t += DT;
    } else if (ep) {
      const a = chest(F[0]), b = chest(F[1]);
      T.lat += Math.abs((a.x - ep.a0.x) * ep.px + (a.z - ep.a0.z) * ep.pz) + Math.abs((b.x - ep.b0.x) * ep.px + (b.z - ep.b0.z) * ep.pz); T.latN += 2;
      if (ep.t >= need) T.epLong++;
      // 서로를 잇는 줄을 따라 물러난 거리(두 몸 합 — 0.8 밖으로 나가게 한 몫) · 끝난 까닭: 그동안 넘어짐 / 밀침이 남 / 그냥 벌어짐
      T.away += -((a.x - ep.a0.x) * ep.ux + (a.z - ep.a0.z) * ep.uz) + ((b.x - ep.b0.x) * ep.ux + (b.z - ep.b0.z) * ep.uz);
      if (ep.fell || F.some((f) => f.state !== 'stand')) T.endFall++; else if ((F[0].shoves ?? 0) + (F[1].shoves ?? 0) > ep.sh) T.endShove++; else T.endPlain++;
      ep = null; lastEpEnd = i * DT;
    }
    F.forEach((f, k) => {
      if (f.state === 'stand' && f.cmdVel) { // (r84 close · 읽기만)
        PB.standT += DT; const o = F[1 - k], a = chest(f), b = chest(o), dd = Math.hypot(b.x - a.x, b.z - a.z) || 1e-9, ux = (b.x - a.x) / dd, uz = (b.z - a.z) / dd, c = f.cmdVel, v = f.bodies.pelvis.linvel();
        const lv = f.gait ? (f.gait.runV ?? f.gait.legV()) : 9; const ct = c.x * ux + c.z * uz, vt = v.x * ux + v.z * uz; if (Math.hypot(c.x, c.z) > PB.cmdMax) PB.cmdMax = Math.hypot(c.x, c.z);
        if (ct > 0.2) { PB.goT += DT; PB.cmd += ct * DT; PB.cmdCap = (PB.cmdCap ?? 0) + Math.min(ct, lv) * DT; PB.shortCap = (PB.shortCap ?? 0) + Math.max(0, Math.min(ct, lv) - vt) * DT; if (ct > lv) PB.overT = (PB.overT ?? 0) + DT; PB.pel += vt * DT; PB.short += Math.max(0, ct - vt) * DT; if (dd >= 0.8) { PB.goFarT += DT; PB.cmdFar += ct * DT; PB.pelFar += vt * DT; PB.shortFar += Math.max(0, ct - vt) * DT; } }
        const hx = Math.cos(f.heading), hz = -Math.sin(f.heading), cf = c.x * hx + c.z * hz; if (cf > 0.05) { PB.fwdT += DT; PB.cmdFwd += cf * DT; PB.pelFwd += (v.x * hx + v.z * hz) * DT; }
        { const A = CONFIG.AID, Lq = f.gait?.legs; if ((A?.walkPush > 0 || process.env.GHOST) && !(f.sitTime > 0) && Lq && (Lq.F.stance || Lq.B.stance)) { const goal = Math.min(cf, lv); if (goal > A.walkPushMin) { const Fa = Math.min(A.walkPush || 80, A.kWalkPush * (goal - (v.x * hx + v.z * hz))); if (Fa > 0) { LA[k] = i * DT; if (ais[k]?.mode === 'attack') PB.aidAtkT = (PB.aidAtkT ?? 0) + DT; if (ais[k]?.mode === 'attack') PB.aidAtkNs = (PB.aidAtkNs ?? 0) + Fa * DT; PB.aidT = (PB.aidT ?? 0) + DT; PB.aidNs = (PB.aidNs ?? 0) + Fa * DT; if (Fa >= A.walkPush) PB.aidSatT = (PB.aidSatT ?? 0) + DT; if (dd < 0.8) { PB.aidCloseT = (PB.aidCloseT ?? 0) + DT; PB.aidCloseNs = (PB.aidCloseNs ?? 0) + Fa * DT; } } } } } // 같은 식으로 다시 셈한 걷는 밀기(심판 값이 아님 — 스텝 뒤 속도로 읽은 어림)
        const Lg = f.gait?.legs; if (Lg) for (const l of [Lg.F, Lg.B]) if (l.stance) { const fv = f.bodies[l.foot].linvel(), sp = Math.hypot(fv.x, fv.z); PB.stT += DT; PB.slip += sp * DT; if (sp > 0.1) PB.slipFast += DT; }
      }
      const ph = f.barge?.phase ?? null;
      if (ph === 'step' && prevB[k] !== 'step') T.bargeStep++;
      if (ph === 'press') { if (prevB[k] !== 'press') { T.press++; pressRun[k] = 0; } pressRun[k] += DT; T.pressT += DT; if (pressRun[k] >= need && pressRun[k] - DT < need) T.pressFull++; }
      if (prevB[k] === 'press' && ph !== 'press') { bump(CH.pressEnd, ph === 'step' ? 'restep' : f.bargeEnd ?? '?'); const L = pressRun[k]; bump(CH.pressLen, L < 0.5 ? '<0.5' : L < 1 ? '0.5-1' : L < need ? '1-1.5' : '>=1.5'); }
      if (prevB[k] === 'step' && ph === null) bump(CH.stepEnd, f.bargeEnd ?? '?');
      prevB[k] = ph;
      const ai = ais[k], P = ai?.press;
      if (P) {
        const open = P.win > 0, firing = ai.secretRun?.stage === 'mord';
        if (open && !win[k]) { win[k] = { why: {} }; CH.wins++; }
        if (win[k]) {
          if (firing) { CH.winFired++; win[k] = null; }
          else if (!open) { const top = Object.entries(win[k].why).sort((a, b) => b[1] - a[1])[0]; bump(CH.winLost, top ? top[0] : 'none'); win[k] = null; }
          else { const me = f, foe = f.foe; const why = ai.secretRun || ai.drillOut ? 'busy' : !ai.secretFree() ? 'notFree' : !foe.alive || foe.state !== 'stand' ? 'foeDown' : !me.armed || me.state !== 'stand' ? 'meDown' : !mordHeadReach(me) ? 'noReach' : me.stamina.exhausted || ai.staminaRest ? 'tired' : SEC.secretSpent?.(me) ? 'spent' : !me.stamina.secretReady ? 'noStamina' : 'skillRefused'; bump(win[k].why, why); }
        }
      }
      const m = ais[k]?.secretRun?.stage === 'mord'; if (m && !prevMord[k]) T.mord++; prevMord[k] = m;
      if (f.state !== 'stand' && prevState[k] === 'stand') {
        if (f.state === 'down' || f.state === 'getup') { const self = i * DT - lastW[k] > 1.5; console.error('FALL ' + JSON.stringify({ seed, k, t: R2(i * DT), ep: !!ep, epT: ep ? R2(ep.t) : null, after: !ep && lastEpEnd != null && i * DT - lastEpEnd <= 1.2, self, gap: R2(d), st: f.state, mode: ais[k]?.mode, tech: ais[k]?.tech?.kind ?? null, barge: f.barge?.phase ?? null, oMode: ais[1 - k]?.mode, oTech: ais[1 - k]?.tech?.kind ?? null, oBarge: F[1 - k].barge?.phase ?? null, aidAgo: R2(i * DT - LA[k]), oAidAgo: R2(i * DT - LA[1 - k]), woundAgo: R2(i * DT - lastW[k]), shoves: [F[0].shoves ?? 0, F[1].shoves ?? 0] })); T.falls++; if (self) T.fallsSelf++; if (ep) T.fallsIn++; else if (lastEpEnd != null && i * DT - lastEpEnd <= 1.2) T.fallsAfter++; else { T.fallsOut++; if (self) T.fallsSelfOut++; } }
        else if (f.state === 'kneel') T.kneels++; else if (f.state === 'dead') T.deadStanding++;
      }
      prevState[k] = f.state;
      { const a = ais[k]?.mode === 'attack'; if (a) PB.atkT2 = (PB.atkT2 ?? 0) + DT; PB.allT2 = (PB.allT2 ?? 0) + DT; if (a && !prevAtk[k]) { T.atk++; if (ais[k].tech?.kind === 'thrust') T.atkThrust++; } prevAtk[k] = a; }
    });
  }
  for (const ai of ais) for (const [w, n] of Object.entries(ai?.stats?.mordGo ?? {})) bump(CH.go, w, n);
  for (const k of [0, 1]) if (win[k]) { bump(CH.winLost, 'roundEnd'); win[k] = null; }
  T.fights++; T.time += i * DT; T.deaths += F.filter((f) => !f.alive).length; T.shoves += (F[0].shoves ?? 0) + (F[1].shoves ?? 0) - sh0;
  PB._d = null;
  g.world.free();
}
const r2 = (x) => +x.toFixed(2);
{ const q = (x, n = 3) => +x.toFixed(n); delete PB._d; var PROBE = { standS: q(PB.standT, 1), goS: q(PB.goT, 1), goShare: q(PB.goT / PB.standT), cmdToward: q(PB.cmd / PB.goT), cmdCapToward: q(PB.cmdCap / PB.goT), shortCapMean: q(PB.shortCap / PB.goT), followCap: q(PB.pel / PB.cmdCap), overCapShare: q((PB.overT ?? 0) / PB.goT), pelToward: q(PB.pel / PB.goT), shortMean: q(PB.short / PB.goT), follow: q(PB.pel / PB.cmd), goFarS: q(PB.goFarT, 1), cmdTowardFar: q(PB.cmdFar / PB.goFarT), pelTowardFar: q(PB.pelFar / PB.goFarT), followFar: q(PB.pelFar / PB.cmdFar), fwdS: q(PB.fwdT, 1), cmdFwd: q(PB.cmdFwd / PB.fwdT), pelFwd: q(PB.pelFwd / PB.fwdT), followFwd: q(PB.pelFwd / PB.cmdFwd), cmdMax: q(PB.cmdMax), gapCloseRate: q(PB.closing / PB.closingT), gapFarS: q(PB.closingT, 1), stanceFootS: q(PB.stT, 1), slipM: q(PB.slip, 2), slipMmPerS: q(1000 * PB.slip / PB.stT, 1), slipFastShare: q(PB.slipFast / PB.stT, 4), raw: PB }; }
console.log(JSON.stringify({ root: root.split('/').pop(), hold: +(process.env.HOLD ?? 0), ...(COVER != null ? { cover: COVER, why: WHY } : {}), gaitOv, p5: !!process.env.P5, w1, w2, seeds: `${s0}-${s1}`, fights: T.fights, simS: r2(T.time), closeS: r2(T.closeT), closeShare: r2(T.closeT / T.time), eps: T.eps, epMeanS: r2(T.eps ? T.closeT / T.eps : 0), epLong: T.epLong, latMeanM: r2(T.latN ? T.lat / T.latN : 0), awaySumM: r2(T.away), endFall: T.endFall, endShove: T.endShove, endPlain: T.endPlain, bargeStep: T.bargeStep, press: T.press, pressS: r2(T.pressT), pressMeanS: r2(T.press ? T.pressT / T.press : 0), pressFull: T.pressFull, mord: T.mord, hiltHead: T.hiltHead, hiltNeck: T.hiltNeck, hiltOther: T.hiltOther, shoves: T.shoves, falls: T.falls, fallsIn: T.fallsIn, fallsAfter: T.fallsAfter, fallsOut: T.fallsOut, fallsSelf: T.fallsSelf, fallsSelfOut: T.fallsSelfOut, kneels: T.kneels, deadStanding: T.deadStanding, outS: r2(T.time - T.closeT), wStab: T.wStab, wCut: T.wCut, wBlunt: T.wBlunt, atk: T.atk, atkThrust: T.atkThrust, mix: MIX, deaths: T.deaths, chain: CH , probe: PROBE }));
