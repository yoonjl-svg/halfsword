# scr_cmp.py — (읽기만) 동작 가름(8 판씩)의 요약 줄을 두 칸에서 견줌: 글자까지 같은 줄 · 다른 줄 · 넘어진 판
#  python3 scr_cmp.py <바탕 폴더> <후보 폴더>
import sys, json, glob, os, collections
b, c = sys.argv[1], sys.argv[2]
def rows(d):
    out = {}
    for f in sorted(glob.glob(d + '/*.txt')):
        L = [l for l in open(f) if l.startswith('{"act"')]
        out[os.path.basename(f)] = [json.loads(l) for l in L]
    return out
B, C = rows(b), rows(c)
same = diff = 0; fb = collections.Counter(); fc = collections.Counter(); nb = collections.Counter(); D = []
for k in sorted(B):
    rb, rc = B[k], C.get(k, [])
    for i, x in enumerate(rb):
        y = rc[i] if i < len(rc) else None
        w = x.get('weapon'); fb[w] += x.get('falls', 0); nb[w] += x.get('n', 0)
        if y is None: D.append((k, x, None)); diff += 1; continue
        fc[w] += y.get('falls', 0)
        if json.dumps(x, sort_keys=True) == json.dumps(y, sort_keys=True): same += 1
        else: diff += 1; D.append((k, x, y))
print(f"요약 줄 {same + diff} · 글자까지 같음 {same} · 다름 {diff}")
print('넘어진 판(바탕 → 후보 / 판): ' + ' · '.join(f"{w} {fb[w]} → {fc[w]} / {nb[w]}" for w in sorted(nb)))
for k, x, y in D:
    if y is None: print('  없음', k); continue
    ch = [f"{q} {x.get(q)} → {y.get(q)}" for q in ('falls', 'vMean', 'vTop', 'done', 'bursts', 'fallsAt') if x.get(q) != y.get(q)]
    oth = [q for q in x if q not in ('falls', 'vMean', 'vTop', 'done', 'bursts', 'fallsAt') and x.get(q) != y.get(q)]
    print(f"  {k.replace('_aid', '').replace('.txt', ''):28} " + ' · '.join(ch) + (' · 그 밖 ' + ','.join(oth) if oth else ''))
