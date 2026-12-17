# four_cells.py — (읽기만 · 12/17 · 감사 쉰한째 2) AI 의 뒷걸음 어림을 고친 칸의 작은 묶음을 네 칸으로 나란히: 표준 576 판(씨앗 7000 ~ 7599 — fall_context 12 묶음)과 츠바이핸더끼리 192 판(mord_chain 12 묶음)
#  python3 four_cells.py <이름=결과 폴더> …   (결과 폴더 = std · cells 를 가진 곳 · 없는 묶음은 '없음'으로 적음)
import sys, json, glob, os, collections, math
OFF = [7000 + 50 * i for i in range(12)]
def std(d):
    F = []; n = 0; got = 0
    for o in OFF:
        p = f"{d}/std/fall_aid_{o}.json"
        if not os.path.exists(p): continue
        j = json.load(open(p)); F += j['falls']; n += j['fights']; got += 1
    back = lambda r: (r.get('vfOn') or 0) < -0.3
    return dict(blocks=got, fights=n, falls=len(F), self=sum(1 for r in F if r['self']), getup=sum(1 for r in F if r.get('afterGetup')), getupSit=sum(1 for r in F if r.get('afterGetup') and r['why'] == 'sit'),
                back=sum(1 for r in F if back(r)), backSit=sum(1 for r in F if back(r) and r['why'] == 'sit'), sit=sum(1 for r in F if r['why'] == 'sit'), tilt=sum(1 for r in F if r['why'] == 'tilt'), footing=sum(1 for r in F if r['why'] == 'footing'), bal=sum(1 for r in F if r['why'] == 'balance0'))
def zw(d):
    t = collections.Counter(); n = 0
    for f in sorted(glob.glob(f"{d}/cells/zw_h0_*.json")):
        for l in open(f):
            if l.startswith('{'):
                j = json.loads(l); n += j.get('fights', 0)
                for k in ('falls', 'fallsSelf', 'deaths', 'atk', 'simS'): t[k] += j.get(k, 0)
    return dict(fights=n, **t)
cells = [a.split('=', 1) for a in sys.argv[1:]]
S = {n: std(d) for n, d in cells}; Z = {n: zw(d) for n, d in cells}
print('## 표준 싸움(씨앗 7000 ~ 7599)')
print('| 칸 | 판 | 넘어짐 | 제풀에 | 일어선 직후 | 그 가운데 주저앉음 | 뒤로 가던 중 | 그 가운데 주저앉음 | sit | tilt | footing | balance0 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
for n, _ in cells:
    s = S[n]; print(f"| {n} | {s['fights']} | {s['falls']} | {s['self']} | {s['getup']} | {s['getupSit']} | {s['back']} | {s['backSit']} | {s['sit']} | {s['tilt']} | {s['footing']} | {s['bal']} |")
print('\n## 츠바이핸더끼리(192 판)')
print('| 칸 | 판 | 넘어짐 | 제풀에 | 죽음 | 공격 수 | 잰 시간 s | 제풀에 ÷ 100 s |')
print('|---|---|---|---|---|---|---|---|')
for n, _ in cells:
    z = Z[n]; print(f"| {n} | {z['fights']} | {z['falls']} | {z['fallsSelf']} | {z['deaths']} | {z['atk']} | {z['simS']:.0f} | {100 * z['fallsSelf'] / max(1, z['simS']):.2f} |")
