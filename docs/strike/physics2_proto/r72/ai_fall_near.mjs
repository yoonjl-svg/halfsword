// AI 싸움 기록(fall_context --json)에서 '붙은 거리 + 공격 중' 넘어짐을 무기마다 셈
import fs from 'fs';
const [dir, cell, ...offs] = process.argv.slice(2);
const ATK = new Set(['windup', 'cut', 'strike', 'approach', 'thrust']);
const T = {}; let fights = 0;
for (const o of offs) {
  const f = `${dir}/fall_${cell}_${o}.json`; if (!fs.existsSync(f)) { console.log('없음', f); continue; }
  const j = JSON.parse(fs.readFileSync(f, 'utf8')); fights += j.fights;
  for (const r of j.falls) {
    const t = (T[r.weapon] ||= { all: 0, self: 0, near: 0, nearAtk: 0, nearAtkSelf: 0, nearAtk1s: 0, near08: 0, near08Atk: 0, push: 0, pushAtk: 0, strokes: {} });
    const near = r.distMin != null && r.distMin <= 1.0, atk = (r.strokeSeen || []).some((s) => ATK.has(s)), atk1 = (r.stroke1s || []).some((s) => ATK.has(s)) || ATK.has(r.strokeFall);
    t.all++; if (r.self) t.self++;
    if (near) { t.near++; if (atk) { t.nearAtk++; if (r.self) t.nearAtkSelf++; } if (atk1) t.nearAtk1s++; }
    if (r.distMin != null && r.distMin <= 0.8) { t.near08++; if (atk) t.near08Atk++; }
    if (r.pushSum > 0) { t.push++; if (atk) t.pushAtk++; }
    t.strokes[r.strokeFall] = (t.strokes[r.strokeFall] || 0) + 1;
  }
}
console.log(`칸 ${cell} · 싸움 ${fights} 판`);
for (const [w, t] of Object.entries(T)) console.log(`${w.padEnd(10)} 넘어짐 ${t.all} (제풀에 ${t.self}) | 가슴 1 m 안(창 안 가장 가까운 거리) ${t.near} · 그 가운데 공격 단계가 창에 있음 ${t.nearAtk} (제풀에 ${t.nearAtkSelf}) · 넘어지기 앞 1 s 에 공격 단계 ${t.nearAtk1s} | 0.8 m 안 ${t.near08} · 공격 ${t.near08Atk} | pushSum>0 ${t.push} · 공격 ${t.pushAtk} | 넘어질 때 칼 단계 ${JSON.stringify(t.strokes)}`);
const s = (k) => Object.values(T).reduce((p, t) => p + t[k], 0);
console.log(`셋 합      넘어짐 ${s('all')} | 1 m 안 ${s('near')} · 공격 ${s('nearAtk')} (판마다 ${(s('nearAtk') / fights).toFixed(3)}) · 1 s 안 공격 ${s('nearAtk1s')}`);
