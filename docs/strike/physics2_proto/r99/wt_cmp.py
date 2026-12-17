# wt_cmp.py — (읽기만) 걸으며 찌르기 가름(r69/wt_game.mjs · 8 판씩)의 요약 줄을 여러 칸에서 견줌: 첫 칸과 다른 값만 (tap0 묶음은 뺌)
#  python3 wt_cmp.py <이름=폴더> <이름=폴더> …   (폴더 = wt_aid_*.txt 가 있는 곳 · 첫 폴더가 바탕)
import sys, json, glob, os
D = [a.split('=', 1) for a in sys.argv[1:]]
same = 0; files = sorted(glob.glob(D[0][1] + '/wt_*.txt'))
for f in files:
    b = os.path.basename(f); row = {}
    for n, d in D:
        p = f"{d}/{b}"
        if not os.path.exists(p): continue
        L = [l for l in open(p) if l.startswith('{"weapon"')]
        if L: row[n] = json.loads(L[-1])
    base = row[D[0][0]]; out = []
    for k, v in base.items():
        if k == 'tap0': continue
        vals = [row[n].get(k) for n in row]
        if any(x != v for x in vals): out.append(f"{k} " + ' → '.join(str(x) for x in vals))
    if not out: same += 1
    print(' ', b.replace('wt_aid_', '').replace('.txt', ''), ' · '.join(out) if out else '요약 줄 같음')
print(f"# 장면 {len(files)} · 모든 칸에서 요약 줄이 같음 {same} · 칸 차례: " + ' → '.join(n for n, _ in D))
