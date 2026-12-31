// hold2_read.mjs — 일곱째 편지의 넷을 미리 적은 문대로 읽음(값을 보기 앞에 씀). node hold2_read.mjs <pick|read> <hold2 폴더>
import { existsSync, readFileSync } from 'node:fs';
const [, , mode, O] = process.argv, MG = 736.7, seq = (a, n) => [...Array(n).keys()].map((i) => i + a), N = (x, d = 1) => x.toFixed(d);
const get = (k, a, n) => { const F = seq(a, n).map((i) => `${O}/${k}_${i}`); if (!F.every((f) => existsSync(f + '.json'))) return null;
  const x = { falls: [], A: {}, H: {}, dead: 0, min: 0, bot: [], fights: 0 };
  for (const f of F) { const raw = readFileSync(f + '.json', 'utf8'), t = readFileSync(f + '.txt', 'utf8'); if (k.startsWith('bot')) x.bot.push(...raw.trim().split('\n').map((l) => JSON.parse(l))); else { const j = JSON.parse(raw); x.falls.push(...j.falls); x.min += j.bodyMin.stand; x.fights += j.fights; }
    const h = JSON.parse(t.match(/^hard: (.*)$/m)[1]), l = JSON.parse(t.match(/^look: (.*)$/m)[1]); x.dead += h.dead; for (const [q, v] of Object.entries(h.H)) { const e = (x.H[q] ??= { hits: 0, falls: 0, hardFalls: 0 }); for (const c in e) e[c] += v[c]; }
    for (const [q, v] of Object.entries(l)) { const e = (x.A[q] ??= { st: {} }); for (const [c, w] of Object.entries(v)) if (c === 'st') for (const [m, [n, s]] of Object.entries(w)) { const g = (e.st[m] ??= [0, 0]); g[0] += n; g[1] += s; } else e[c] = c === 'aidMax' ? Math.max(e[c] ?? 0, w) : (e[c] ?? 0) + w; } }
  return x; };
const self = (x) => x.falls.filter((r) => r.self).length, share = (A) => { const v = Object.values(A), s = v.reduce((q, e) => q + e.s, 0); return `${N((v.reduce((q, e) => q + e.aidN, 0) / s / MG) * 100, 2)} (${N((v.reduce((q, e) => q + e.aidS, 0) / s / MG) * 100, 2)})`; };
const hard = (x) => { const v = Object.values(x.H), s = (c) => v.reduce((q, e) => q + e[c], 0); return `${s('hits')} · ${s('hardFalls')} (${N((s('hardFalls') / s('hits')) * 100)} %)`; };
const wound = (x) => { const v = Object.values(x.A); return N(v.reduce((q, e) => q + e.wound, 0) / v.reduce((q, e) => q + e.s, 0) * 60); };
const U = Object.fromEntries(['none', 'aidon20', 'aidon10', 'aidon', 'leg125+aidraw'].map((k) => [k, get(`uch_${k}`, 0, 4)]));
// 고르기: 문(99)을 넘고, 문턱 0 이 줄인 몫의 80 % 넘게 얻는 가장 높은 문턱. 없으면 0
const pick = () => { if (!U.none || !U.aidon) return 'aidon'; const b = self(U.none), g = b - self(U.aidon); return ['aidon20', 'aidon10'].find((k) => U[k] && self(U[k]) <= 99 && b - self(U[k]) >= 0.8 * g) ?? 'aidon'; };
if (mode === 'pick') { console.log(pick()); process.exit(0); }
const P = pick(), T = { none: '그대로', aidon20: '제동 문턱 0.2', aidon10: '제동 문턱 0.1', aidon: '제동 문턱 0', 'leg125+aidraw': '다리 1.25 + 제동이 줄이기 앞을 읽음', leg125: '다리 힘 1.25 배' };
console.log(`고른 문턱: ${T[P]}\n\n### 가 · 나 우치가타나끼리 192 판 (문 ≤ 99)\n| 꼴 | 넘어짐 | 제풀에 | 남 탓 | 세게 맞음 · 그 1 s 안에 넘어짐 | 맞은 상처/분 | 죽음으로 끝난 판 | 밖 힘 % (제동) | 골반 cm | 발 앞뒤 · 좌우 cm | 받는 걸음 cm | 가름 |\n|${'---|'.repeat(12)}`);
for (const [k, x] of Object.entries(U)) { if (!x) { console.log(`| ${T[k]} | 안 잼 |`); continue; } const s = self(x), L = x.A.japanese; console.log(`| ${T[k]} | ${x.falls.length} | ${s} | ${x.falls.length - s} | ${hard(x)} | ${wound(x)} | ${x.dead} | ${share(x.A)} | ${N(L.y / L.s * 100)} | ${N(Math.sqrt(L.len / L.s2) * 100)} · ${N(Math.sqrt(L.wid / L.s2) * 100)} | ${N(L.st.catch[1] / L.st.catch[0] * 100)} | ${k === 'none' ? '' : s <= 99 ? '**듣는 길**' : '자 안'} |`); }
console.log(`\n### 다 표준 1152 판 · 모든 몸 (문 ≤ 183)\n| 꼴 | 넘어짐 | 제풀에 | 긴칼 · 레이피어 · 츠바이핸더 | 남 탓 | 세게 맞음 · 그 1 s 안에 넘어짐 | 맞은 상처/분 | 죽음으로 끝난 판 | 밖 힘 % (제동) | 유파마다 밖 힘 % | 가름 |\n|${'---|'.repeat(11)}`);
const three = ['none', P, 'leg125'];
for (const k of three) { const x = get(`std_${k}`, 0, 24); if (!x) { console.log(`| ${T[k]} | 안 잼 |`); continue; } const s = self(x); console.log(`| ${T[k]} | ${x.falls.length} | ${s} | ${['longsword', 'rapier', 'zweihander'].map((w) => x.falls.filter((r) => r.self && r.weapon === w).length).join(' · ')} | ${x.falls.length - s} | ${hard(x)} | ${wound(x)} | ${x.dead} | ${share(x.A)} | ${Object.entries(x.A).map(([q, e]) => `${q} ${share({ e })}`).join(' · ')} | ${k === 'none' ? '' : s <= 183 ? '**자 밖**' : '자 안'} |`); }
console.log(`\n### 라 사람이 모는 몸 88 판 (적기만)\n| 꼴 | 봇이 넘어짐 | 상대가 넘어짐 | 봇 이김 · 짐 | 밖 힘 % (제동 · 두 몸) |\n|${'---|'.repeat(5)}`);
for (const k of three) { const x = get(`bot_${k}`, 1, 8); if (!x) { console.log(`| ${T[k]} | 안 잼 |`); continue; } console.log(`| ${T[k]} | ${x.bot.reduce((s, r) => s + r.falls.P, 0)} | ${x.bot.reduce((s, r) => s + r.falls.A, 0)} | ${x.bot.filter((r) => r.win).length} · ${x.bot.filter((r) => r.lose).length} | ${share(x.A)} |`); }
