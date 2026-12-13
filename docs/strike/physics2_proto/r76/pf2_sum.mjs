// pf2_sum.mjs — point_fight2 묶음 합치기: node pf2_sum.mjs <이름> <json ...>
const fs = await import('node:fs');
const [name, ...files] = process.argv.slice(2);
const K = ['all', 'swing', 'touch', 'foeBack', 'foeFwd', 'foeStill', 'clean', 'cleanFoeStill'];
const S = { fights: 0, simS: 0 }; for (const k of K) S[k] = { s: 0, meSum: 0, foeSum: 0 };
const X = ['bandStickSum', 'farS', 'farMeSum', 'farStickSum', 'foeBackS', 'foeBackVSum', 'eps', 'epSumS', 'epShort', 'epGainSum']; for (const x of X) S[x] = 0;
for (const f of files) { const o = JSON.parse(fs.readFileSync(f, 'utf8')); S.fights += o.fights; S.simS += o.simS; for (const k of K) for (const j of ['s', 'meSum', 'foeSum']) S[k][j] += o[k][j]; for (const x of X) S[x] += o[x]; }
const r = (x) => x.toFixed(2);
console.log(`== ${name}: ${S.fights} 판 · ${S.simS.toFixed(0)} s`);
for (const k of K) console.log(`  ${k.padEnd(14)} 시간 ${S[k].s.toFixed(1).padStart(6)} s (${(100 * S[k].s / S.all.s).toFixed(0).padStart(3)} %) · 내 앞걸음 ${r(S[k].meSum / (S[k].s || 1))} · 상대의 물러남 ${r(S[k].foeSum / (S[k].s || 1))} · 좁혀짐 ${r((S[k].meSum - S[k].foeSum) / (S[k].s || 1))} m/s`);
console.log(`  띠 안 스틱 앞 몫 평균 ${r(S.bandStickSum / S.all.s)} · 먼 데(2.4 ~ 4.5 m) 앞으로 가려 한 ${S.farS.toFixed(0)} s: 내 앞걸음 ${r(S.farMeSum / S.farS)} m/s · 스틱 ${r(S.farStickSum / S.farS)} · 상대가 뒤로 가려 한 ${S.foeBackS.toFixed(0)} s: 물러나는 빠르기 ${r(S.foeBackVSum / S.foeBackS)} m/s`);
console.log(`  앞으로 가려 한 토막 ${S.eps} 개 · 평균 ${r(S.epSumS / S.eps)} s · 0.4 s 보다 짧은 것 ${(100 * S.epShort / S.eps).toFixed(0)} % · 토막마다 좁힌 거리 평균 ${r(S.epGainSum / S.eps)} m`);
