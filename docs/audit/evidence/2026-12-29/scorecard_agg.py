#!/usr/bin/env python3
# 성적표 모음 (물리 3.0 · 0 바퀴) — 지금 본판과 옛 몸의 재기 결과를 한 표로.
#  python3 scorecard_agg.py <score 폴더>   (지금 본판 = 폴더 바로 아래 · 옛 몸 = old/)
import json, glob, math, os, re, sys
R = sys.argv[1]

def se_share(w, d, n):
    if not n: return 0
    p = (w + 0.5 * d) / n; v = max((w + 0.25 * d) / n - p * p, 1e-9)
    return 100 * math.sqrt(v / n)

def falls(tag, pat):
    tot = dict(fights=0, nFalls=0, nSelf=0, all=0.0, stand=0.0); rows = []
    for f in sorted(glob.glob(os.path.join(R, tag, pat))):
        d = json.load(open(f))
        tot['fights'] += d['fights']; tot['nFalls'] += d['nFalls']; tot['nSelf'] += d['nSelf']
        tot['all'] += d['bodyMin']['all']; tot['stand'] += d['bodyMin']['stand']; rows += d['falls']
    return tot, rows

print('## 1. 넘어짐 — AI 싸움 (fall_context.mjs · 씨앗 1 ~ 384 · 긴칼 · 레이피어 · 츠바이핸더 돌림 · 30 초)')
print('| 몸 | 판 | 넘어짐 | 그중 스스로(앞 1.5 초에 상처 없음) | 남 탓 | 판마다 넘어짐 · 스스로 | 살아 있던 몸 시간(분) | 몸 시간 1 분마다 넘어짐 · 스스로 | 판마다 산 시간(초 · 가장 길면 30) |')
print('|---|---|---|---|---|---|---|---|---|')
F = {}
for name, tag, pat in (('지금 본판', '', 'fallN_*.json'), ('옛 몸', 'old', 'fall_[0-9]*.json')):
    t, rows = falls(tag, pat); F[name] = (t, rows)
    if not t['fights']: print(f'| {name} | 못 잼 |'); continue
    n = t['fights']; other = t['nFalls'] - t['nSelf']
    print(f"| {name} | {n} | {t['nFalls']} | {t['nSelf']} | {other} | {t['nFalls'] / n:.2f} · {t['nSelf'] / n:.2f} | {t['all']:.1f} | {t['nFalls'] / t['all']:.2f} · {t['nSelf'] / t['all']:.2f} | {t['all'] * 60 / (2 * n):.1f} |")
a, b = F['지금 본판'][0], F['옛 몸'][0]
if a['fights'] and b['fights']:
    for k, lab in (('nFalls', '넘어짐'), ('nSelf', '스스로')):
        x, y = a[k], b[k]; print(f"- {lab}: 지금 {x} 대 옛 몸 {y} — 차 {x - y:+d} · 자 2√(a+b) = {2 * math.sqrt(x + y):.1f} → {'자 밖' if abs(x - y) > 2 * math.sqrt(x + y) else '자 안'}")

def bot(tag):
    out = {}
    for p in (2, 4, 5, 6):
        f = os.path.join(R, tag, f'bot_p{p}.jsonl')
        if not os.path.exists(f): continue
        rs = [json.loads(l) for l in open(f) if l.strip()]
        w = sum(1 for r in rs if r['win']); l = sum(1 for r in rs if r['lose']); n = len(rs); d = n - w - l
        out[p] = dict(n=n, w=w, d=d, l=l, T=sum(r['T'] for r in rs) / n, fp=sum(r['falls']['P'] for r in rs) / n, fa=sum(r['falls']['A'] for r in rs) / n,
                      dealt=sum(r['dealt'] for r in rs) / n, recv=sum(r['recv'] for r in rs) / n, cuts=sum(len(r['cuts']) for r in rs) / n)
    return out

print('\n## 2. 사람 흉내 봇 대 AI (cut_parity.mjs run · 칸 11 × 씨앗 8 = 88 판 · 봇 = 사람 입력 길로 손가락을 긋는 몸 · 상대 AI 의 숙련을 바꿈)')
print('| 상대 숙련 | 몸 | 봇 이김 · 비김 · 짐 | 봇 이김 몫(이김 ÷ 판) | 이김 + 비김 ½ ± 표준오차 | 판 길이(초) | 봇이 넘어진 횟수 · AI 가 넘어진 횟수(판마다) | 준 · 받은 심각도 | 닿은 칼 수 |')
print('|---|---|---|---|---|---|---|---|---|')
B = {'지금 본판': bot(''), '옛 몸': bot('old')}
for p in (2, 4, 5, 6):
    for name in ('지금 본판', '옛 몸'):
        x = B[name].get(p)
        if not x: print(f'| {p} | {name} | 못 잼 |'); continue
        sh = 100 * (x['w'] + 0.5 * x['d']) / x['n']
        print(f"| {p} | {name} | {x['w']} · {x['d']} · {x['l']} | {100 * x['w'] / x['n']:.0f} % | {sh:.0f} ± {se_share(x['w'], x['d'], x['n']):.1f} % | {x['T']:.1f} | {x['fp']:.2f} · {x['fa']:.2f} | {x['dealt']:.2f} · {x['recv']:.2f} | {x['cuts']:.1f} |")

def pgf(tag):
    f = os.path.join(R, tag, 'pgf.txt'); out = {}
    if not os.path.exists(f): return out
    for l in open(f):
        c = [x.strip() for x in l.split('|')]
        if len(c) < 10 or c[2] != '켬': continue
        def pair(s):
            a, b = [x.strip() for x in s.split('·')]; return (None if a == '-' else float(a), float(b))
        out[c[1]] = dict(appr=float(c[3]), back=pair(c[4]), fwd=pair(c[5]), left=pair(c[6]), right=pair(c[7]), stop=float(c[8]), catch=c[9], follow=c[10])
    return out

print('\n## 3. 발 조작감 — 사람 몸이 스틱만으로 (player_gait_feel.mjs · 상대는 서 있음 · 차례: 다가가기 → 0.8 초 쉼 → 뒤 · 앞 · 왼 · 오른 각 0.8 초)')
print("칸의 뜻: 다가가기 = 가슴 사이 5.6 m 에서 2.3 ~ 2.9 m 까지 걸린 초 · 방향 칸 = '그 방향 빠르기가 최고의 절반에 닿는 초 · 0.8 초 동안 그 방향으로 간 거리(m · 음수 = 아직 반대쪽으로 가는 중)' · '-' = 0.8 초 안에 절반에 못 닿음")
print('| 무기 | 몸 | 다가가기(초) | 뒤 | 앞(뒤로 가다 뒤집음) | 왼 | 오른(왼으로 가다 뒤집음) | 놓고 멈춤(초) | 옮겨 딛기 · 넘어짐 |')
print('|---|---|---|---|---|---|---|---|---|')
P = {'지금 본판': pgf(''), '옛 몸': pgf('old')}
fmt = lambda t: f"{'-' if t[0] is None else t[0]} · {t[1]:+.2f}"
for w in ('longsword', 'rapier', 'qinggang', 'zweihander', 'uchigatana', 'monohoshizao'):
    for name in ('지금 본판', '옛 몸'):
        x = P[name].get(w)
        if not x: print(f'| {w} | {name} | 못 잼 |'); continue
        print(f"| {w} | {name} | {x['appr']:.2f} | {fmt(x['back'])} | {fmt(x['fwd'])} | {fmt(x['left'])} | {fmt(x['right'])} | {x['stop']:.2f} | {x['catch']} |")
for name in ('지금 본판', '옛 몸'):
    xs = list(P[name].values())
    if xs:
        neg = sum(1 for x in xs for k in ('fwd', 'right') if x[k][1] < 0); miss = sum(1 for x in xs for k in ('back', 'fwd', 'left', 'right') if x[k][0] is None)
        print(f"- {name}: 다가가기 평균 {sum(x['appr'] for x in xs) / len(xs):.2f} 초 · 뒤집은 두 칸(앞 · 오른) {2 * len(xs)} 가운데 0.8 초 뒤에도 반대쪽으로 가 있는 칸 {neg} · 절반 빠르기에 못 닿은 칸 {miss} / {4 * len(xs)}")

def slip(tag):
    out = {}
    for sc in ('walk', 'run', 'strafe', 'back'):
        f = os.path.join(R, tag, f'slip_{sc}.txt')
        if not os.path.exists(f): continue
        js = [l for l in open(f) if l.startswith('{')]
        if js: out[sc] = json.loads(js[-1])
    return out

print('\n## 4. 걷는 빠르기와 발 미끄럼 — 사람 몸 · 긴칼 · 스틱을 민 채 (foot_slip.mjs · 16 판 평균 · 뛰기는 10 초 평균이라 가장 빠른 때보다 낮음)')
print('| 장면 | 몸 | 평균 빠르기(m/s) | 넘어진 판 | 걸음마다 미끄럼(mm) · 95 % | 간 거리 1 m 마다 미끄럼(mm) |')
print('|---|---|---|---|---|---|')
Sl = {'지금 본판': slip(''), '옛 몸': slip('old')}
for sc, lab in (('walk', '앞걸음'), ('run', '뛰기'), ('strafe', '옆걸음'), ('back', '뒷걸음')):
    for name in ('지금 본판', '옛 몸'):
        x = Sl[name].get(sc)
        if not x: print(f'| {lab} | {name} | 못 잼 |'); continue
        print(f"| {lab} | {name} | {x['vMean']:.2f} | {x['falls']} / {x['n']} | {1000 * x['slipPerStep']:.1f} · {1000 * x['slipPerStepP95']:.1f} | {1000 * x.get('slipPerMetre', float('nan')):.1f} |")

def dig(tag):
    f = os.path.join(R, tag, 'dig.txt'); out = {}
    if not os.path.exists(f): return out
    for l in open(f):
        m = re.match(r'^(walk|chase|dig)\s+처음 가슴 사이 ([\d.]+) → 가장 가까이 ([\d.]+).*?0\.3 s ([\d.-]+) · 0\.6 s ([\d.-]+) · 1\.0 s ([\d.-]+) m', l)
        if m: out[m.group(1)] = dict(gap0=float(m.group(2)), near=float(m.group(3)), d03=float(m.group(4)), d06=float(m.group(5)), d10=float(m.group(6)), fell=('넘어짐 true' in l or '넘어짐 1' in l))
    return out

print('\n## 5. 파고들기 — 독일 긴칼 · 사람 몸이 서 있다가 스틱을 곧장 앞으로 (de_dig_feel.mjs --dur=1.5 · 골반이 앞으로 간 거리)')
print('| 판 | 몸 | 0.3 초 | 0.6 초 | 1.0 초 (m) | 1.5 초 안에 가장 가까이 온 가슴 사이(처음 2.55 m) |')
print('|---|---|---|---|---|---|')
D = {'지금 본판': dig(''), '옛 몸': dig('old')}
for k, lab in (('walk', '보통 걸음'), ('dig', '파고들기')):
    for name in ('지금 본판', '옛 몸'):
        x = D[name].get(k)
        if not x: print(f'| {lab} | {name} | 못 잼 |'); continue
        print(f"| {lab} | {name} | {x['d03']:.2f} | {x['d06']:.2f} | {x['d10']:.2f} | {x['near']:.2f} |")

def stepin(tag):
    f = os.path.join(R, tag, 'step_input.txt'); out = []
    if not os.path.exists(f): return out
    cur = None
    for l in open(f):
        if l.startswith('## '): cur = l[3:].strip()
        m = re.match(r'^읽힘 (\d+)/(\d+)', l)
        if m and cur: out.append((cur, int(m.group(1)), int(m.group(2))))
    return out

print('\n## 6. 걸음 공격 입력이 읽히는 몫 — 두 엄지를 흉내 낸 손 (step_input_measure.mjs human --n=60 --seed=1 · 상대는 서 있음)')
print('| 기술 | 지금 본판 | 옛 몸 |')
print('|---|---|---|')
I = {'지금 본판': dict((a, (b, c)) for a, b, c in stepin('')), '옛 몸': dict((a, (b, c)) for a, b, c in stepin('old'))}
for k in I['지금 본판']:
    a = I['지금 본판'][k]; b = I['옛 몸'].get(k)
    print(f"| {k} | {a[0]} / {a[1]} | {'못 잼' if not b else f'{b[0]} / {b[1]}'} |")
