# fall_cross.py — (읽기만 · 12/17 · 감사 마흔아홉째 3) 넘어짐 기록(tools/sim/fall_context.mjs 의 fall_aid_*.json)을 '상황 × 까닭' 표로 — 두 칸을 나란히(바탕 → 후보)
#  python3 fall_cross.py <바탕 결과 폴더(std)> <후보 결과 폴더(std)> [바탕 이름] [후보 이름]
import sys, json, glob, collections
A, B = sys.argv[1], sys.argv[2]
na, nb = (sys.argv[3], sys.argv[4]) if len(sys.argv) >= 5 else ('바탕', '후보')
def load(d):
    F = []; fights = 0; stand = 0
    for f in sorted(glob.glob(f"{d}/fall_aid_*.json")):
        j = json.load(open(f)); fights += j['fights']; stand += j['bodyMin']['stand']; F += j['falls']
    return F, fights, stand
def sit(r):
    # 넘어짐이 시작될 때의 상황 — 앞의 것이 먼저 (r96/fall_split.py 의 가름을 여덟 묶음으로 모음)
    if r.get('afterGetup'): return '일어선 직후'
    if r.get('exh'): return '탈진한 몸'
    if not r['self'] and r.get('heavy'): return '세게 맞음'
    if not r['self'] and r.get('hit1s') and not r.get('bind1s'): return '맞음(1 s 안)'
    if not r['self'] and r.get('pushSum', 0) >= 5: return '밀림'
    if r.get('bind1s'): return '칼 맞댐 중'
    so = r.get('strokeOnset')
    if so in ('windup',): return '내 칼질 — 올리는 중'
    if so in ('withdraw',): return '내 칼질 — 거두는 중'
    if so not in (None, '', 'none', 'idle'): return '내 칼질 — 그 밖'
    return '칼질 없이 걷거나 섬'
def move(r):
    v = r.get('vfOn'); s = r.get('vrOn')
    if v is None: return '모름'
    if v < -0.3: return '뒤로 가던 중'
    if v > 0.3: return '앞으로 가던 중'
    if s is not None and abs(s) > 0.3: return '옆으로 가던 중'
    return '거의 섬'
def stam(r):
    v = r.get('stamOn')
    if v is None: return '모름'
    return '기력 0 아래(지침)' if v < 0 else '기력 0 ~ 50' if v < 50 else '기력 50 위'
FA, fa, sa = load(A); FB, fb, sb = load(B)
WHY = ['sit', 'tilt', 'footing', 'other', 'low', 'balance0', 'legs']
print(f"# {na}: 싸움 {fa} 판 · 넘어짐 {len(FA)} · 제풀에 {sum(1 for r in FA if r['self'])} · 선 몸 {sa:.0f} 분  /  {nb}: 싸움 {fb} 판 · 넘어짐 {len(FB)} · 제풀에 {sum(1 for r in FB if r['self'])} · 선 몸 {sb:.0f} 분")
def cross(title, key):
    ca = collections.Counter((key(r), r['why']) for r in FA); cb = collections.Counter((key(r), r['why']) for r in FB)
    ta = collections.Counter(key(r) for r in FA); tb = collections.Counter(key(r) for r in FB)
    print(f"\n## {title} × 까닭 ({na} → {nb})")
    print('| 상황 | 합 | ' + ' | '.join(WHY) + ' |')
    print('|---|---|' + '---|' * len(WHY))
    for k in sorted(set(ta) | set(tb), key=lambda k: -ta[k]):
        print(f"| {k} | {ta[k]} → {tb[k]} | " + ' | '.join(f"{ca[(k, w)]} → {cb[(k, w)]}" for w in WHY) + ' |')
    wa = collections.Counter(r['why'] for r in FA); wb = collections.Counter(r['why'] for r in FB)
    print(f"| 합 | {len(FA)} → {len(FB)} | " + ' | '.join(f"{wa[w]} → {wb[w]}" for w in WHY) + ' |')
cross('상황', sit)
cross('시작 때 몸이 가던 쪽', move)
cross('시작 때 기력', stam)
cross('무기', lambda r: r['weapon'])
cross('제풀에 / 남 탓', lambda r: '제풀에' if r['self'] else '남 탓')
