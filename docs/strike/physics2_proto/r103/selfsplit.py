# selfsplit.py — (읽기만) 표준 싸움의 제풀에 넘어짐을 상황 · 가던 쪽으로 가름: 본판(c6) · 출발만 2(c8) · 고침만(s1)  —  S=<임시 뿌리> python3 docs/strike/physics2_proto/r103/selfsplit.py (저장소 뿌리에서)
import re,sys,json,glob,collections
src=open('docs/strike/physics2_proto/r97/fall_cross.py').read().split("FA, fa, sa")[0]
sys.argv=['x','a','b']; exec(src)
import os; S=os.environ['S']+'/w/'
D={n:load(S+d+'/std')[0] for n,d in (('본판','c6'),('출발만','c8'),('고침만','s1'))}
print({n:len(v) for n,v in D.items()})
for t,key in (('상황 제풀에',sit),('쪽 제풀에',move)):
    print('##',t); C={n:collections.Counter(key(r) for r in v if r['self']) for n,v in D.items()}
    for k in sorted(set().union(*C.values()),key=lambda k:-C['본판'][k]): print(k,[C[n][k] for n in D])
print('일어선 직후 all/self/sit',{n:(sum(1 for r in v if r.get('afterGetup')),sum(1 for r in v if r.get('afterGetup') and r['self']),sum(1 for r in v if r.get('afterGetup') and r['why']=='sit')) for n,v in D.items()})
print('일어선 직후 무기',{n:dict(collections.Counter(r['weapon'] for r in v if r.get('afterGetup'))) for n,v in D.items()})
print('일어선 직후 쪽',{n:dict(collections.Counter(move(r) for r in v if r.get('afterGetup'))) for n,v in D.items()})
