// mord_chain_sum.mjs — mord_chain.mjs 의 묶음 결과(mc_h<붙잡는 초>_<씨앗 처음>.json 한 줄씩)를 붙잡는 길이마다 모음.
//  쓰기: node mord_chain_sum.mjs <결과 폴더> [길이 …=0 0.6 1]   (환경 변수 PRE=<파일 이름 머리 — 기본 mc> 이면 <머리>_h<길이>_<씨앗>.json 을 모음)
//  '창' 셈: mord_chain 의 wins 는 창이 열리고 한 스텝 넘게 남은 것만 센다(열린 그 스텝에 비기가 나가면 창이 0 이 되어 안 보임) → 열린 창 = wins + (비기 − winFired).
import { readdirSync, readFileSync } from 'node:fs';
const [dir, ...hs] = process.argv.slice(2);
const r = (x, n = 2) => +x.toFixed(n);
for (const h of hs.length ? hs : ['0', '0.6', '1']) {
  const T = {}, CH = { pressEnd: {}, pressLen: {}, winLost: {}, go: {}, stepEnd: {}, wins: 0, winFired: 0 };
  let files = 0;
  for (const f of readdirSync(dir).filter((x) => x.startsWith(`${process.env.PRE ?? 'mc'}_h${h}_`))) {
    const s = readFileSync(`${dir}/${f}`, 'utf8').trim(); if (!s) continue; const o = JSON.parse(s); files++;
    for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !['hold', 'closeShare', 'epMeanS', 'latMeanM', 'pressMeanS'].includes(k)) T[k] = (T[k] ?? 0) + v;
    const c = o.chain; CH.wins += c.wins; CH.winFired += c.winFired;
    for (const k of ['pressEnd', 'pressLen', 'winLost', 'go', 'stepEnd']) for (const [a, b] of Object.entries(c[k] ?? {})) CH[k][a] = (CH[k][a] ?? 0) + b;
  }
  if (!files) { console.log(JSON.stringify({ hold: +h, files: 0 })); continue; }
  const windows = CH.wins + (T.mord - CH.winFired), other = T.falls - T.endFall;
  console.log(JSON.stringify({ hold: +h, files, fights: T.fights, simS: r(T.simS), closeShare: r(T.closeS / T.simS, 3), eps: T.eps, epLong: T.epLong, epEnd: { fall: T.endFall, shove: T.endShove, plain: T.endPlain }, epFallShare: r(T.endFall / T.eps, 3),
    bargeStep: T.bargeStep, press: T.press, pressMeanS: r(T.pressS / T.press), pressFull: T.pressFull, windows, mord: T.mord, windowPerPress: r(windows / T.press, 3), mordPerWindow: r(T.mord / windows, 3), mordPerFight: r(T.mord / T.fights, 3),
    hilt: { head: T.hiltHead, neck: T.hiltNeck, other: T.hiltOther }, shoves: T.shoves, falls: T.falls, fallsPerFight: r(T.falls / T.fights), ...(T.fallsOut != null ? { fallsIn: T.fallsIn, fallsAfter: T.fallsAfter, fallsOut: T.fallsOut, outS: r(T.outS), fallsOutPer100sOut: r((100 * T.fallsOut) / T.outS), fallsOutPerFight: r(T.fallsOut / T.fights), fallsInAfterPerEp: r((T.fallsIn + T.fallsAfter) / T.eps, 3) } : { fallsAtCloseEnd: T.endFall, fallsOther: other, fallsOtherPer100s: r((100 * other) / T.simS) }), deaths: T.deaths, deathsPerFight: r(T.deaths / T.fights), simSPerFight: r(T.simS / T.fights, 1),
    pressEnd: CH.pressEnd, pressLen: CH.pressLen, winLeftOpen: CH.wins, winFiredLater: CH.winFired, winLost: CH.winLost, go: CH.go, stepEnd: CH.stepEnd }));
}
