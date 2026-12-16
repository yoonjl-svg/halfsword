# r69/walk_act.mjs 의 '한 스텝' 줄 바로 뒤에, 파고들기가 나는 스텝(gait.digs 가 는 스텝)의 몸을 한 줄로 적는 줄을 끼운 본을 만든다 (재기만 — 움직임과 무관 · dig_at.sh 가 씀).
#  줄: 'DG ' + JSON { v 흔듦 · t · sinceRel 놓은 뒤 s(첫 파고들기는 null) · sinceGo 다시 민 뒤 s · vp 골반 앞 빠르기 · vf 걸음 장치가 본 빠르기 · h 골반 높이 · tilt 기울기° · st 디딘 발 · fF / fB 앞발 / 뒷발이 골반보다 앞에 있는 거리 m }
$0 == "    G.step();" && !done {
  print
  print "    { const D = (globalThis.__dg ||= { v: -1 }); if (D.v !== v) { D.v = v; D.n = g.digs; D.rel = null; D.go = null; D.sp = null; } if (sph !== D.sp) { if (sph === 'stand') D.rel = t; if (sph === 'go') D.go = t; D.sp = sph; } if (g.digs > D.n) { D.n = g.digs; const pel = P.bodies.pelvis, pv = pel.linvel(), pp = pel.translation(), fw = P.forward(); const fp = (L) => { const b = P.bodies[g.legs[L].foot].translation(); return +((b.x - pp.x) * fw.x + (b.z - pp.z) * fw.z).toFixed(3); }; const r2_ = (x) => (x == null ? null : +x.toFixed(2)); console.log('DG ' + JSON.stringify({ v, t: r2_(t), sinceRel: D.rel == null ? null : r2_(t - D.rel), sinceGo: D.go == null ? null : r2_(t - D.go), vp: r2_(pv.x * fw.x + pv.z * fw.z), vf: r2_(Math.hypot(g.vf.x, g.vf.z)), h: r2_(pp.y), tilt: +P.tiltDeg().toFixed(1), st: (g.legs.F.stance ? 'F' : '-') + (g.legs.B.stance ? 'B' : '-'), fF: fp('F'), fB: fp('B') })); } }"
  done = 1
  next
}
{ print }
