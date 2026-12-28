#!/usr/bin/env python3
# 밸런스 재기 모음 — ai_ring_measure(유파 고리 · 숙련 2 · 4 · 6) + prof_gap_measure(숙련도 격차 2:4 · 4:6 · 2:6)
#  python3 agg.py <balrun 폴더>   (head = 지금 본판 · base = 12/15 본판)
import json, glob, math, sys, os
R = sys.argv[1]
KO = {'german': '독일', 'italian': '이탈리아', 'iberian': '이베리아', 'japanese': '일본', 'chinese': '동방'}
SCH = ['german', 'italian', 'iberian', 'japanese', 'chinese']
RING = [('japanese', 'german'), ('german', 'italian'), ('italian', 'chinese'), ('chinese', 'iberian'), ('iberian', 'japanese')]
EVEN = [('japanese', 'italian'), ('japanese', 'chinese'), ('german', 'chinese'), ('german', 'iberian'), ('italian', 'iberian')]

def wilson(k, n, z=1.96):
    if n == 0: return (0, 0)
    p = k / n; d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (100 * (c - h), 100 * (c + h))

def load(tag, pat):
    rows = []
    for f in sorted(glob.glob(os.path.join(R, tag, pat))):
        rows += json.load(open(f))
    return rows

def share(w, d, n): return 100 * (w + 0.5 * d) / n if n else float('nan')
def se(p, n): return math.sqrt(max(p * (100 - p), 1e-9) / n) if n else 0
def sse(w, d, n):
    # 판 점수(승 1 · 무 ½ · 패 0)의 표준오차 (%p) — 비긴 판이 많으면 이항보다 작다
    if not n: return 0
    p = (w + 0.5 * d) / n; v = max((w + 0.25 * d) / n - p * p, 1e-9)
    return 100 * math.sqrt(v / n)
def ci95(p, s): return (max(0, p - 1.96 * s), min(100, p + 1.96 * s))
def clear(ci, lo, hi): return ' (뚜렷)' if ci[1] < lo or ci[0] > hi else ''
Z = []
def mark(p, lo, hi): return '안' if lo <= p <= hi else ('위' if p > hi else '아래')

ring = {t: load(t, 'ring_p*_s*.json') for t in ('head', 'base')}
gap = {t: load(t, 'gap_*.json') for t in ('head', 'base')}
print(f"# 판 수: 고리 head {len(ring['head'])} · base {len(ring['base'])} / 격차 head {len(gap['head'])} · base {len(gap['base'])}")

def ring_cell(rows, a, b, prof):
    rs = [r for r in rows if r['a'] == a and r['b'] == b and r.get('prof') == prof]
    w = sum(1 for r in rs if r['win']); l = sum(1 for r in rs if r['lose']); n = len(rs); d = n - w - l
    return w, d, l, n

print('\n## 1. 유파 고리 — 앞 쪽의 이김 몫 (이김 + 비김 ½ · 칸마다 48 판 · 30 s) · 목표: 고리 55 ~ 85 % · 나머지 35 ~ 65 %')
for prof in (2, 4, 6):
    print(f'\n### 숙련 {prof}')
    print('| 짝 | 목표 | 지금 본판 (승 · 무 · 패) | 95 % 구간 | 목표 안? | 12/15 본판 | 바뀜 (%p) | 잡음 밖? (표준오차의 몇 배) |')
    print('|---|---|---|---|---|---|---|---|')
    inband = {'head': 0, 'base': 0}
    for kind, pairs, lo, hi in (('고리', RING, 55, 85), ('나머지', EVEN, 35, 65)):
        for a, b in pairs:
            w, d, l, n = ring_cell(ring['head'], a, b, prof); p = share(w, d, n)
            w0, d0, l0, n0 = ring_cell(ring['base'], a, b, prof); p0 = share(w0, d0, n0)
            ci = ci95(p, sse(w, d, n))
            dlt = p - p0; s = math.sqrt(sse(w, d, n) ** 2 + sse(w0, d0, n0) ** 2) if n and n0 else 0
            Z.append((f'고리 숙련 {prof} {KO[a]} 대 {KO[b]}', dlt, dlt / s if s else 0))
            inband['head'] += lo <= p <= hi; inband['base'] += lo <= p0 <= hi
            print(f"| {KO[a]} 대 {KO[b]} ({kind}) | {lo} ~ {hi} | {p:.0f} % ({w} · {d} · {l}) | {ci[0]:.0f} ~ {ci[1]:.0f} | {mark(p, lo, hi)}{clear(ci, lo, hi)} | {p0:.0f} % ({w0} · {d0} · {l0}) | {dlt:+.0f} | {'예' if s and abs(dlt) > 2 * s else '아니오'} ({dlt / s:+.1f}) |")
    print(f"- 목표 안 짝: 지금 {inband['head']} / 10 · 12/15 {inband['base']} / 10")
    # 유파마다 합
    print('\n| 유파 | 지금 이김 몫 ± 표준오차 (판) | 무 몫 | 12/15 | 바뀜 |')
    print('|---|---|---|---|---|')
    for s_ in SCH:
        out = []
        for t in ('head', 'base'):
            W = D = N = 0
            for r in ring[t]:
                if r.get('prof') != prof: continue
                if r['a'] == s_: W += r['win']; D += (not r['win'] and not r['lose']); N += 1
                elif r['b'] == s_: W += r['lose']; D += (not r['win'] and not r['lose']); N += 1
            out.append((share(W, D, N), 100 * D / N if N else 0, N, sse(W, D, N)))
        print(f"| {KO[s_]} | {out[0][0]:.0f} ± {out[0][3]:.1f} % ({out[0][2]}) | {out[0][1]:.0f} % | {out[1][0]:.0f} % | {out[0][0] - out[1][0]:+.0f} |")

print('\n## 2. 숙련도 격차 — 같은 유파 거울 · 높은 쪽의 이김 몫 (이김 + 비김 ½ · 유파마다 48 판 · 60 s) · 목표: 2:4 · 4:6 65 ~ 85 % · 2:6 85 ~ 95 %')
TG = {'2:4': (65, 85), '4:6': (65, 85), '2:6': (85, 95)}
def gap_cell(rows, key, school=None):
    lo_, hi_ = map(int, key.split(':'))
    rs = [r for r in rows if r['lo'] == lo_ and r['hi'] == hi_ and (school is None or r['school'] == school)]
    w = sum(1 for r in rs if r['result'] == 'hi'); l = sum(1 for r in rs if r['result'] == 'lo'); n = len(rs); d = n - w - l
    return w, d, l, n, (sum(r['endT'] for r in rs) / n if n else 0)
print('| 짝 | 유파 | 목표 | 지금 본판 (승 · 무 · 패) | 95 % 구간 | 목표 안? | 평균 끝 (s) | 12/15 본판 | 바뀜 (%p) | 잡음 밖? (표준오차의 몇 배) |')
print('|---|---|---|---|---|---|---|---|---|---|')
for key in ('2:4', '4:6', '2:6'):
    lo, hi = TG[key]
    for school in [None] + SCH:
        w, d, l, n, e = gap_cell(gap['head'], key, school); p = share(w, d, n)
        w0, d0, l0, n0, e0 = gap_cell(gap['base'], key, school); p0 = share(w0, d0, n0)
        ci = ci95(p, sse(w, d, n)); dlt = p - p0; s = math.sqrt(sse(w, d, n) ** 2 + sse(w0, d0, n0) ** 2) if n and n0 else 0
        if school is not None: Z.append((f'격차 {key} {KO[school]}', dlt, dlt / s if s else 0))
        print(f"| {key} | {'**모두**' if school is None else KO[school]} | {lo} ~ {hi} | {p:.0f} % ({w} · {d} · {l}) | {ci[0]:.0f} ~ {ci[1]:.0f} | {mark(p, lo, hi)}{clear(ci, lo, hi)} | {e:.0f} | {p0:.0f} % ({w0} · {d0} · {l0}) | {dlt:+.0f} | {'예' if s and abs(dlt) > 2 * s else '아니오'} ({dlt / s:+.1f}) |")

print('\n## 3. 판이 끝난 까닭 — 격차 판의 쓰러진 쪽 (지금 본판 / 12/15)')
for t in ('head', 'base'):
    c = {}
    for r in gap[t]:
        for k in ('hiCause', 'loCause'):
            if r.get(k): c[r[k]] = c.get(r[k], 0) + 1
    tot = sum(c.values()); dr = sum(1 for r in gap[t] if r['result'] == 'draw')
    print(f"- {t}: " + ' · '.join(f"{k} {v}" for k, v in sorted(c.items(), key=lambda x: -x[1])) + f" · 쓰러진 몸 {tot} · 비긴 판 {dr} / {len(gap[t])}")

print('\n## 4. 12/15 와 견줌 — 칸 마흔여덟을 통틀어')
big = [z for z in Z if abs(z[2]) > 2]
print(f"- 견준 칸 {len(Z)} · 표준오차 두 배를 넘은 칸 {len(big)} (우연만으로도 {0.0455 * len(Z):.1f} 칸쯤 나옴): " + ' · '.join(f"{n} {d:+.0f} %p ({z:+.1f})" for n, d, z in big))
print(f"- 바뀜 제곱 합 (표준오차 단위) {sum(z[2] ** 2 for z in Z):.0f} — 바뀐 게 없으면 {len(Z)} ± {2 * math.sqrt(2 * len(Z)):.0f} 언저리")
print(f"- 바뀜의 평균 {sum(z[1] for z in Z) / len(Z):+.1f} %p")
