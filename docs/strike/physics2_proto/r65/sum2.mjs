import fs from 'fs';
const O = process.argv[2];
for (const c of ['base', 'c14']) {
  const R = fs.readFileSync(`${O}/cc_${c}_9801.txt`, 'utf8').split('\n').filter(l => l.startsWith('{"seed"')).map(l => JSON.parse(l));
  const s = k => R.reduce((a, r) => a + (r[k] || 0), 0);
  console.log(`밀치기 ${c}: 판 ${R.length} · 밀치기 ${s('shove')} (난 판 ${R.filter(r => r.shove > 0).length}) · 누름 ${s('press')} · 붙듦 ${s('held')} · 넘어짐 ${s('downs')} · 1 m 안 시간 합 ${s('near1').toFixed(1)} s · 도움 ${s('aidNs')}`);
  const extra = fs.readFileSync(`${O}/cc_${c}_9801.txt`, 'utf8').split('\n').filter(l => l && !l.startsWith('{"seed"') && !l.startsWith('using'));
  if (extra.length) console.log('  덧:', extra.slice(-3).join(' | ').slice(0, 400));
}
for (const c of ['base', 'c14']) {
  const j = JSON.parse(fs.readFileSync(`${O}/fall_${c}_9760.json`, 'utf8'));
  const keys = Object.keys(j);
  console.log(`넘어짐 ${c}: keys ${keys.join(',').slice(0, 300)}`);
  const pick = {};
  for (const k of keys) { const v = j[k]; if (typeof v === 'number' || typeof v === 'string') pick[k] = v; else if (v && typeof v === 'object' && !Array.isArray(v)) { const flat = {}; for (const [a, b] of Object.entries(v)) if (typeof b === 'number' || typeof b === 'string') flat[a] = b; if (Object.keys(flat).length) pick[k] = flat; } else if (Array.isArray(v)) pick[k + '.len'] = v.length; }
  console.log('  ', JSON.stringify(pick).slice(0, 1500));
}
