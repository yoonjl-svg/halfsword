// r45 갈래 B (런지 발 기다림 ≥ 0.1 s) 안에서 빠른 / 느린 견줌 (읽기만): 뻗기 첫 스텝의 상태
//  node holdB45.mjs <trace json>…  (여러 판을 모아 셈)
import { readFileSync } from 'node:fs';
const DT = 1 / 120; const rows = [];
for (const tr of process.argv.slice(2)) for (const r of JSON.parse(readFileSync(tr, 'utf8')).strokes) { if (r.weapon !== 'rapier') continue; const S = r.steps, k0 = r.o - r.a; const pre = S[k0 - 1]; if (!pre || pre.why === 'finish') continue;
  let kp = k0, vp = -1; for (let k = k0; k < Math.min(S.length, r.end - r.a + 1); k++) if (S[k]?.sp > vp) { vp = S[k].sp; kp = k; }
  let h = 0, kh0 = null, kh1 = null; for (let k = k0; k <= kp; k++) if (S[k]?.ph === '머묾발') { h++; kh0 ??= k; kh1 = k; } if (h * DT < 0.1) continue;
  const ke = kh1 + 1; const e = S[ke], b = S[kh0]; if (!e || !b) continue;
  let dAm = 0; for (let k = ke; k <= Math.min(kp, ke + 20); k++) dAm = Math.max(dAm, S[k]?.dAim ?? 0);
  const modes = new Set(S.slice(kh0, ke).map((s) => s.aph)); const newAtk = S.slice(kh0, ke).some((s) => s.aph === 'windup' || s.aph === 'approach');
  rows.push({ fast: r.tipPk > 8, hold: h * DT, lineB: b.lineAng, lineE: e.lineAng, aimLE: e.aimLine, aimSE: e.aimSword, idleB: b.idle, idleE: e.idle, idleMax: Math.max(...S.slice(kh0, ke).map((s) => s.idle ?? 0)), dAm, wsE: e.wsD, newAtk, walkE: e.walk, kPk: (kp - ke) * DT }); }
const qt = (a, p) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, l = Math.floor(i), hh = Math.ceil(i); return b[l] + (b[hh] - b[l]) * (i - l); };
const F = rows.filter((x) => x.fast), N = rows.filter((x) => !x.fast); const f = (x) => (x == null ? '-' : x.toFixed(2));
console.log(`B 갈래 ${rows.length} (빠른 ${F.length})\n| 값 | 빠른 가운데 [25 ~ 75] | 느린 가운데 [25 ~ 75] |\n|---|---|---|`);
for (const k of ['hold', 'lineB', 'lineE', 'aimLE', 'aimSE', 'idleB', 'idleE', 'idleMax', 'dAm', 'wsE', 'kPk']) { const g = (A) => `${f(qt(A.map((x) => x[k]), 0.5))} [${f(qt(A.map((x) => x[k]), 0.25))} ~ ${f(qt(A.map((x) => x[k]), 0.75))}]`; console.log(`| ${k} | ${g(F)} | ${g(N)} |`); }
const cnt = (fn, lab) => { const a = rows.filter(fn); console.log(`${lab}: ${a.length} 가운데 빠른 ${a.filter((x) => x.fast).length} (${((100 * a.filter((x) => x.fast).length) / a.length).toFixed(1)} %) · 나머지 ${rows.length - a.length} 가운데 ${F.length - a.filter((x) => x.fast).length}`); };
cnt((x) => x.newAtk, '기다리는 동안 AI 가 새 공격 들기(windup / approach)'); cnt((x) => x.idleMax >= 0.5, '기다리는 동안 쉼 무게 0.5 넘음'); cnt((x) => x.aimLE >= 20, '뻗기 첫 스텝 명령 칼 ↔ 선 ≥ 20°'); cnt((x) => x.lineE >= 20, '뻗기 첫 스텝 칼 축 ↔ 선 ≥ 20°');
