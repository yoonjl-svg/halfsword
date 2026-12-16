# dig_at_sum.py — dig_at.sh 가 낸 파일을 읽어, 파고들기가 난 순간의 몸을 갈래마다 모음(평균 · 가장 작은 값 ~ 가장 큰 값).
#  갈래: 첫(서 있다 처음 민 것) · 다시(놓았다 다시 민 것 가운데 그 뒤 1 s 안에 안 넘어진 것) · 넘어짐(다시 민 것 가운데 그 뒤 1 s 안에 넘어진 것)
import sys, json
for path in sys.argv[1:]:
    dg, rows = [], {}
    for line in open(path, encoding='utf-8', errors='replace'):
        if line.startswith('DG '):
            dg.append(json.loads(line[3:]))
        elif line.startswith('{"v"'):
            r = json.loads(line); rows[r['v']] = r
    groups = {'첫': [], '다시': [], '넘어짐': []}
    for d in dg:
        r = rows.get(d['v'], {})
        fatal = bool(r.get('fell')) and r.get('tFall') is not None and 0 <= r['tFall'] - d['t'] <= 1.0
        groups['넘어짐' if fatal else ('첫' if d['sinceRel'] is None else '다시')].append(d)
    print(f"== {path.split('/')[-1]}  판 {len(rows)} · 넘어진 판 {sum(1 for r in rows.values() if r.get('fell'))} · 파고들기 {len(dg)}")
    for name, g in groups.items():
        if not g: print(f"  {name}: 0"); continue
        out = [f"  {name}: {len(g)}"]
        for k in ('sinceRel', 'sinceGo', 'vp', 'vf', 'h', 'tilt', 'fF', 'fB'):
            xs = [d[k] for d in g if d[k] is not None]
            if xs: out.append(f"{k} {sum(xs)/len(xs):.2f} ({min(xs):.2f} ~ {max(xs):.2f})")
        st = {}
        for d in g: st[d['st']] = st.get(d['st'], 0) + 1
        out.append('디딘 발 ' + ' '.join(f"{k}:{v}" for k, v in sorted(st.items())))
        print(' · '.join(out))
