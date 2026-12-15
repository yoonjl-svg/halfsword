import fs from 'fs';
const d = process.argv[2];
const cfgs = ['base', 'B10', 'B20', 'B30', 'B40', 'G10', 'G15', 'G20', 'G30', 'BG22', 'BL10', 'BL20', 'BL30', 'G40', 'G50', 'G60', 'BG23', 'BG24', 'F24', 'F22', 'F20', 'F04', 'OLD'], ws = ['longsword', 'rapier', 'zweihander'];
console.log('칸 무기 | 첫발 뜸 s · 0.6 s 간 거리 m · 끊어 밀기 0.2/0.4 s 거리 m | 놓은 뒤 거리 m(최고) · 느려짐 s · 서는 때 s · 넘어짐 | 발 미끄럼 m(출발 · 끊음.2 · 끊음.4 · 놓은 뒤)');
for (const c of cfgs) for (const w of ws) {
  const f = `${d}/p_${c}_${w}.json`; if (!fs.existsSync(f) || !fs.statSync(f).size) { console.log(c, w, '—'); continue; }
  const j = JSON.parse(fs.readFileSync(f, 'utf8').trim().split('\n').pop());
  console.log(`${c} ${w.slice(0, 2)} | ${j.liftAt} · ${j.d60} · ${j.pulse['0.2']}/${j.pulse['0.4']}${j.startFell || j.pulseFell ? ' 넘' : ''} | ${j.coast30}(${j.coastMax}) · ${j.first30} · ${j.stopS} · ${j.coastFell}/${j.coastN} | ${j.slipStart} · ${j.pulseSlip['0.2']} · ${j.pulseSlip['0.4']} · ${j.coastSlip}`);
}
for (const c of cfgs) for (const sc of ['walkstop', 'walk']) {
  const f = `${d}/h_${c}_${sc}.txt`; if (!fs.existsSync(`${d}/h_${c}_${sc}.done`)) continue;
  const t = fs.readFileSync(f, 'utf8');
  const g = (re) => (t.match(re) || [])[1];
  console.log(`정직 ${c} ${sc}: 밖 힘 몫 ${g(/선 힘 몫[^)]*\)\s+([0-9.]+) %/)} % · 일 몫(밖) ${g(/일 몫\(밖\)\s+([0-9.]+) %/)} % · 수평 힘 평균 ${g(/수평 힘 평균 ([0-9.]+) N/)} N (스텝 최고 ${g(/수평 힘 평균 [0-9.]+ N \(스텝 최고 ([0-9.]+)\)/)}) · ${g(/몸: ([^·]*)/)}`);
}
for (const z of [1, 12]) for (const c of ['base', 'B10', 'B20', 'B30', 'B40', 'G30', 'BG22', 'BL10', 'BL20', 'BL30', 'G40', 'G50', 'G60', 'BG23', 'BG24', 'F24', 'F22', 'F20', 'F04', 'OLD']) {
  const f = `${d}/z${z}_${c}_576-639.txt`; if (!fs.existsSync(f)) continue;
  const l = fs.readFileSync(f, 'utf8').split('\n').filter((x) => x.startsWith('{"act"')).pop(); if (!l) continue;
  const j = JSON.parse(l); console.log(`놓았다 옆 zero ${z} ${c}: 넘어짐 ${j.falls}/${j.n}`);
}
