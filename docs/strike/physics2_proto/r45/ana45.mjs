// r45 빠른 줄 갈래 나누기 (읽기만) — trace45.mjs 가 낸 trace 를 읽어 획마다 탭 앞 상태를 뽑고 빠른 줄(칼끝 가장 빠름 > 8 m/s)과 견줌
//  node ana45.mjs --trace=<trace json> [--rows=<rows json 내보낼 곳>] [--label=…]
import { readFileSync, writeFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const DT = 1 / 120, FAST = 8;
const T = JSON.parse(readFileSync(String(args.trace), 'utf8')).strokes.filter((r) => r.weapon === 'rapier');
const qt = (a, p) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return b[l] + (b[h] - b[l]) * (i - l); };
const f = (x, d = 2) => (x == null ? '-' : x.toFixed(d));
const rows = [];
for (const r of T) {
  const S = r.steps, k0 = r.o - r.a; const pre = S[k0 - 1], at = S[k0]; if (!pre || !at) continue;
  // 칼끝 가장 빠름 스텝 (창 안)
  let kp = k0, vp = -1; for (let k = k0; k < Math.min(S.length, r.end - r.a + 1); k++) if (S[k] && S[k].sp > vp) { vp = S[k].sp; kp = k; }
  const P = S[kp];
  // 기다림 끝 갈래: 탭을 낸 스텝(또는 그 앞 한 스텝)에 끝난 기다림
  const wE = at.wE ?? pre.wE ?? null;
  // 지난 동작 (1.5 s 앞 ~ 탭)
  const back = (sec) => S.slice(Math.max(0, k0 - Math.round(sec / DT)), k0);
  const B12 = back(1.2), B6 = back(0.6), B3 = back(0.3);
  const hurt = B6.length && B6[B6.length - 1].myW > B6[0].myW;
  const bound = B6.some((s) => s.bound);
  const contact = B6.some((s) => s.bladeD != null && s.bladeD < 0.04);
  const defend = B12.some((s) => s.mode === 'defend');
  const swingPrev = B6.some((s) => s.swing);
  const walk = B3.some((s) => s.walk || s.req);
  const foeAtk = B3.some((s) => s.foeSw || s.foeTap);
  // 이번 공격이 시작된 스텝(모드가 attack 으로 바뀐 곳)과 그 앞 모드
  let ka = k0; while (ka > 0 && S[ka - 1].mode === 'attack' && S[ka - 1].tech === pre.tech) ka--;
  const prevMode = ka > 0 ? S[ka - 1].mode : '(창 밖)';
  const atkAge = (k0 - ka) * DT;
  // 탭 동안 몸 돎 (탭 시작 ~ 가장 빠름)
  let yawSum = 0; for (let k = k0; k <= kp; k++) yawSum += S[k]?.dYaw ?? 0;
  let aimSum = 0; for (let k = k0; k <= kp; k++) aimSum += S[k]?.dAim ?? 0;
  rows.push({
    seed: r.seed, who: r.who, o: r.o, fast: r.tipPk > FAST, tipPk: r.tipPk, hit: !!r.hit, scene: r.scene, why: pre.why, tech: pre.tech, chain: null,
    idle: pre.idle, wEnd: wE?.end ?? (S.slice(Math.max(0, k0 - 60), k0).some((s) => s.tl != null) ? 'other' : 'none'), wDur: wE?.dur ?? null,
    lineAng: pre.lineAng, aimLine: pre.aimLine, aimSword: pre.aimSword, wsD: pre.wsD, wsRelD: pre.wsRelD, wcD: pre.wcD, hErr: pre.hErr, distP: pre.distP, tipSp0: pre.sp, hand0: pre.hand,
    hurt, bound, contact, defend, swingPrev, walk, foeAtk, prevMode, atkAge, vital: !!at.vital, head: !!at.head, feint: pre.feint,
    kPk: (kp - k0) * DT, phPk: P.ph, sTrk: P.sTrk, sArm: P.sArm, sRot: P.sRot, sPel: P.sPel, yawSum, aimSum, offx: pre.offx, offy: pre.offy, aRy: pre.aRy, inAct: pre.inAct, idleGoal: pre.idleGoal,
  });
}
if (args.rows) writeFileSync(String(args.rows), JSON.stringify(rows));
const F = rows.filter((x) => x.fast), N = rows.filter((x) => !x.fast);
console.log(`# ${args.label ?? args.trace} — 레이피어 AI 탭 ${rows.length} · 빠른 줄 ${F.length} (${((100 * F.length) / rows.length).toFixed(1)} %)`);
// 연속 값: 빠른 / 느린 가운데 · 25 / 75 %
console.log('\n| 값 (탭 앞 스텝) | 빠른 줄 가운데 [25 ~ 75 %] | 느린 줄 가운데 [25 ~ 75 %] |\n|---|---|---|');
for (const k of ['idle', 'lineAng', 'aimLine', 'aimSword', 'wsD', 'wsRelD', 'wcD', 'hErr', 'distP', 'tipSp0', 'hand0', 'atkAge', 'wDur', 'kPk', 'sTrk', 'sArm', 'sRot', 'sPel', 'yawSum', 'aimSum', 'offx', 'offy', 'aRy']) {
  const g = (A) => { const v = A.map((x) => (k === 'hErr' ? Math.abs(x[k] ?? NaN) : x[k])); return `${f(qt(v, 0.5))} [${f(qt(v, 0.25))} ~ ${f(qt(v, 0.75))}]`; };
  console.log(`| ${k} | ${g(F)} | ${g(N)} |`);
}
// 갈래 값: 빠른 줄 몫
const cat = (name, fn) => { const m = new Map(); for (const x of rows) { const v = String(fn(x)); if (!m.has(v)) m.set(v, [0, 0]); const c = m.get(v); c[0]++; if (x.fast) c[1]++; }
  console.log(`\n| ${name} | 탭 | 빠른 | 몫 | 빠른 줄 가운데 몫 |\n|---|---|---|---|---|`); for (const [v, [n, k]] of [...m].sort((a, b) => b[1][1] - a[1][1])) console.log(`| ${v} | ${n} | ${k} | ${((100 * k) / n).toFixed(1)} % | ${((100 * k) / F.length).toFixed(1)} % |`); };
cat('기다림 끝', (x) => x.wEnd);
cat('쉼 무게 ≥ 0.5', (x) => (x.idle == null ? '-' : x.idle >= 0.5));
cat('칼 축 ↔ 찌르기 선 (°)', (x) => (x.lineAng == null ? '-' : x.lineAng < 20 ? '<20' : x.lineAng < 40 ? '20-40' : x.lineAng < 60 ? '40-60' : '≥60'));
cat('명령 칼 ↔ 찌르기 선 (°)', (x) => (x.aimLine == null ? '-' : x.aimLine < 20 ? '<20' : x.aimLine < 40 ? '20-40' : x.aimLine < 60 ? '40-60' : '≥60'));
cat('칼 각속도 (°/s)', (x) => (x.wsD < 100 ? '<100' : x.wsD < 300 ? '100-300' : x.wsD < 600 ? '300-600' : '≥600'));
cat('몸 머리 어긋남 |hErr| (°)', (x) => (x.hErr == null ? '-' : Math.abs(x.hErr) < 10 ? '<10' : Math.abs(x.hErr) < 30 ? '10-30' : '≥30'));
cat('거리 골반 (m)', (x) => (x.distP == null ? '-' : x.distP < 1.2 ? '<1.2' : x.distP < 1.6 ? '1.2-1.6' : x.distP < 2.0 ? '1.6-2.0' : '≥2.0'));
cat('공격 까닭 why', (x) => x.why);
cat('앞 모드', (x) => x.prevMode);
cat('0.6 s 안 맞음', (x) => x.hurt);
cat('0.6 s 안 묶임(bound)', (x) => x.bound);
cat('0.6 s 안 칼 닿음(< 4 cm)', (x) => x.contact);
cat('1.2 s 안 막기', (x) => x.defend);
cat('0.6 s 안 휘두름', (x) => x.swingPrev);
cat('0.3 s 안 걸음', (x) => x.walk);
cat('0.3 s 안 상대 칼 나옴', (x) => x.foeAtk);
cat('급소', (x) => x.vital);
cat('머리 겨눔', (x) => x.head);
cat('가장 빠른 단계', (x) => x.phPk);
cat('장면', (x) => x.scene);
