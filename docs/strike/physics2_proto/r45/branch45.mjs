// r45 갈래 표 (읽기만): 앞 갈래가 먼저 가져감 — A 마무리 까닭(기다림 건너뜀) · B 런지 발 기다림(머묾발 ≥ 0.1 s, 가장 빠름 앞) · C 이어 치기(0.6 s 안 휘두름 뒤) · D 탭 앞 명령 칼 ↔ 선 ≥ 20° · E 나머지
//  X = 탭 스텝이 기록 창 밖(t0 가 o 보다 1.5 s 넘게 늦음 — 셈 못 함)
//  node branch45.mjs <trace json> [--list]
import { readFileSync } from 'node:fs';
const DT = 1 / 120; const tr = process.argv[2]; const LIST = process.argv.includes('--list');
const T = JSON.parse(readFileSync(tr, 'utf8')).strokes.filter((r) => r.weapon === 'rapier');
const B = { X: [0, 0, 0], A: [0, 0, 0], B: [0, 0, 0], C: [0, 0, 0], D: [0, 0, 0], E: [0, 0, 0] }; let nF = 0;
const out = [];
for (const r of T) { const S = r.steps, k0 = r.o - r.a, pre = S[k0 - 1] ?? S[k0];
  let kp = k0, vp = -1; for (let k = k0; k < Math.min(S.length, r.end - r.a + 1); k++) if (S[k]?.sp > vp) { vp = S[k].sp; kp = k; }
  let h = 0; for (let k = k0; k <= kp; k++) if (S[k]?.ph === '머묾발') h++;
  const sw = S.slice(Math.max(0, k0 - 72), k0).some((s) => s.swing);
  const br = !pre ? "X" : pre.why === 'finish' ? 'A' : h * DT >= 0.1 ? 'B' : sw ? 'C' : (pre.aimLine ?? 0) >= 20 ? 'D' : 'E';
  const fast = r.tipPk > 8; if (fast) nF++; B[br][0]++; if (fast) B[br][1]++; if (r.hit) B[br][2]++;
  if (LIST && fast) out.push(`${br} ${r.seed} ${r.who} ${r.o} ${r.tipPk.toFixed(1)} ${pre.why} ${pre.tech} hold=${(h * DT).toFixed(2)} aimLine=${pre.aimLine?.toFixed(0)} idle=${pre.idle?.toFixed(2)}`);
}
console.log(`# ${tr} — 탭 ${T.length} · 빠른 ${nF} (${((100 * nF) / T.length).toFixed(1)} %)\n| 갈래 | 탭 | 빠른 | 갈래 안 빠른 몫 | 빠른 줄 가운데 몫 | 맞음 |\n|---|---|---|---|---|---|`);
for (const [k, [n, f, h]] of Object.entries(B)) console.log(`| ${k} | ${n} | ${f} | ${n ? ((100 * f) / n).toFixed(1) : '-'} % | ${nF ? ((100 * f) / nF).toFixed(1) : '-'} % | ${h} |`);
if (LIST) console.log(out.sort().join('\n'));
