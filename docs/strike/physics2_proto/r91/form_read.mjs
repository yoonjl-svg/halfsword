// form_read.mjs — (재기만) r84/tools/dash_probe.mjs 의 끝 줄(JSON)들을 칸 · 동작마다 한 줄로. 쓰기: node form_read.mjs <폴더> [머리글자 g] [칸 이름,…]
import fs from 'node:fs';
const d = process.argv[2], pre = process.argv[3] ?? 'g';
const files = fs.readdirSync(d).filter((f) => f.startsWith(pre + '_') && f.endsWith('.json'));
const cfgs = process.argv[4] ? process.argv[4].split(',') : [...new Set(files.map((f) => f.split('_')[1]))];
const acts = [['longsword', 'dig'], ['longsword', 'back'], ['zweihander', 'side'], ['zweihander', 'walkside']];
console.log('칸 | 동작 | 걸림 / 판 · 넘어짐 | 1.2 s 에 간 거리 m(걸린 판) · 0.55 s · 최고 m/s · 1 m 닿는 때 s(닿은 판) | 끝 거리 · 끝 빠르기 | 발 미끄럼 m(걸린 판) · 기울기 최고° | 밖 수평 힘 평균 · 최고 N');
for (const c of cfgs) for (const [w, a] of acts) {
  const f = `${d}/${pre}_${c}_${w}_${a}.json`; if (!fs.existsSync(f) || !fs.statSync(f).size) { console.log(`${c} | ${w.slice(0, 2)} ${a} | —`); continue; }
  let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8').trim().split('\n').pop()); } catch { console.log(`${c} | ${w.slice(0, 2)} ${a} | (읽기 실패)`); continue; }
  const F = j.F ?? {}, h = j.aid?.horiz ?? j.aid?.push ?? null;
  const hs = j.aid ? Object.entries(j.aid).filter(([k]) => /hor|push|수평/i.test(k)).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(' ') : '';
  console.log(`${c} | ${w.slice(0, 2)} ${a} | ${j.fired}/${j.n} · ${j.falls}${j.fallsAt ? ' (' + j.fallsAt + ')' : ''} | ${F.d12 ?? '—'} · ${F.d055 ?? '—'} · ${F.vTop ?? '—'} · ${F.t1m ?? '—'}(${F.t1mN ?? 0}) | ${F.dEnd ?? '—'} · ${F.vEnd ?? '—'} | ${F.slip ?? '—'} · ${F.tiltMax ?? '—'} | ${hs.slice(0, 120)}`);
}
