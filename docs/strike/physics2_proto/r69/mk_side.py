# 시험 칸: 올린 걷는 한도는 앞 몫에만 — 가려는 속도의 옆 몫은 뒷걸음 한도와 같은 값(legCut 의 back)까지 (update 의 자르기 자리 한 곳 · 두 한도가 같으면 아무 일도 안 함)
import sys
p = sys.argv[1]; t = open(p).read()
a = "    this.cutB = wf < -back - 1e-9 ? -back - wf : 0;\n"
b = "      if (this.cutB > 0) want.addScaledVector(fwd, this.cutB);\n"
assert t.count(a) == 1 and t.count(b) == 1
t = t.replace(a, a + "    this.cutSide = back;\n")
t = t.replace(b, b + "      { const wf2 = want.x * fwd.x + want.z * fwd.z, lx = want.x - fwd.x * wf2, lz = want.z - fwd.z * wf2, ll = Math.hypot(lx, lz); if (ll > this.cutSide + 1e-9) want.addScaledVector({ x: lx, y: 0, z: lz }, this.cutSide / ll - 1); }\n")
open(p, 'w').write(t)
