# pom_sum.py — (읽기만) pom_scan.mjs 의 줄을 칸마다 모음: python3 pom_sum.py <폴더> <칸 …> (파일 = <칸>_<번호>.txt)
import json,glob,sys,collections,math
d=sys.argv[1]; V=sys.argv[2:]; ok={}
for c in V:
    R=[json.loads(l) for f in glob.glob(f"{d}/{c}_*.txt") for l in open(f) if l.startswith('{')]
    t=collections.Counter(r['why'] for r in R); ok[c]=t['ok']
    print(f"  {c:4s} 장면 {len(R)} · 다 섬 {t['ok']} · 안 냄 {t['nofire']} · 누르기 없음 {t['nopress']} · 낼 때 멂 {t['far']} · 낸 뒤 넘어짐 {t['fell']} · 머리 아님 {t['nohead']} · 사이 어긋남 {t['gap']} · 눌리는 몸에 제동 스텝 {sum(r['aid'] for r in R)} · 내기 앞에 상대 넘어짐 {sum(r['foeDown'] for r in R)}")
