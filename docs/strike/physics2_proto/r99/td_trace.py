# td_trace.py — (읽기만 · 12/17 · 감사 쉰넷째 3) 넘어짐 앞 3 s 의 디딤 하나하나: 디디려던 자리(걸음 장치의 목표) · 실제 디딘 자리 · 디딜 때의 캡처 점을 견줌
#  python3 td_trace.py <탐침 폴더> <탐침 칸 이름> <기계 원인 요약 json> [원인,원인…]
#  들어오는 것: td_probe.mjs(= fall_context --mech --ringOut 에 디딤 기록만 얹음 · r99/td_probe.diff)의 고리 파일 안 td 목록.
#  디딤의 가름(차례대로 처음 맞는 것):
#   되내림 = 뗀 뒤 0.08 s 안에 · 0.05 m 도 못 옮기고 다시 디딤 (든 발에 무게가 실려 바로 내려짐)
#   목표 못 미침 = 디딘 자리가 목표에서 0.10 m 넘게 모자람 (발이 제 시간 안에 못 감)
#   목표가 짧음 = 목표에 닿았으나 목표가 캡처 점을 가던 쪽으로 0.10 m 넘게 못 미침 (닿는 한도 · 좌우 규칙 · 걷는 몫으로 잘림)
#   받음 = 디딘 발이 캡처 점을 가던 쪽으로 0.10 m 안까지 받음
import sys, json, glob, math, collections, statistics as st
d, T, SUM = sys.argv[1], sys.argv[2], sys.argv[3]
CAUSES = (sys.argv[4] if len(sys.argv) > 4 else 'cap:short').split(',')
mech = {f"{r['seed']}:{r['who']}:{r['t']}": r for r in json.load(open(SUM))['rows']}
med = lambda a: (round(st.median(a), 2) if a else None)
C = collections.Counter
def steps(x, m):
    R = [s for s in x['ring'] if s['st'] == 'stand']; i0 = m['mech'].get('iCap', -1)
    t0 = R[i0]['t'] if (i0 is not None and 0 <= i0 < len(R)) else x['t'] - 1.0
    out = []
    for s in x.get('td', []):
        if s['t'] < t0 - 0.02: continue
        v = math.hypot(s['vx'], s['vz'])
        if v < 0.2: continue
        ux, uz = s['vx'] / v, s['vz'] / v
        cpx, cpz = s['cx'] + s['vx'] / s['w0'], s['cz'] + s['vz'] / s['w0']
        al = lambda px, pz: (px - s['cx']) * ux + (pz - s['cz']) * uz   # 몸(무게중심)에서 가던 쪽으로
        move = math.hypot(s['ax'] - s['p0x'], s['az'] - s['p0z']); plan = math.hypot(s['px'] - s['p0x'], s['pz'] - s['p0z'])
        lack = math.hypot(s['px'] - s['ax'], s['pz'] - s['az'])
        dt = s['b']['dt'] if s.get('b') else None
        o = dict(kind=s['kind'], dt=dt, T=s['T'], u=s['tt'] / max(1e-3, s['T']), v=v, move=move, plan=plan, lack=lack,
                 footA=al(s['ax'], s['az']), tgtA=al(s['px'], s['pz']), cpA=al(cpx, cpz), othA=al(s['ox'], s['oz']), p0A=al(s['p0x'], s['p0z']),
                 reach=math.hypot(s['px'] - s['cx'], s['pz'] - s['cz']), ob=s['ob'], tf=x['t'] - s['t'], v0=(math.hypot(s['b']['vx'], s['b']['vz']) if s.get('b') else None))
        o['lead'] = o['p0A'] > o['othA']
        if dt is not None and dt < 0.08 and move < 0.05: o['cls'] = '되내림'
        elif lack > 0.10 and o['cpA'] - o['footA'] > 0.10: o['cls'] = '목표 못 미침'
        elif o['cpA'] - o['footA'] > 0.10: o['cls'] = '목표가 짧음'
        else: o['cls'] = '받음'
        out.append(o)
    return out
ALL = []; falls = 0; per = []
for f in sorted(glob.glob(f"{d}/{T}_*.ring.json")):
    j = json.load(open(f))
    for x in j['falls']:
        m = mech.get(x['key'])
        if not m or m['mech']['cause'] not in CAUSES: continue
        falls += 1; S = steps(x, m); ALL += S; per.append((m, S))
print(f"# {T} · {'+'.join(CAUSES)}: 넘어짐 {falls} · 받침 밖으로 나간 뒤의 디딤 {len(ALL)} (넘어짐마다 {len(ALL) / max(1, falls):.1f})")
print("  가름: " + ' · '.join(f"{k} {v}" for k, v in C(s['cls'] for s in ALL).most_common()))
print("  가름 × 걸음 종류: " + ' · '.join(f"{k[0]}|{k[1]} {v}" for k, v in C((s['cls'], s['kind']) for s in ALL).most_common(12)))
def show(name, L):
    if not L: return
    g = lambda k: [s[k] for s in L if s[k] is not None]
    print(f"## {name} [{len(L)}] 종류 " + ' '.join(f"{k}:{v}" for k, v in C(s['kind'] for s in L).most_common(5)) + f" · 가던 쪽 앞발 {sum(1 for s in L if s['lead'])} · 뒷발 {sum(1 for s in L if not s['lead'])}")
    print(f"   뜬 시간 {med(g('dt'))} s (걸음 시계 {med(g('T'))} s 의 {med(g('u'))}) · 몸 {med(g('v0'))} → {med(g('v'))} m/s · 균형 잃음 {med(g('ob'))}")
    print(f"   발 옮김 {med(g('move'))} m / 옮기려던 거리 {med(g('plan'))} m (모자람 {med(g('lack'))}) · 몸에서 가던 쪽: 뗀 자리 {med(g('p0A'))} → 디딘 자리 {med(g('footA'))} · 목표 {med(g('tgtA'))} · 캡처 점 {med(g('cpA'))} · 남은 발 {med(g('othA'))} · 목표가 몸에서 {med(g('reach'))} m")
for k in ('되내림', '목표 못 미침', '목표가 짧음', '받음'): show(k, [s for s in ALL if s['cls'] == k])
first = [S[0] for _, S in per if S]
print("# 첫 디딤의 가름: " + ' · '.join(f"{k} {v}" for k, v in C(s['cls'] for s in first).most_common()) + f" (디딤 없음 {sum(1 for _, S in per if not S)})")
print("# 넘어짐마다 가장 많은 가름: " + ' · '.join(f"{k} {v}" for k, v in C(C(s['cls'] for s in S).most_common(1)[0][0] for _, S in per if S).most_common()))
print("# 넘어짐마다 '받음'이 하나라도 있었나: 있음 " + str(sum(1 for _, S in per if any(s['cls'] == '받음' for s in S))) + " · 없음 " + str(sum(1 for _, S in per if S and not any(s['cls'] == '받음' for s in S))))
