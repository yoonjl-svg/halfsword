// lian_seeds.mjs — lianchi_tap 시험의 판을 씨앗마다: 날개 접기 맞음의 손목 꺾임(fe) 가장 큰 값 · 선(JOINTS.wristFE) 넘는 맞음 수 (재기만): node lian_seeds.mjs <뿌리> <씨앗 처음> <씨앗 끝>
const root = process.argv[2], s0 = +process.argv[3], s1 = +process.argv[4];
const T = await import(`${root}/tools/sim/lianchi_tap.test.mjs`).catch(() => null);
const src = (await import('node:fs')).readFileSync(`${root}/tools/sim/lianchi_tap.test.mjs`, 'utf8');
const m = src.match(/import \{([^}]*drillRun[^}]*)\} from '([^']+)'/);
const mod = await import(`${root}/tools/sim/${m[2].replace('./', '')}`);
const { CONFIG } = await import(`${root}/tools/sim/harness_m.mjs`);
let over = 0, hits = 0, fired = 0, waist = 0; const rows = [];
for (let seed = s0; seed <= s1; seed++) {
  const r = mod.drillRun('lianTap', seed, { foe: 'still', variant: 'on', dur: 14 });
  const H = r.atts.filter((x) => x.fired > 0).flatMap((a) => a.hits.filter((h) => h.tech === 'lianchi'));
  fired += r.atts.filter((x) => x.fired > 0).length; hits += H.length; waist += H.filter((h) => h.zone === 'abdomen' || h.zone === 'pelvis').length;
  const fes = H.filter((h) => h.w).map((h) => Math.abs(h.w.fe)); const bad = H.filter((h) => h.w && (h.w.oor > 1 || Math.abs(h.w.fe) > CONFIG.JOINTS.wristFE)).length; over += bad;
  rows.push(`${seed}:${fes.length ? Math.max(...fes).toFixed(0) : '-'}${bad ? '!' : ''}`);
}
console.log(`${root.split('/').pop()} 씨앗 ${s0}-${s1}: 나간 탭 ${fired} · 날개 접기 맞음 ${hits} · 허리 ${waist} · 손목 선 넘은 맞음 ${over} · 씨앗마다 가장 큰 꺾임 ${rows.join(' ')}`);
