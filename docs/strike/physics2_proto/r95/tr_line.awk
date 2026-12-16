# r69/walk_act.mjs 의 '한 스텝' 줄(G.step();) 바로 뒤에 자취 줄을 끼운 본을 만든다 (재기만 — 움직임과 무관 · dig_trace.sh 가 씀).
#  환경 값: TR = 따라갈 흔듦 번호 · T0 ~ T1 = 찍을 때(s). 0.05 s 마다 한 줄, 탭으로 가름:
#  TR · t · 단계(stand / go) · 스틱 앞뒤 · 골반 앞 빠르기 · 걸음 장치가 본 빠르기 · 걷는 중(W) · 조종 속도 · 다리 목표 · 멈춤 제동 N · 첫걸음 N · 박참 밀기 N · 디딘 발(F B) · fastK · digs · 기울기° · 골반 높이 · 상태
$0 == "    G.step();" && !done {
  print
  print "    if (process.env.TR && +process.env.TR === v && t >= +(process.env.T0 ?? 0) && t <= +(process.env.T1 ?? 99) && i % 6 === 0) { const pel = P.bodies.pelvis, pv = pel.linvel(), pp = pel.translation(), fw = P.forward(), rec = P.aidRec ?? {}; const dt_ = (a) => (a ? +(a.x * fw.x + a.z * fw.z).toFixed(2) : null); const ff = (nm) => (rec[nm]?.on ? Math.round(rec[nm].fx * fw.x + rec[nm].fz * fw.z) : 0); console.log([\"TR\", t.toFixed(2), typeof sph === \"undefined\" ? \"\" : sph, I.my, dt_(pv), +Math.hypot(g.vf.x, g.vf.z).toFixed(2), g.walking ? \"W\" : \"-\", dt_(P.cmdVel), dt_(P.legIntent?.want), ff(\"stopBrake\"), ff(\"firstStep\"), ff(\"kickPush\"), (g.legs.F.stance ? \"F\" : \"-\") + (g.legs.B.stance ? \"B\" : \"-\"), +(g.fastK ?? 0).toFixed(2), g.digs, +P.tiltDeg().toFixed(1), +pp.y.toFixed(2), P.state].join(\"\\t\")); }"
  done = 1
  next
}
{ print }
