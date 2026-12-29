// tsu_when.mjs — 시험 '제비 베기 견줌 판'과 같은 장면에서 '아래 칼 닿음'을 손이 칼을 쥐고 휘두르는 동안(P.handHeld)과 놓은 뒤로 가름(재기만 · 12/29)
//  node tsu_when.mjs <칸 뿌리> <ghostDown 1|0> <씨앗> [씨앗 …]
const root = process.argv[2], g = process.argv[3] === '1';
const { tsubameRun } = await import(root + '/tools/sim/schielhau_strike.mjs');
let inH = 0, aft = 0, n = 0; const per = [];
for (const s of process.argv.slice(4).map(Number)) {
  let a = 0, b = 0;
  const r = tsubameRun(s, { immortal: true, dur: 14, ghostDown: g, approach: 0.7, onStep: (G, P, cur) => { if (cur && cur.down && !cur._l) { cur._l = 1; P.handHeld ? a++ : b++; } } });
  n += r.rows.length; inH += a; aft += b; per.push(`${s}:${a}+${b}`);
}
console.log(`ghostDown ${g ? '켬' : '끔'} · 한 벌 ${n} · 휘두르는 동안 ${inH} · 놓은 뒤 ${aft} · ${per.join(' ')}`);
