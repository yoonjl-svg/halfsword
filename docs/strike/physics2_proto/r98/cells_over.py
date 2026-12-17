# cells_over.py — (읽기만 · 12/17) 여섯 칸(r78/mord_chain.mjs 의 줄)의 모든 셈을 두 칸에서 더해, 넘어짐 · 제풀에 · 죽음과 자(|a − b| > 2√(a + b) · a + b ≥ 20)를 넘는 셈 전부를 적음 — 빠지는 칸 없이
#  python3 cells_over.py <바탕 cells 폴더> <후보 cells 폴더>
import sys, json, glob, math, collections
A, B = sys.argv[1], sys.argv[2]
def tot(d, p):
    t = collections.Counter(); n = 0
    for f in sorted(glob.glob(f"{d}/{p}_h0_*.json")):
        for l in open(f):
            if l.startswith('{'):
                j = json.loads(l); n += j.get('fights', 0)
                for k, v in j.items():
                    if isinstance(v, (int, float)) and not isinstance(v, bool) and k not in ('fights', 'seed', 'seeds', 'hold', 'mix') and v >= 0: t[k] += v
    return t, n
for p in ('ls5', 'lsd', 'rap', 'zw', 'uch', 'mix'):
    a, na = tot(A, p); b, nb = tot(B, p)
    over = [f"{k} {a[k]:g} → {b[k]:g}" for k in sorted(set(a) | set(b)) if a[k] + b[k] >= 20 and abs(a[k] - b[k]) > 2 * math.sqrt(a[k] + b[k])]
    print(f"# {p} ({na} → {nb} 판): 넘어짐 {a['falls']:g} → {b['falls']:g} · 제풀에 {a['fallsSelf']:g} → {b['fallsSelf']:g} · 죽음 {a['deaths']:g} → {b['deaths']:g} · 잰 시간 {a['simS']:.0f} → {b['simS']:.0f} s")
    print("   자 넘음: " + (' · '.join(over) if over else '없음'))
