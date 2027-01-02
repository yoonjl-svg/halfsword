# 3 바퀴 whymiss 원본을 표로: python3 read3.py <원본 폴더> <앞글자> 꼴…   (파일 = <폴더>/<앞글자>_<꼴>_<씨앗>.json)
import json,glob,sys
D,P,*K=sys.argv[1:]
RE=dict(german=1.8,italian=1.98,iberian=2.01,japanese=1.28,chinese=1.5);BN=[(-9,-.6),(-.6,-.4),(-.4,-.2),(-.2,0),(0,.2),(.2,.4),(.4,9)]
load=lambda k:[x for p in sorted(glob.glob(f'{D}/{P}_{k}_*-*.json')) for x in json.load(open(p))]
cuts=lambda R:[dict(c,s=x['cell'].split(':')[0]) for x in R for c in x['cuts']]
binof=lambda C:[[c for c in C if c.get('dFast') is not None and a<=c['dFast']-RE[c['s']]<b] for a,b in BN]
W=[len(q) for q in binof(cuts(load('land3')))]
def std(C):
    b=binof(C);n=sum(W) or 1;r=v=0
    for w,q in zip(W,b):
        if not q: continue
        p=sum(c['judged'] for c in q)/len(q);r+=w/n*p;v+=(w/n)**2*max(p*(1-p),.02)/len(q)
    m=[c for q in b[2:5] for c in q];return f"{100*r:.0f} ± {100*v**.5:.0f}",f"{100*sum(c['judged'] for c in m)/max(1,len(m)):.0f} ({len(m)})"
print('| 꼴 | 판 | 벤 수 | 닿은 몫 | 제대로 맞은 몫 | **거리를 맞춘 몫** | 칼끝 거리 −0.4 ~ +0.2 m | 독 · 이 · 베 · 일 · 동 % | 1.4 ~ 1.7 m | 1.7 ~ 2.0 m | 2.0 ~ 2.4 m | 앞으로 5 ~ 45 cm 모자람 | 이김 · 짐 | 봇 · 상대 넘어짐 | 준 · 받은 상처(판마다) |');print('|'+'---|'*15)
for k in K:
    R=[x for p in sorted(glob.glob(f'{D}/{P}_{k}_*-*.json')) for x in json.load(open(p))];C=[dict(c,s=x['cell'].split(':')[0]) for x in R for c in x['cuts']]
    if not C: continue
    J='judged' if 'judged' in C[0] else 'hit';f=lambda q,J=J:f'{100*sum(c[J] for c in q)/max(1,len(q)):.0f}';b=lambda a,z:(lambda q:f'{f(q)} ({len(q)})')([c for c in C if a<=c['d']<z]);m=[c for c in C if not c['hit'] and c.get('sh') is not None and c['gap']>.05 and .05<c['sh']<=.45]
    print(f'| {k} | {len(R)} | {len(C)} | {f(C,"hit")} | {f(C)} | **{std(C)[0]}** | {std(C)[1]} | '+' · '.join(f([c for c in C if c['s']==s]) for s in('german','italian','iberian','japanese','chinese'))+f' | {b(1.4,1.7)} | {b(1.7,2.0)} | {b(2.0,2.4)} | {len(m)} | {sum(x["win"] for x in R)} · {sum(x["lose"] for x in R)} | {sum(x["falls"]["P"] for x in R)} · {sum(x["falls"]["A"] for x in R)} | {sum(x["dealt"] for x in R)/len(R):.2f} · {sum(x["recv"] for x in R)/len(R):.2f} |')
