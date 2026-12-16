# speed_sum.py — speed_table.mjs 의 줄(JSON)을 모아 빠르기 표를 냄: 각본 × 무기마다 '옛 몸 · 지금 · 고친 뒤'의 3 ~ 6 s 평균 빠르기(m/s)와 넘어진 판 수
#  python3 speed_sum.py <결과 폴더> [옛 몸 이름=old] [지금 이름=st] [고친 뒤 이름=c5]
import sys, json, glob, os
d = sys.argv[1]
cells = sys.argv[2:5] if len(sys.argv) >= 5 else ['old', 'st', 'c5']
names = ['옛 몸', '지금', '고친 뒤']
rows = {}
for f in glob.glob(os.path.join(d, '*.jsonl')):
    for line in open(f):
        if not line.startswith('{'):
            continue
        j = json.loads(line)
        rows.setdefault((j['name'], j['w'], j['cell']), []).append(j)
order = ['fwd', 'back', 'side', 'tire1', 'tire2', 'plate', 'tire1Plate', 'tire1Back', 'tire2Back', 'plateBack']
label = {'fwd': '앞(성한 몸)', 'back': '뒷걸음', 'side': '옆걸음', 'tire1': '지침 · 앞', 'tire2': '크게 지침 · 앞', 'plate': '판금 · 앞', 'tire1Plate': '지침 + 판금 · 앞',
         'tire1Back': '지침 · 뒷걸음', 'tire2Back': '크게 지침 · 뒷걸음', 'plateBack': '판금 · 뒷걸음'}
weapons = ['longsword', 'rapier', 'zweihander', 'uchigatana']
def cell(name, w, c):
    r = rows.get((name, w, c))
    if not r:
        return None, 0, 0
    ok = [x['v36'] for x in r if not x['fell'] and x['v36'] is not None]
    return (sum(ok) / len(ok) if ok else None), sum(1 for x in r if x['fell']), len(r)
print('각본 | 무기 | 옛 몸 m/s (넘어짐) | 지금 | 고친 뒤 | 고친 뒤 ÷ 지금 | 고친 뒤 ÷ 옛 몸')
tot = {c: [0, 0] for c in cells}
for name in order:
    for w in weapons:
        vals = [cell(name, w, c) for c in cells]
        if all(v[2] == 0 for v in vals):
            continue
        for c, v in zip(cells, vals):
            tot[c][0] += v[1]; tot[c][1] += v[2]
        s = [('%.2f (%d/%d)' % (v[0], v[1], v[2])) if v[0] is not None else ('- (%d/%d)' % (v[1], v[2])) for v in vals]
        o, n, a = (v[0] for v in vals)
        r1 = '%.2f' % (a / n) if a and n else '-'
        r2 = '%.2f' % (a / o) if a and o else '-'
        print(f"{label[name]} | {w} | {s[0]} | {s[1]} | {s[2]} | {r1} | {r2}")
print('넘어진 판 합: ' + ' · '.join(f"{nm} {tot[c][0]}/{tot[c][1]}" for nm, c in zip(names, cells)))
