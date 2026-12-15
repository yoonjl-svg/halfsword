// why_sum.mjs — (재기만 · 감사 12/15 스물셋째) r78/mord_chain.mjs 를 COVER=<글> 로 돌린 묶음(<칸>-<덮기>_h<초>_<씨앗>.json)을 모음.
//  쓰기: node why_sum.mjs <폴더> <칸 ls5|lsd> <초> why <덮기>            → 감싸개 창 안에서 앞 몫이 준 스텝을 까닭별로(스텝 수 · 창 안 스텝 몫 · 모든 스텝 몫)
//        node why_sum.mjs <폴더> <칸> <초> cmp <바탕 덮기> <덮기> …      → 덮기마다 붙어 싸운 몫 · 붙은 수 · 누르기 · 창 · 비기 · 넘어짐(잣대 ① ②) · 죽은 수 — 바탕과 견줘 |a − b| > 2√(a + b) 이면 늚 / 줆 · 아니면 —
import { readdirSync, readFileSync } from 'node:fs';
const [dir, cell, hold, what, ...covs] = process.argv.slice(2);
export const NAME = { 4538: '공격 준비: 몸 시작 동안 섬(오코리)', 4544: '공격 준비: 간격 안 · 상대가 다가옴 → 제자리(−0.21)', 4550: '공격 준비: 한 걸음 거리면 서서 듦(간격과 박자)', 4555: '공격 다가감: 닿는 거리 안 · 상대가 다가옴 → 제자리(−0.21)', 4558: '공격 다가감: 무유파 플랜', 4584: '베는 동안: 내딛지 않으면 발을 세움(−0.21 · 붙으면 −0.5)', 4586: '베는 동안: 너무 붙어 물러남', 4594: '물러남 꼴(간격 밖까지)', 4597: '막기: 살짝 물러섬(−0.3)', '4630:v4609': '간 보기: 지키는 거리와의 차(안이면 물러남 · 밖이면 다가감)', '4630:v4612': '간 보기: 다가오는 상대에게 내줌', '4630:v4621': '간 보기: 잔걸음(들어갔다 빠졌다)', '4630:v4623': '간 보기: 간격과 박자 걸음', '4630:v4625': '간 보기: 유파 플랜 걸음', '4630:v4627': '간 보기: 수 읽기 걸음', '4630:v4629': '간 보기: 고노센 경계 줄', 4662: '너무 붙음 → 떨어짐', 4668: '독일 파고들기 걸음', 4674: '독일 출발 읽기: 서서 기다림', 4698: '누르러 걸어 들어감', 4705: '밀치기 걸쇠 · 누르기 풂', 4710: '비기 경직', 4712: '뒤 박차기 헛침 경직', 4715: '마무리 탭', post: '발 뜻 뒤에 다른 곳이 스틱을 바꿈', noFeet: '발 뜻을 안 탄 스텝' };
const safe = (c) => c.replace(/[,&!:]/g, '_');
const load = (cov) => { const T = {}, W = { steps: 0, win: 0, starts: 0, held: 0, by: {} }; let files = 0;
  for (const f of readdirSync(dir).filter((x) => x.startsWith(`${cell}-${safe(cov)}_h${hold}_`))) { const s = readFileSync(`${dir}/${f}`, 'utf8').trim(); if (!s) continue; const o = JSON.parse(s); files++;
    for (const [k, v] of Object.entries(o)) if (typeof v === 'number') T[k] = (T[k] ?? 0) + v;
    T.wins = (T.wins ?? 0) + o.chain.wins; T.winFired = (T.winFired ?? 0) + o.chain.winFired;
    if (o.why) { for (const k of ['steps', 'win', 'starts', 'held']) W[k] += o.why[k]; for (const [k, v] of Object.entries(o.why.by)) W.by[k] = (W.by[k] ?? 0) + v; } }
  return { T, W, files }; };
const pc = (x, n = 1) => `${(100 * x).toFixed(n)} %`;
if (what === 'why') {
  const { T, W, files } = load(covs[0]); const cls = { zero: 0, neg: 0, pos: 0 }, roll = {};
  for (const [k, v] of Object.entries(W.by)) { const [c, key] = k.split('|'); cls[c] += v; roll[`${c}|${key}`] = (roll[`${c}|${key}`] ?? 0) + v; }
  const low = cls.zero + cls.neg + cls.pos;
  console.log(`# ${cell} · 덮기 ${covs[0]} · ${hold} s · 묶음 ${files} · 판 ${T.fights} — AI 스텝 ${W.steps} · 창이 열린 수 ${W.starts} · 창 안 스텝 ${W.win}(${pc(W.win / W.steps)}) · 창 안에서 앞 몫이 준 스텝 ${low}(창 안의 ${pc(low / W.win)}) = 섬(0) ${cls.zero} + 물러남(−) ${cls.neg} + 앞이되 줄어듦(+) ${cls.pos} · 덮은 스텝 ${W.held}`);
  console.log('| 부호 | 까닭(줄) | 스텝 | 0 이하 가운데 몫 | 창 안 스텝 몫 | 들어올 때 꼴 |'); console.log('|---|---|---|---|---|---|');
  const le0 = cls.zero + cls.neg;
  for (const [k, v] of Object.entries(roll).sort((a, b) => b[1] - a[1])) { const [c, key] = k.split('|'); if (v < low * 0.002) continue; const modes = Object.entries(W.by).filter(([q]) => q.startsWith(`${k}|`)).sort((a, b) => b[1] - a[1]).map(([q, n]) => `${q.split('|')[2] || '-'} ${n}`).join(' · ');
    console.log(`| ${c === 'zero' ? '섬 0' : c === 'neg' ? '물러남 −' : '앞 +(줄어듦)'} | ${NAME[key] ?? key} (${key}) | ${v} | ${c === 'pos' ? '·' : pc(v / le0)} | ${pc(v / W.win)} | ${modes} |`); }
} else if (what === 'cmp') {
  const rows = covs.map((c) => ({ c, ...load(c) })); const B = rows[0].T;
  const fl = (a, b) => (Math.abs(a - b) > 2 * Math.sqrt(a + b) ? (b > a ? ' 늚' : ' 줆') : ' —');
  console.log(`# ${cell} · ${hold} s · 바탕 = ${covs[0]} (판 ${B.fights})`);
  console.log('| 덮기 | 판 | 덮은 스텝 | 붙어 싸운 몫 | 붙은 수 | 누르기 | 창 | 비기 | 넘어짐(모두) | ① 밖 넘어짐 · 100 s 마다 | ② 붙은 동안 + 뒤 ÷ 붙은 수 | 죽은 수 | 판 길이 s |'); console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const { c, T, W } of rows) { if (!T.fights) { console.log(`| ${c} | 0 |`); continue; } const base = c === covs[0]; const f = (k) => `${T[k]}${base ? '' : fl(B[k], T[k])}`; const win = T.wins + (T.mord - T.winFired), winB = B.wins + (B.mord - B.winFired); const io = T.fallsIn + T.fallsAfter, ioB = B.fallsIn + B.fallsAfter;
    console.log(`| ${c} | ${T.fights} | ${W.held} | ${pc(T.closeS / T.simS)} | ${f('eps')} | ${f('press')} | ${win}${base ? '' : fl(winB, win)} | ${f('mord')} | ${f('falls')} | ${f('fallsOut')} · ${(100 * T.fallsOut / T.outS).toFixed(2)} | ${io}${base ? '' : fl(ioB, io)} · ${(io / T.eps).toFixed(3)} | ${f('deaths')} | ${(T.simS / T.fights).toFixed(1)} |`); }
}
