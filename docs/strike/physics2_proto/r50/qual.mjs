// 품질 줄 견줌 (작은 표만 찍음): 넘어짐 48 판 · 단위 시험 깨진 이름 · 정직(서기 · 걷기 · 싸움)
//  쓰임: node qual.mjs  (칸 it2 · it3 · it4 와 바탕을 견줌)
import { readFileSync, existsSync } from 'node:fs';
const S = '$S';
const BASE = `${S}/r43/judge/new`, OUT = `${S}/r50/out`;
const J = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
const fails = (p) => { if (!existsSync(p)) return null; const L = readFileSync(p, 'utf8').split('\n'); const out = new Set(); for (const l of L) { const m = l.match(/^\s*not ok \d+ - (.*?)(\s+#.*)?$/); if (m) out.add(m[1].trim()); } return out; };
const tot = (p) => { if (!existsSync(p)) return null; const t = readFileSync(p, 'utf8'); const g = (k) => +(t.match(new RegExp(`^# ${k} (\\d+)`, 'm'))?.[1] ?? NaN); return { tests: g('tests'), pass: g('pass'), fail: g('fail') }; };
const fall = (dir, pre) => { const a = J(`${dir}/${pre}fall_0.json`), b = J(`${dir}/${pre}fall_300.json`); if (!a || !b) return null; return { n: a.nFalls + b.nFalls, self: a.nSelf + b.nSelf, nD: a.nFallsD + b.nFallsD, selfD: a.nSelfD + b.nSelfD }; };
const bF = fall(BASE, ''), bT = fails(`${BASE}/tests.tap`), bTot = tot(`${BASE}/tests.tap`);
console.log(`바탕: 넘어짐 ${bF?.n} · 상처 없는 ${bF?.self} (down ${bF?.nD}/${bF?.selfD}) · 시험 ${JSON.stringify(bTot)} 깨짐 ${bT?.size}`);
console.log('칸 | 넘어짐(차) | 상처없는(차) | 소음? | 시험 깨짐 수 | 새로 깨짐 | 새로 고쳐짐');
for (const c of ['it4', 'it3', 'it2']) {
  const f = fall(OUT, `${c}_`), t = fails(`${OUT}/${c}_tests.txt`), tt = tot(`${OUT}/${c}_tests.txt`);
  const fs = f ? `${f.n}(${f.n - bF.n >= 0 ? '+' : ''}${f.n - bF.n}) | ${f.self}(${f.self - bF.self >= 0 ? '+' : ''}${f.self - bF.self}) | ${Math.abs(f.n - bF.n) < 23 && Math.abs(f.self - bF.self) < 17 ? '소음 안' : '소음 밖'}` : '- | - | -';
  const ts = t ? `${t.size} (${tt.tests}/${tt.pass}/${tt.fail}) | ${[...t].filter((x) => !bT.has(x)).map((x) => x.slice(0, 50)).join('; ') || '-'} | ${[...bT].filter((x) => !t.has(x)).map((x) => x.slice(0, 50)).join('; ') || '-'}` : '- | - | -';
  console.log(`${c} | ${fs} | ${ts}`);
}
// 정직: 장면마다 힘 몫(밖) · 다리 관절 한도 넘은 스텝 몫(엉덩이 · 무릎 · 발목 최대) · 팔 관절 넘은 몫 최대 · 넘어짐
console.log('정직 칸 | 장면 | 밖 힘 몫 | 다리 한도 넘음(최대 관절) | 팔·칼 한도 넘음(최대) | 넘어짐 · 상태');
for (const c of ['it4', 'it3', 'it2']) {
  const H = J(`${OUT}/${c}_honesty.json`); if (!H) { console.log(`${c} | 없음`); continue; }
  for (const s of H) {
    const js = Object.entries(s.joints ?? {});
    const leg = js.filter(([, j]) => j.overBaseShare !== undefined), arm = js.filter(([, j]) => j.overBaseShare === undefined);
    const mx = (a) => { if (!a.length) return '-'; const [k, j] = a.reduce((m, x) => ((x[1].overShare ?? 0) > (m[1].overShare ?? 0) ? x : m)); return `${(100 * (j.overShare ?? 0)).toFixed(2)}% ${k}`; };
    console.log(`${c} | ${s.title.slice(0, 34)} | ${(100 * s.forceShare).toFixed(2)}% | ${mx(leg)} | ${mx(arm)} | ${s.stab ? (s.stab.fellAt != null ? '넘어짐 ' + s.stab.fellAt : '섬') : '-'}`);
  }
}
