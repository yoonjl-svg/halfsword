# 옆 박차기 시험 고침 C: 옛 내다보기(burstAhead)를 그대로 두되 다리 빠르기 한도를 알게 함. 쓰기: python3 mk_c.py <칸> C1|C2
#  C1 = 박찬 목표 빠르기 W 를 다리 빠르기 한도(legVRun)까지로 · C2 = C1 + 내다보는 가속을 박찬 배율 없이(GAIT.maxAccel)
import sys
p=sys.argv[1]+'/src/gait.js'; s=open(p,encoding='utf8').read()
a="    const W = w * k; // 박찬 목표 빠르기 (스틱 쪽 — 앞뒤 몫만이면 그 목표 쪽)"
assert s.count(a)==1
s=s.replace(a,"    const W = Math.min(w * k, this.legVRun()); // 박찬 목표 빠르기 — 다리 빠르기 한도까지 (시험 C)")
if sys.argv[2]=='C2':
    a="    const a = GAIT.maxAccel * GAIT.burstAccel;\n    const s = Math.sign(W - va);"
    assert s.count(a)==1
    s=s.replace(a,"    const a = GAIT.maxAccel;\n    const s = Math.sign(W - va);")
open(p,'w',encoding='utf8').write(s)
