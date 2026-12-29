#!/usr/bin/env python3
# 맛보기 모음 (물리 3.0 · 재기 전용 덮어쓰기) — 꼴마다 빠른 층(조작감 · 발 미끄럼 · 파고들기)과 느린 층(넘어짐 · 봇)의 값을 한 표로.
#  python3 motor_probe_agg.py <probe 폴더>
import json, glob, os, re, sys, math
R = sys.argv[1]
VAR = sorted([d for d in os.listdir(R) if os.path.isdir(os.path.join(R, d)) and re.match(r'^a[\d.]+_m[\d.]+', d)], key=lambda v: [float(x) for x in re.findall(r'[\d.]+', v)[:2]] + [v])

def pgf(v):
    f = os.path.join(R, v, 'pgf.txt'); out = {}
    if not os.path.exists(f): return out
    for l in open(f):
        c = [x.strip() for x in l.split('|')]
        if len(c) < 10 or c[2] != '켬': continue
        def pair(s):
            a, b = [x.strip() for x in s.split('·')]; return (None if a == '-' else float(a), float(b))
        cs = [x.strip() for x in c[9].split('·')]
        fn = lambda t: None if t in ('-', '') else float(t)
        out[c[1]] = dict(appr=fn(c[3]), back=pair(c[4]), fwd=pair(c[5]), left=pair(c[6]), right=pair(c[7]), stop=fn(c[8]), catch=int(cs[0]), fell=int(cs[1]))
    return out

def slip(v, name):
    f = os.path.join(R, v, name)
    if not os.path.exists(f): return None
    js = [l for l in open(f) if l.startswith('{')]
    return json.loads(js[-1]) if js else None

def dig(v):
    f = os.path.join(R, v, 'dig.txt'); out = {}
    if not os.path.exists(f): return out
    for l in open(f):
        m = re.match(r'^(walk|chase|dig)\s+처음 가슴 사이 ([\d.]+) → 가장 가까이 ([\d.]+).*?1\.0 s ([\d.-]+) m.*?넘어짐 (\S+)', l)
        if m: out[m.group(1)] = dict(near=float(m.group(3)), d10=float(m.group(4)), fell=m.group(5))
    return out

print('## 빠른 층 — 사람 몸 · 스틱만 (꼴 = a<조종 속도의 가속 한도 m/s²>_m<도움 넷의 상한 · 체중의 몫> · 멈춤 한도는 가속 한도 × 2 / 1.5)')
print('| 꼴 | 다가가기 평균(초 · 여섯 무기) | 뒤집은 12 칸 가운데 0.8 초 뒤 아직 반대쪽 | 뒤집고 0.8 초에 간 거리 평균(m) | 절반 빠르기에 못 닿은 칸 / 24 | 놓고 멈춤(초) | 옮겨 딛기 합 · 넘어짐 합 | 긴칼 앞걸음 m/s · 미끄럼 mm | 뒷걸음 m/s · 미끄럼 mm | 옆걸음 m/s · 미끄럼 mm | 걷기 48 판의 넘어짐 | 레이피어 옆걸음 넘어짐 / 16 · 미끄럼 mm | 보통 걸음 1.0 초(m) | 파고들기 1.0 초(m) · 넘어짐 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for v in VAR:
    P = pgf(v); xs = list(P.values())
    if not xs: print(f'| {v} | 못 잼 |'); continue
    neg = sum(1 for x in xs for k in ('fwd', 'right') if x[k][1] < 0); rev = sum(x[k][1] for x in xs for k in ('fwd', 'right')) / (2 * len(xs))
    miss = sum(1 for x in xs for k in ('back', 'fwd', 'left', 'right') if x[k][0] is None)
    s = {k: slip(v, f'slip_{k}.txt') for k in ('walk', 'back', 'strafe')}; sr = slip(v, 'slipR_strafe.txt'); d = dig(v)
    f2 = lambda x: '못 잼' if not x else f"{x['vMean']:.2f} · {1000 * x['slipPerStep']:.1f}"
    wf = sum(x['falls'] for x in s.values() if x)
    print(f"| {v} | {(lambda a: '못 닿음 ' + str(len(xs) - len(a)) + ' · ' + format(sum(a) / max(1, len(a)), '.2f') if len(a) < len(xs) else format(sum(a) / len(a), '.2f'))([x['appr'] for x in xs if x['appr'] is not None])} | {neg} | {rev:+.2f} | {miss} | {(lambda a: format(sum(a) / max(1, len(a)), '.2f') + ('' if len(a) == len(xs) else ' (못 섬 ' + str(len(xs) - len(a)) + ')'))([x['stop'] for x in xs if x['stop'] is not None])} | {sum(x['catch'] for x in xs)} · {sum(x['fell'] for x in xs)} | {f2(s['walk'])} | {f2(s['back'])} | {f2(s['strafe'])} | {wf} | {'못 잼' if not sr else str(sr['falls']) + ' · ' + format(1000 * sr['slipPerStep'], '.1f')} | {d.get('walk', {}).get('d10', float('nan')):.2f} | {d.get('dig', {}).get('d10', float('nan')):.2f} · {d.get('dig', {}).get('fell', '?')} |")

def falls(v):
    fs = sorted(glob.glob(os.path.join(R, v, 'fall_*.json')))
    if not fs: return None
    t = dict(n=0, f=0, s=0, mn=0.0)
    for f in fs:
        d = json.load(open(f)); t['n'] += d['fights']; t['f'] += d['nFalls']; t['s'] += d['nSelf']; t['mn'] += d['bodyMin']['all']
    return t

def bot(v):
    f = os.path.join(R, v, 'bot_p4.jsonl')
    if not os.path.exists(f): return None
    rs = [json.loads(l) for l in open(f) if l.strip()]
    if not rs: return None
    n = len(rs); w = sum(1 for r in rs if r['win']); l = sum(1 for r in rs if r['lose'])
    cH = [c for r in rs for c in r['cuts'] if c[0] == 'H']; hH = [c for c in cH if c[3] and c[3] > 0]
    cA = [c for r in rs for c in r['cuts'] if c[0] == 'A']; hA = [c for c in cA if c[3] and c[3] > 0]
    return dict(n=n, w=w, d=n - w - l, l=l, T=sum(r['T'] for r in rs) / n, fp=sum(r['falls']['P'] for r in rs) / n, fa=sum(r['falls']['A'] for r in rs) / n,
                hitH=100 * len(hH) / max(1, len(cH)), hitA=100 * len(hA) / max(1, len(cA)), dealt=sum(r['dealt'] for r in rs) / n, recv=sum(r['recv'] for r in rs) / n)

rows = [(v, falls(v), bot(v)) for v in VAR]
if any(f or b for _, f, b in rows):
    print('\n## 느린 층 — 싸움 (넘어짐 = fall_context 씨앗 1 ~ 96 · AI 끼리 / 봇 = cut_parity 상대 숙련 4 · 88 판)')
    print('| 꼴 | AI 싸움 96 판: 넘어짐 · 스스로 · 남 탓 | 판마다 산 시간(초) | 봇 이김 · 비김 · 짐 | 봇 이김 몫 | 판 길이(초) | 봇이 넘어짐 · AI 가 넘어짐(판마다) | 베기가 닿는 몫: 봇 · AI | 준 · 받은 심각도 |')
    print('|---|---|---|---|---|---|---|---|---|')
    for v, f, b in rows:
        if not f and not b: continue
        fa = '못 잼' if not f else f"{f['f']} · {f['s']} · {f['f'] - f['s']}"; ft = '' if not f else f"{f['mn'] * 60 / (2 * f['n']):.1f}"
        if b: print(f"| {v} | {fa} | {ft} | {b['w']} · {b['d']} · {b['l']} | {100 * b['w'] / b['n']:.0f} % | {b['T']:.1f} | {b['fp']:.2f} · {b['fa']:.2f} | {b['hitH']:.0f} · {b['hitA']:.0f} % | {b['dealt']:.2f} · {b['recv']:.2f} |")
        else: print(f"| {v} | {fa} | {ft} | 못 잼 |")
