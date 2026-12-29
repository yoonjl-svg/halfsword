# 따로 잰 장면 여섯(사 · 아 · 자 · 차 · 카 · 더)을 문과 견줌:  python3 probe_sum.py <pr7 폴더>
import json, sys, re, os, math
P = sys.argv[1]
rd = lambda f: open(os.path.join(P, f)).read().splitlines()
tail = lambda f: [json.loads(l) for l in rd(f) if re.match(r'^\{"(act|weapon)"', l)][-1]
up = lambda a: math.floor(a + 2 + 2 * math.sqrt(2 * a + 1))
lo = lambda a: next(b for b in range(a + 1) if up(b) >= a)
def line(k, a, b, ok): print(f'{"섬   " if ok else "안 섬"} {k}: {a} → {b}')
a, b = (sum(tail(f'side_zw_{c}_{o}.txt')['falls'] for o in (576, 640, 704, 768)) for c in ('ma', 'd1'))
line(f'사 츠바이핸더 걷다 옆 256 판 넘어짐(≤ {up(a)})', a, b, b <= up(a))
for k in ('runwalk', 'runstop'):
    a, b = (tail(f'{k}_rap_{c}.txt') for c in ('ma', 'd1'))
    line(f'아 레이피어 {k} 64 판 넘어짐(≤ {up(a["falls"])})', a['falls'], b['falls'], b['falls'] <= up(a['falls']))
    print('      빠르기 평균 · 끝 · 뛰기 켜짐', a['vMean'], a['vTop'], a['runLag'], '→', b['vMean'], b['vTop'], b['runLag'])
for w in ('uchigatana', 'monohoshizao', 'rapier', 'qinggang'):
    t = rd(f'circle_{w}.txt')[-1]; n = sum(int(x) for x in re.findall(r': (\d+)/16', t)); line(f'자 {w} 옆으로 돌기', '본판 35/96' if w[0] == 'u' else '본판 0/96', f'{n}/{16 * t.count("/16")}', n == 0)
T = {}
for c in ('ma', 'd1'):
    for f in sorted(os.listdir(P)):
        m = re.match(rf'tap_(\w+?)_([\d.]+)_{c}_(\d+)\.txt', f)
        if not m: continue
        t = tail(f); ps = [json.loads(l[3:]) for l in rd(f) if l.startswith('#P ')]
        assert len(ps) == t['n']
        d = T.setdefault((m[1], m[2]), {}).setdefault(c, dict(n=0, hurt=0, hit=0, good=0, falls=0, sev=0.0, w=0))
        d['n'] += t['n']; d['hurt'] += sum(p['wounds'] > 0 for p in ps); d['hit'] += t['tapsHit']; d['good'] += t['good']; d['falls'] += t['falls']; d['sev'] += t['sev']; d['w'] += t['wounds']
tot = {c: {k: sum(v[c][k] for v in T.values()) for k in ('n', 'hurt', 'hit', 'good', 'falls', 'sev', 'w')} for c in ('ma', 'd1')}
for k, v in list(T.items()) + [(('모두', ''), tot)]:
    print('  ', *k, ' · '.join(f'{n} {v["ma"][x]:.6g} → {v["d1"][x]:.6g}' for x, n in (('n', '판'), ('hurt', '상처 낸 탭'), ('hit', '닿은 탭'), ('good', '좋은 탭'), ('w', '상처 수'), ('sev', '세기'), ('falls', '넘어짐'))))
a, b = tot['ma'], tot['d1']
line(f'차 상처 낸 탭(≥ {lo(a["hurt"])})', a['hurt'], b['hurt'], b['hurt'] >= lo(a['hurt']))
line('차 세기 합(−10 % 안)', round(a['sev'], 1), f'{b["sev"]:.1f} ({(b["sev"] / a["sev"] - 1) * 100:+.1f} %)', b['sev'] >= 0.9 * a['sev'])
n = 0
for f in sorted(os.listdir(P)):
    if f.startswith('sidetap_'): t = rd(f)[-1]; m = re.search(r'머묾 (\d+)/24 · 넘어짐 (\d+)', t); n += int(m[1]); print('  ', f[8:-4], m[0])
line('카 머문 장면 / 144(≤ 102)', 76, n, n <= 102)
R = {}
for c in ('ma', 'd1'):
    for g in range(14, 27):
        for l in rd(f'reach_{c}_{g / 10:.1f}.txt'):
            q = [x.strip() for x in l.split('|')]
            m = re.match(r'(cut|tap) · ([\d.]+)', q[2]) if len(q) > 11 else None
            if m: R[(c, q[1], m[1], g)] = (q[8] != '–', float(q[12]))
S = sorted({k[1] for k in R})
for kd in ('cut', 'tap'):
    a, b = (sum(v[0] for k, v in R.items() if k[0] == c and k[2] == kd) for c in ('ma', 'd1')); n = sum(1 for k in R if k[0] == 'd1' and k[2] == kd)
    line(f'더 {kd} 몸에 닿은 획 / {n}(≥ {lo(a)})', a, b, b >= lo(a))
    sa, sb = (sum(v[1] for k, v in R.items() if k[0] == c and k[2] == kd) for c in ('ma', 'd1')); print(f'      세기 합 {sa:.1f} → {sb:.1f}')
    for s in S:
        far = [max([k[3] for k, v in R.items() if k[0] == c and k[1] == s and k[2] == kd and v[0]] or [0]) / 10 for c in ('ma', 'd1')]
        line(f'  {s} {kd} 가장 먼 닿음', far[0], far[1], far[1] >= far[0] - 0.2 - 1e-9)
