# gate_cmp.py — (읽기만 · 12/26 · 감사 예순다섯째 1 ㉡) 달아남 제동의 '안 쓰는 때'를 문마다 넣고 뺀 칸들을 긴칼 숙련 5 칸(r78/mord_chain.mjs 의 줄)에서 견줌
#  python3 gate_cmp.py <결과 뿌리>   (그 아래 b · vh · vhb · vhf · vhr · v4 폴더에 ls5_h0_<씨앗>.json — 일 목록 r99/gate_jobs.txt)
#   b = 본판(발 고침 든 것) · vh = 제동 + 판 시작 정지만 · vhb = + 내가 밀치는 중 · vhf = + 상대가 나를 밀치는 중 · vhr = + 칼 씨름에 무너진 동안 · v4 = 넷 다
#  모든 칸에 다 있는 씨앗 묶음만 더함. 자 = |a − b| > 2√(a + b) (a + b ≥ 20) — 문 하나의 값은 vh 와, vh 는 b 와 견줌.
import sys, json, glob, os, math, collections
root = sys.argv[1]
V = ['b', 'vh', 'vhb', 'vhf', 'vhr', 'v4']
NAME = {'b': '본판', 'vh': '정지만', 'vhb': '+밀치는 중', 'vhf': '+밀리는 중', 'vhr': '+칼 씨름', 'v4': '넷 다'}
def seeds(c): return {int(os.path.basename(f)[7:-5]) for f in glob.glob(f"{root}/{c}/ls5_h0_*.json") if os.path.getsize(f) > 0}
common = sorted(set.intersection(*[seeds(c) for c in V]))
def flat(o, pre=''):
    out = {}
    if isinstance(o, dict):
        for k, v in o.items(): out.update(flat(v, pre + k + '.'))
    elif isinstance(o, (int, float)) and not isinstance(o, bool): out[pre[:-1]] = o
    return out
T = {}
for c in V:
    t = collections.Counter()
    for s in common:
        for l in open(f"{root}/{c}/ls5_h0_{s}.json"):
            if l.startswith('{'):
                for k, v in flat(json.loads(l)).items():
                    if k not in ('seed', 'seeds', 'hold', 'mix') and v >= 0: t[k] += v
    T[c] = t
def over(a, b): return a + b >= 20 and abs(a - b) > 2 * math.sqrt(a + b)
print(f"# 긴칼 독일 숙련 5 · 씨앗 묶음 {len(common)} 개(판 {int(T['b']['fights'])} 씩) · 칸: " + ' · '.join(NAME[c] for c in V) + "   (* = 자 넘음 — 문 하나와 넷 다는 '정지만'과, '정지만'은 본판과 견줌)")
KEY = ['falls', 'fallsSelf', 'deaths', 'shoves', 'bargeStep', 'press', 'endFall', 'endPlain', 'endShove', 'fallsIn', 'fallsAfter', 'hiltOther', 'hiltHead', 'wBlunt', 'atk']
def row(k):
    cells = []
    for c in V:
        ref = 'b' if c == 'vh' else 'vh'
        v = T[c].get(k, 0); mark = '*' if c != 'b' and over(v, T[ref].get(k, 0)) else ''
        cells.append(f"{v:g}{mark}")
    return f"  {k:22s} " + ' · '.join(cells)
for k in KEY:
    if any(k in T[c] for c in V): print(row(k))
rest = [k for k in sorted(set().union(*[set(T[c]) for c in V])) if k not in KEY and k not in ('fights', 'simS', 'outS') and any(over(T[c].get(k, 0), T['b' if c == 'vh' else 'vh'].get(k, 0)) for c in V if c != 'b')]
print("# 그 밖에 자를 넘는 셈: " + ('없음' if not rest else ''))
for k in rest: print(row(k))
# 문 하나가 싸움을 바꾸는가: '정지만'과 글자까지 같은 씨앗 묶음 수
def same(c):
    n = 0
    for s in common:
        a = json.loads(open(f"{root}/vh/ls5_h0_{s}.json").readline()); b = json.loads(open(f"{root}/{c}/ls5_h0_{s}.json").readline())
        a.pop('root', None); b.pop('root', None); n += a == b
    return n
print("# '정지만'과 값이 모두 같은 씨앗 묶음: " + ' · '.join(f"{NAME[c]} {same(c)}/{len(common)}" for c in ('vhb', 'vhf', 'vhr', 'v4')))
