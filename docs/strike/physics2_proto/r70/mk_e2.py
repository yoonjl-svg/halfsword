# 옆 박차기 시험 고침 E: 선 채로 건 박차기의 첫 발은 캡처 점 디딤(독일 박찬 걸음과 같은 길) · 걷다 건 옆 박차기(sideDash)만 옛 내다보기 — 그 내다보기는 다리 빠르기 한도까지만.
#  쓰기: python3 mk_e2.py <칸>
import sys
p=sys.argv[1]+'/src/gait.js'; s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert s.count(a)==1, (s.count(a), a[:60])
    s=s.replace(a,b)
rep("    const W = w * k; // 박찬 목표 빠르기 (스틱 쪽 — 앞뒤 몫만이면 그 목표 쪽)",
    "    const W = Math.min(w * k, this.legVRun()); // 박찬 목표 빠르기 — 다리 빠르기 한도까지 (시험 E)")
rep("    this.burst = { fore: 0, side: Math.sign(side), lat: 1 };\n    return true;",
    "    this.burst = { fore: 0, side: Math.sign(side), lat: 1, dash: true };\n    return true;")
rep("        this.fastSide = B.side;\n        this.rhyTrail = !!PR;\n        this.burstStep = true;",
    "        this.fastSide = B.side;\n        this.fastDash = !!B.dash; // 걷다 건 옆 박차기인가 (시험 E)\n        this.rhyTrail = !!PR;\n        this.burstStep = true;")
rep("      const bl = l === this.burstLeg && !this.kickNow();",
    "      const bl = l === this.burstLeg && !this.kickNow() && !!this.fastDash;")
open(p,'w',encoding='utf8').write(s)
