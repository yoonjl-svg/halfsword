// r44 T7 — honesty.mjs 싸움 json 의 관절 한도 넘은 몫(요구 · 전달) · 칼 관절 손목 몫 · 판정 뒤 충격 몫을 바탕 대 새로 (읽기만). node hon_table.mjs <hon 폴더>
import { readFileSync, readdirSync } from 'node:fs';
const D = process.argv[2];
const rows = {};
for (const f of readdirSync(D).filter((x) => /^hon_.*\.json$/.test(x))) {
  const [, cell, w, sd] = f.match(/^hon_(base|new)_(\w+)_(\d+)\.json$/);
  const arr = JSON.parse(readFileSync(`${D}/${f}`, 'utf8'));
  for (const S of arr) { for (const who of [S.title]) { const X = S; if (!X?.joints) continue;
    const k = `${w} ${sd} ${who}`; rows[k] ||= {};
    const j = X.joints; rows[k][cell] = Object.fromEntries(Object.entries(j).map(([n, v]) => [n, [v.overShare, v.measOverShare]]));
    rows[k][cell + '_wrist'] = X.swordSplit?.wrist?.overShare ?? null; rows[k][cell + "_force"] = X.forceShare ?? null; } }
}
for (const [k, v] of Object.entries(rows)) {
  const names = Object.keys(v.base ?? v.new ?? {});
  const worse = names.filter((n) => v.base && v.new && (v.new[n][0] > v.base[n][0] + 1e-9 || v.new[n][1] > v.base[n][1] + 1e-9));
  console.log(`${k}: 손목 몫 넘음 ${v.base_wrist} → ${v.new_wrist} · 관절(요구/전달 넘은 몫 %) ` + names.map((n) => `${n} ${v.base ? (100 * v.base[n][0]).toFixed(1) + '/' + (100 * v.base[n][1]).toFixed(1) : '-'}→${v.new ? (100 * v.new[n][0]).toFixed(1) + '/' + (100 * v.new[n][1]).toFixed(1) : '-'}`).join(' · ') + ` · 나빠진 관절 ${worse.join(',') || '없음'}`);
}
