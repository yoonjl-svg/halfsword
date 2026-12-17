# cell_cmp.py — (읽기만) 두 칸의 넘어짐 요약(fall_mech --out)을 나란히: 합 · 판정 · 기계 원인 · 무기 · 제 탓
#  python3 cell_cmp.py <이름=요약 json> <이름=요약 json> …   (첫 칸이 견줌의 바탕 · 잡음 밖 = |a − b| > 2√(a + b))
import sys, json, collections, math
cells = [(a.split('=')[0], json.load(open(a.split('=')[1]))) for a in sys.argv[1:]]
C = collections.Counter
def cnt(j, key): return C(key(r) for r in j['rows'])
def line(title, key, order=None):
    cs = [cnt(j, key) for _, j in cells]
    keys = order or [k for k, _ in sum(cs, C()).most_common()]
    for k in keys:
        v = [c.get(k, 0) for c in cs]
        mark = ''.join(' *' if abs(v[0] - x) > 2 * math.sqrt(v[0] + x) else '' for x in v[1:])
        print(f"  {title} {str(k):12} " + ' → '.join(f"{x:4d}" for x in v) + mark)
print('칸: ' + ' → '.join(n for n, _ in cells) + '   (* = 잡음 밖)')
print('  싸움 ' + ' → '.join(str(j['fights']) for _, j in cells) + ' · 따로 일어난 넘어짐 ' + ' → '.join(str(len(j['rows'])) for _, j in cells))
line('제 탓', lambda r: '제 탓' if r['self'] else '상대 탓', ['제 탓', '상대 탓'])
line('상처', lambda r: '상처 뒤' if r.get('wound') else '상처 없음', ['상처 없음', '상처 뒤'])
line('무기', lambda r: r['weapon'])
line('판정', lambda r: r['why'])
line('기계', lambda r: r['mech']['cause'])
