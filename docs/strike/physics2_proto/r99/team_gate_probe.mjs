// team_gate_probe.mjs — (재기만 · 12/26) 2:2 싸움에서 달아남 제동의 '상대가 나를 밀치는 동안'(foe.barge)이 뜻과 어긋나는 스텝을 셈
//  node team_gate_probe.mjs <칸 뿌리> <첫 씨> <끝 씨> [초 30] → JSON 한 줄
//   brk 제동이 켜진 몸 스텝 · open 그 가운데 겨누지 않은 다른 적이 나를 밀치는 중(꺼졌어야 함) · need 제동이 켜질 만큼 균형을 잃고 선 몸 스텝 · shut 그 가운데 내 상대가 내가 아닌 몸을 밀치는 중이라 꺼진 것
const [root, s0, s1, secs = 30] = process.argv.slice(2);
const { newMatch, DT } = await import(`${root}/tools/sim/jelly_harness.mjs`);
const { stepMatch } = await import(`${root}/src/match.js`);
const { GAIT } = await import(`${root}/src/config.js`);
const o = { fights: 0, steps: 0, brk: 0, open: 0, need: 0, shut: 0, bargeSteps: 0 };
for (let seed = +s0; seed <= +s1; seed++) {
  const M = newMatch({ count: 4, ai: 'all', seed, walls: true, foeOf: null }); o.fights++;
  for (let i = 0; i < Math.round(+secs / DT); i++) {
    try { stepMatch(M, DT, {}); } catch (e) { o.err = e.message; break; }
    for (const f of M.fighters) {
      o.steps++; if (f.barge) o.bargeSteps++;
      if (f.aidRec?.fleeBrake?.on) { o.brk++; if (M.fighters.some((q) => q !== f && q !== f.foe && q.barge && q.foe === f)) o.open++; }
      if (f.state === 'stand' && !(f.sitTime > 0) && f.offBalance > GAIT.hurryFrom && !(f.aidFleeOff > 0) && !f.openHold) { o.need++; if (f.foe?.barge && f.foe.foe !== f) o.shut++; }
    }
  }
}
console.log(JSON.stringify(o));
