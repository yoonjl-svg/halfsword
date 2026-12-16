# fall_split.py — (읽기만 · 12/16 · 감사 마흔여섯째 3 ㉡) 이미 있는 넘어짐 기록(tools/sim/fall_context.mjs 가 낸 fall_<칸>_<씨앗 밀기>.json)을 까닭 × 상황으로 가름. 새 싸움 없음.
#  python3 fall_split.py <폴더> <칸 이름표>   예: python3 fall_split.py $S/r85/cand cand   ·   python3 fall_split.py $S/r95/kn/std aid
import sys, json, glob, collections
d, tag = sys.argv[1], sys.argv[2]
F = []; fights = 0
for f in sorted(glob.glob(f"{d}/fall_{tag}_*.json")):
    j = json.load(open(f)); fights += j.get('fights', 0); F += j['falls']
N = len(F)
print(f"# {tag}: 싸움 {fights} 판 · 넘어짐 {N} 건(판마다 {N / max(1, fights):.2f}) · 제풀에 {sum(1 for r in F if r['self'])}")
def tab(title, key, top=10, rows=None):
    R = F if rows is None else rows
    C = collections.Counter(key(r) for r in R)
    print(f"## {title} [{len(R)} 건]: " + ' · '.join(f"{k} {v}({100 * v / N:.0f} %)" for k, v in C.most_common(top)))
tab('무기', lambda r: r['weapon'])
tab('까닭 표시(why)', lambda r: r['why'])
tab('제풀에 × 까닭', lambda r: ('제풀에 ' if r['self'] else '남 탓 ') + r['why'], 14)
def sit(r):
    # 넘어짐이 시작될 때의 상황을 한 낱말로 — 앞의 것이 먼저
    if r.get('afterGetup'): return '일어선 직후'
    if r.get('exh'): return '지친 몸'
    if not r['self'] and r.get('heavy'): return '세게 맞음'
    if not r['self'] and r.get('hit1s') and not r.get('bind1s'): return '맞음(1 s 안)'
    if not r['self'] and r.get('pushSum', 0) >= 5: return '밀림(밀친 힘 ≥ 5)'
    if r.get('bind1s') and r.get('strokeOnset') in (None, '', 'none'): return '칼 묶임(칼질 아님)'
    so = r.get('strokeOnset')
    if so not in (None, '', 'none'): return f"내 칼질 중({so})" + ('+묶임' if r.get('bind1s') else '')
    if r.get('walking'): return '걷는 중'
    return '서 있다'
tab('상황(시작 때)', sit, 16)
SELF = [r for r in F if r['self']]; OTH = [r for r in F if not r['self']]
tab('제풀에 넘어짐의 상황', sit, 12, SELF)
tab('남 탓 넘어짐의 상황', sit, 12, OTH)
for w in ('balance0', 'sit', 'tilt', 'footing', 'other', 'low'):
    tab(f"까닭 {w} 의 상황", sit, 7, [r for r in F if r['why'] == w])
tab('일어선 직후 넘어짐의 까닭', lambda r: ('제풀에 ' if r['self'] else '남 탓 ') + r['why'], 8, [r for r in F if r.get('afterGetup')])
tab('까닭 × 무기', lambda r: r['why'] + ' ' + r['weapon'], 12)
tab('상대와의 거리(가장 가까웠던)', lambda r: '붙음 < 1.0' if r.get('distMin', 9) < 1.0 else '칼 거리 1.0 ~ 1.8' if r.get('distMin', 9) < 1.8 else '멀리 ≥ 1.8', 4)
tab('시작 때 골반 빠르기', lambda r: '섬 < 0.3' if r.get('vOn', 0) < 0.3 else '걷는 0.3 ~ 1.2' if r.get('vOn', 0) < 1.2 else '빠름 ≥ 1.2', 4)
