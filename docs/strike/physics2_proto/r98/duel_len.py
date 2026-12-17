# duel_len.py — (읽기만 · 12/17 · 감사 쉰둘째 5) 결투 기록(r68/duel_tally.mjs 의 줄)에서 싸움 길이를 봄: 죽음이 난 결투 수 · 첫 죽음까지의 시간 · 죽음 없이 끝난 결투 · 넘어짐 · 상처
#  python3 duel_len.py <이름=결과 폴더(std)> …
import sys, json, glob, statistics as st
for a in sys.argv[1:]:
    name, d = a.split('=', 1); R = []
    for f in sorted(glob.glob(f"{d}/dt_aid_*.txt")):
        R += [json.loads(l) for l in open(f) if l.startswith('{')]
    t = [min(x for x in (r['tP'], r['tE']) if x is not None) for r in R if r['deadP'] or r['deadE']]
    q = st.quantiles(t, n=4) if len(t) > 3 else [None] * 3
    print(f"{name}: 결투 {len(R)} · 죽음이 난 결투 {len(t)}({100 * len(t) / len(R):.0f} %) · 죽음 없이 끝남 {len(R) - len(t)} · 둘 다 죽음 {sum(1 for r in R if r['deadP'] and r['deadE'])} · 첫 죽음까지 가운데 {st.median(t):.1f} s (사분 {q[0]:.1f} ~ {q[2]:.1f}) · 넘어짐 {sum(r['downsP'] + r['downsE'] for r in R)} · 상처 {sum(r['woundsP'] + r['woundsE'] for r in R)} · 세기 합 {sum(r['sevP'] + r['sevE'] for r in R):.0f}")
