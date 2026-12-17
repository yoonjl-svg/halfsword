// r99 뛰는 몸 치기 탐침 (재기만 · r87/refute_kick_probe.mjs 에 가슴 빠르기의 한 스텝 바뀜 · 도움 꺼진 시간을 더함 · --kj=<N·s> --kat=<뛴 뒤 s> --kang=<rad · 0 앞으로 밂 · π/2 옆 · π 뒤로 밂>). 사람 입력(humanInput · 스틱 끝까지 · runReach 1)으로 뛰고, 뛰기가 켜진 뒤 --release s 에 스틱을 놓는다.
//  node run_aid_probe.mjs --root=<나무> [--weapons=longsword,rapier,zweihander] [--variants=0-15] [--cfg=AID.runPush:0.2,…] [--release=3] [--ledgerN=4] [--json=<파일>]
//  재는 것(판마다): 넘어짐(뛰는 동안 / 놓은 뒤) · 뛰는 끝 빠르기(놓기 앞 1.5 s 의 골반 옮긴 거리 ÷ 시간 · 게임 m/s 와 실제 m/s = × TIME.k) · 골반 최고 빠르기 ·
//   놓은 뒤 멈추는 거리(골반 수평 빠르기가 0.3 m/s 밑으로 처음 내려갈 때까지 간 길) · 딛은 발 미끄럼(gait 가 '딛음'이라 한 발 몸통의 수평 옮김 합 — 뛰는 동안 · 1 m 마다 · 딛은 시간마다 · 스텝 최고 빠르기) ·
//   뛰는 동안 건 수평 도움 평균(P.aidRunF — 본뜬 패치가 적음) · 정직 심판(tools/sim/honesty.mjs attach) 의 '선언된 밖 도움' 네 갈래(뛰기가 켜진 때부터 놓을 때까지).
//  넘어짐 규칙은 run_probe.mjs · legs_battery.mjs 와 같다(상태가 stand 아님 · 골반 0.5 m 밑 0.25 s · 가슴 60° 넘게 0.25 s).
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { writeFileSync } from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const u = (p) => pathToFileURL(join(ROOT, p)).href;
if (args.cfg) { const { applyCfg } = await import(u('tools/sim/cfg_override.mjs')); console.log('덮어씀(재기 전용):', JSON.stringify(applyCfg(String(args.cfg)))); }
const H = await import(u('tools/sim/harness_m.mjs'));
const HON = await import(u('tools/sim/honesty.mjs'));
const DT = H.DT, K = H.CONFIG.TIME.k;
const weapons = String(args.weapons ?? 'longsword').split(',');
const vr = String(args.variants ?? '0-7').split('-').map(Number);
const KJ = +(args.kj ?? 0), KAT = +(args.kat ?? 1.5), KANG = +(args.kang ?? 1.5708);
const REL = +(args.release ?? 3), AFTER = +(args.after ?? 3.5), LEDN = +(args.ledgerN ?? 4);
const f = (x, d = 2) => (x == null || Number.isNaN(x) ? '-' : (+x).toFixed(d));
const med = (a) => { const s = a.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const rg = (a, d = 2) => { const s = a.filter((x) => x != null && !Number.isNaN(x)); return s.length ? `${f(med(s), d)} (${f(Math.min(...s), d)} ~ ${f(Math.max(...s), d)})` : '-'; };
function hitChest(P, J, ang) {
  const q = P.bodies.pelvis.rotation();
  const fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y);
  const l = Math.hypot(fx, fz) || 1, ax = fx / l, az = fz / l, c = Math.cos(ang), s = Math.sin(ang);
  P.bodies.chest.applyImpulse({ x: (ax * c - az * s) * J, y: 0, z: (az * c + ax * s) * J }, true);
}
const stickTo = (P, x, y, reach) => { P.move.set(x, y); P.stickX = x; P.stickY = y; P.runReach = reach; };
const bodiesOf = (fz) => { const seen = new Set(), out = []; for (const [n, b] of [...Object.entries(fz.bodies), ['sword', fz.sword]]) if (b && !seen.has(b.handle)) { seen.add(b.handle); out.push([n, b]); } return out; };

function one(weapon, variant) {
  const G = H.newRound({ walls: false, weapon, weapon2: 'longsword', seed: 100 + variant, onFighter(fz) { if (fz.index === 0) fz.humanInput = true; } });
  G.park();
  const P = G.player;
  const settle = Math.round((2.0 + 0.11 * variant) / DT), nudgeAt = settle - Math.round(0.5 / DT);
  for (let i = 0; i < settle; i++) { stickTo(P, 0, 0, 0); if (i === nudgeAt) hitChest(P, 6, variant * 2.39996); G.step(); }
  const bare = HON.bareWeight(P);
  let L = null, S = null;
  let prevC = null, joltRun = 0, joltKick = 0, offT = 0; let kicked = false, kickT = null; let runOn = 0, tOn = null, tRel = null, fell = false, tFall = null, why = '', lowFor = 0, tiltFor = 0, vTop = 0, phase = 'hold';
  const hist = []; // 골반 자리(뛰는 동안)
  let slip = 0, stanceT = 0, slipPk = 0, pathRun = 0, aidSum = 0, aidPk = 0, aidN = 0, slipAfter = 0;
  let stopDist = null, stopT = null, pathAfter = 0, airT = 0, flyT = 0, yMin = 9, tiltMax = 0;
  const prevFoot = {}, prevSt = {};
  let prevP = null;
  const n = Math.round((2.6 * K + REL + AFTER + 1) / DT);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    if (tRel == null) {
      stickTo(P, 0, 1, 1);
      if (P.run?.on) { if (tOn == null) { tOn = t; phase = 'run'; if (variant - vr[0] < LEDN) { L = HON.attach(G.world, bodiesOf(P), { fighter: P }); HON.hook(G, [L]); } } runOn += DT; }
      if (KJ > 0 && !kicked && runOn >= KAT && P.run?.on) { kicked = true; kickT = t; hitChest(P, KJ, KANG); }
      if ((tOn != null && !P.run?.on) || runOn >= REL) { tRel = t; phase = 'after'; if (L) S = L.summary(); }
    }
    if (tRel != null) stickTo(P, 0, 0, 0);
    G.step();
    const g = P.gait, pv = P.bodies.pelvis.linvel(), pp = P.bodies.pelvis.translation();
    const vh = Math.hypot(pv.x, pv.z), tl = P.tiltDeg();
    { const cvv = P.bodies.chest.linvel(); const jolt = prevC ? Math.hypot(cvv.x - prevC.x, cvv.z - prevC.z) : 0; prevC = { x: cvv.x, z: cvv.z };
      if (phase === 'run') { if (kicked && t - kickT < 1.5 * DT) joltKick = Math.max(joltKick, jolt); else if (!kicked) joltRun = Math.max(joltRun, jolt); if (P.aidRunOff > 0) offT += DT; } }
    const d = prevP ? Math.hypot(pp.x - prevP.x, pp.z - prevP.z) : 0;
    prevP = { x: pp.x, z: pp.z };
    if (phase === 'run') {
      vTop = Math.max(vTop, vh); pathRun += d; hist.push([t, pp.x, pp.z]);
      const a = P.aidRunF ?? 0; aidSum += a; aidPk = Math.max(aidPk, a); aidN++;
      if (g?.flyAir) airT += DT; if (g?.fly) flyT += DT;
      yMin = Math.min(yMin, pp.y); tiltMax = Math.max(tiltMax, tl);
    }
    if (phase === 'after') { pathAfter += d; if (stopDist == null && vh < 0.3) { stopDist = pathAfter; stopT = t - tRel; } }
    for (const k of ['F', 'B']) {
      const l = g?.legs?.[k]; if (!l) continue;
      const fb = P.bodies[l.foot]; if (!fb) continue;
      const q = fb.translation();
      if (l.stance && prevSt[k] && prevFoot[k]) {
        const s = Math.hypot(q.x - prevFoot[k].x, q.z - prevFoot[k].z);
        if (phase === 'run') { slip += s; stanceT += DT; slipPk = Math.max(slipPk, s / DT); } else if (phase === 'after' && stopDist == null) slipAfter += s;
      }
      prevFoot[k] = { x: q.x, z: q.z }; prevSt[k] = l.stance;
    }
    const stand = P.state === 'stand';
    lowFor = pp.y < 0.5 ? lowFor + DT : 0; tiltFor = tl > 60 ? tiltFor + DT : 0;
    if (!fell && (!stand || lowFor > 0.25 || tiltFor > 0.25)) { fell = true; tFall = +t.toFixed(2); why = (!stand ? P.state : lowFor > 0.25 ? '주저앉음' : '가슴 60°') + (phase === 'run' ? ' · 뛰는 동안' : phase === 'after' ? ' · 놓은 뒤' : ' · 버티는 동안'); if (L && !S) S = L.summary(); break; }
    if (phase === 'after' && t - tRel >= AFTER) break;
  }
  // 뛰는 끝 빠르기: 놓기(또는 넘어짐) 앞 1.5 s 의 골반 옮긴 거리 ÷ 시간
  let vEnd = NaN, vBest = NaN;
  if (hist.length > 2) {
    const last = hist[hist.length - 1], w0 = hist.find((h) => h[0] >= last[0] - 1.5) ?? hist[0];
    if (last[0] - w0[0] > 0.3) vEnd = Math.hypot(last[1] - w0[1], last[2] - w0[2]) / (last[0] - w0[0]);
    const W = Math.round(0.5 / DT); vBest = 0;
    for (let i = W; i < hist.length; i += 6) vBest = Math.max(vBest, Math.hypot(hist[i][1] - hist[i - W][1], hist[i][2] - hist[i - W][2]) / 0.5);
  }
  const a = S?.aid;
  const out = {
    joltRun: +joltRun.toFixed(3), joltKick: +joltKick.toFixed(3), offT: +offT.toFixed(2),
    weapon, variant, kicked, kickT: kickT != null ? +kickT.toFixed(2) : null, fell, tFall, why, tOn: tOn != null ? +tOn.toFixed(2) : null, runT: +runOn.toFixed(2), end: P.run?.end ?? null,
    vEnd: +vEnd.toFixed(3), vEndReal: +(vEnd * K).toFixed(3), vBest05: +(+vBest).toFixed(3), vTop: +vTop.toFixed(2),
    stopDist: stopDist != null ? +stopDist.toFixed(3) : null, stopT: stopT != null ? +stopT.toFixed(2) : null,
    slipRun: +slip.toFixed(3), slipPerM: +(slip / Math.max(1e-6, pathRun)).toFixed(4), slipV: +(slip / Math.max(1e-6, stanceT)).toFixed(3), slipPk: +slipPk.toFixed(2), slipAfter: +slipAfter.toFixed(3),
    pathRun: +pathRun.toFixed(2), airT: +airT.toFixed(2), flyT: +flyT.toFixed(2), yMin: +yMin.toFixed(2), tiltMax: +tiltMax.toFixed(0),
    aidAvgN: +(aidSum / Math.max(1, aidN)).toFixed(1), aidPkN: +aidPk.toFixed(1), aidAvgBW: +(aidSum / Math.max(1, aidN) / bare).toFixed(4), bareN: +bare.toFixed(0),
    ledger: a ? { T: S.T, forceShare: +S.forceShare.toFixed(4), workShare: +S.workShare.toFixed(4), yawAvg: +a.yaw.avg.toFixed(2), yawPk: +a.yaw.peak.toFixed(1), tiltAvg: +a.tilt.avg.toFixed(2), tiltPk: +a.tilt.peak.toFixed(1), liftAvgN: +a.lift.avgN.toFixed(1), liftShare: a.lift.share != null ? +a.lift.share.toFixed(4) : null, liftPkShare: a.lift.peakShare != null ? +a.lift.peakShare.toFixed(4) : null, pushAvgN: +a.push.avgN.toFixed(1), pushPkN: +a.push.peakN.toFixed(1), stepShare: +a.stepShare.toFixed(4) } : null,
  };
  try { G.world.free(); } catch { /* */ }
  return out;
}

console.log(`r84 뛰기 도움 탐침 · ${ROOT.split('/').slice(-3).join('/')} · 무기 ${weapons.join(',')} · 판 ${vr[0]}-${vr[1]} · 놓기 ${REL} s · 템포 ${K}`);
const all = [];
for (const w of weapons) {
  const rows = [];
  for (let v = vr[0]; v <= vr[1]; v++) { const r = one(w, v); rows.push(r); all.push(r); console.log(JSON.stringify(r)); }
  const ok = rows.filter((r) => !r.fell), led = rows.filter((r) => r.ledger).map((r) => r.ledger);
  const nRun = rows.filter((r) => r.fell && r.why.includes('뛰는')).length, nAft = rows.filter((r) => r.fell && r.why.includes('놓은')).length, nHold = rows.filter((r) => r.fell && r.why.includes('버티는')).length;
  console.log(`■ ${w} · ${rows.length} 판: 넘어짐 ${rows.filter((r) => r.fell).length} (뛰는 동안 ${nRun} · 놓은 뒤 ${nAft} · 버티는 동안 ${nHold}) · 뛰는 끝 빠르기 게임 ${rg(rows.map((r) => r.vEnd))} = 실제 ${rg(rows.map((r) => r.vEndReal))} m/s · 0.5 s 창 최고 ${rg(rows.map((r) => r.vBest05))} · 골반 최고 ${rg(rows.map((r) => r.vTop))}`);
  console.log(`   멈추는 거리(안 넘어진 판 ${ok.length}) ${rg(ok.map((r) => r.stopDist))} m · ${rg(ok.map((r) => r.stopT))} s · 발 미끄럼 1 m 마다 ${rg(rows.map((r) => r.slipPerM), 3)} m · 딛은 발 평균 ${rg(rows.map((r) => r.slipV), 3)} m/s · 스텝 최고 ${rg(rows.map((r) => r.slipPk))} m/s · 두 발 뜬 시간 ${rg(rows.map((r) => r.airT))} s · 골반 최저 ${rg(rows.map((r) => r.yMin))} m · 가슴 기울기 최고 ${rg(rows.map((r) => r.tiltMax), 0)}°`);
  console.log(`   가슴 수평 빠르기의 한 스텝 바뀜: 치기 앞 최고 ${rg(rows.map((r) => r.joltRun), 3)} m/s · 친 스텝 ${rg(rows.filter((r) => r.kicked).map((r) => r.joltKick), 3)} m/s · 도움 꺼진 시간 ${rg(rows.map((r) => r.offT))} s · 친 판 ${rows.filter((r) => r.kicked).length} 가운데 넘어짐 ${rows.filter((r) => r.kicked && r.fell).length}`);
  console.log(`   뛰는 동안 수평 도움 평균 ${rg(rows.map((r) => r.aidAvgN), 1)} N = 맨몸 체중의 ${rg(rows.map((r) => 100 * r.aidAvgBW), 1)} % · 스텝 최고 ${rg(rows.map((r) => r.aidPkN), 1)} N (맨몸 체중 ${rows[0].bareN} N)`);
  if (led.length) console.log(`   정직 심판(${led.length} 판 · 뛰기 켜짐 ~ 놓기): 수평 힘 평균 ${rg(led.map((l) => l.pushAvgN), 1)} N · 스텝 최고 ${rg(led.map((l) => l.pushPkN), 1)} N · 드는 힘 평균 체중의 ${rg(led.map((l) => 100 * (l.liftShare ?? 0)), 1)} % (최고 ${rg(led.map((l) => 100 * (l.liftPkShare ?? 0)), 1)} %) · 기울기 토크 평균 ${rg(led.map((l) => l.tiltAvg), 1)} (최고 ${rg(led.map((l) => l.tiltPk), 1)}) N·m · yaw 평균 ${rg(led.map((l) => l.yawAvg), 1)} (최고 ${rg(led.map((l) => l.yawPk), 1)}) N·m · 밖 힘 몫 ${rg(led.map((l) => 100 * l.forceShare), 1)} % · 밖 일 몫 ${rg(led.map((l) => 100 * l.workShare), 1)} % · 걸린 스텝 ${rg(led.map((l) => 100 * l.stepShare), 0)} %`);
}
if (args.json) writeFileSync(String(args.json), JSON.stringify(all, null, 1));
