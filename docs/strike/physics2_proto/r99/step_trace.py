# step_trace.py — (읽기만 · 12/17 · 감사 쉰넷째 3) '디뎌도 받침 밖'(cap:short) 넘어짐에서 받침 밖으로 나간 뒤의 디딤 하나하나를 잼
#  python3 step_trace.py <폴더> <칸 이름> [원인]   · 디딤마다: 뜬 시간 · 디딜 때 몸 빠르기 · 디딘 발이 몸에서 떨어진 거리 · 캡처 점이 디딘 발을 가던 쪽으로 넘어선 거리 · 그 발이 가던 쪽의 앞발이었나
import sys, json, glob, math, collections, statistics as st
d, T = sys.argv[1], sys.argv[2]; CAUSE = sys.argv[3] if len(sys.argv) > 3 else 'cap:short'
mech = {f"{r['seed']}:{r['who']}:{r['t']}": r for r in json.load(open(f"{d}/{T}_sum.json"))['rows']}
med = lambda a: (round(st.median(a), 2) if a else None)
S = []; falls = 0
for f in sorted(glob.glob(f"{d}/{T}_*.ring.json")):
    j = json.load(open(f)); dt = j['dt']
    for x in j['falls']:
        m = mech.get(x['key'])
        if not m or m['mech']['cause'] != CAUSE: continue
        R = [s for s in x['ring'] if s['st'] == 'stand']; i0 = m['mech'].get('iCap', -1)
        if i0 is None or i0 < 0: continue
        falls += 1; lift = {}; nth = 0
        for n in range(max(1, i0 - 20), len(R)):
            a, b = R[n - 1], R[n]
            for L, O in (('F', 'B'), ('B', 'F')):
                if not a.get(L) and b.get(L): lift[L] = (n, b[L])
                if a.get(L) and not b.get(L) and n >= i0:
                    v = math.hypot(b['vf'], b['vr'])
                    if v < 0.2: continue
                    u = (b['vf'] / v, b['vr'] / v); l = b['f' + L]; o = b['f' + O]; c = (b['cpF'], b['cpR'])
                    n0, kind = lift.get(L, (None, a[L])); p = R[n0 - 1]['f' + L] if n0 else None; po = R[n0 - 1]['f' + O] if n0 else None
                    nth += 1
                    S.append(dict(nth=nth, kind=kind, T=None if n0 is None else (n - n0) * dt, v=v, v0=None if n0 is None else math.hypot(R[n0]['vf'], R[n0]['vr']),
                        reach=math.hypot(l[0], l[1]), ahead=l[0] * u[0] + l[1] * u[1], oahead=o[0] * u[0] + o[1] * u[1],
                        short=(c[0] - l[0]) * u[0] + (c[1] - l[1]) * u[1], cpd=c[0] * u[0] + c[1] * u[1],
                        lead=None if p is None else ((p[0] - po[0]) * u[0] + (p[1] - po[1]) * u[1] > 0),
                        moved=None if p is None else math.hypot(l[0] - p[0], l[1] - p[1]), wait=None if n0 is None else (n0 - i0) * dt,
                        side=abs(b['vr']) > abs(b['vf']), tfall=(len(R) - 1 - n) * dt))
print(f"# {T} · {CAUSE}: 넘어짐 {falls} · 받침 밖으로 나간 뒤의 디딤 {len(S)} (넘어짐마다 {len(S) / max(1, falls):.1f})")
def show(name, L):
    if not L: return
    g = lambda k: [s[k] for s in L if s[k] is not None]
    print(f"## {name} [{len(L)}] 종류 " + ' '.join(f"{k}:{v}" for k, v in collections.Counter(s['kind'] for s in L).most_common()))
    print(f"   뜬 시간 {med(g('T'))} s · 뗄 때 몸 {med(g('v0'))} → 디딜 때 {med(g('v'))} m/s · 디딘 발이 몸에서 가던 쪽으로 {med(g('ahead'))} m(몸에서 거리 {med(g('reach'))}) · 캡처 점은 가던 쪽으로 {med(g('cpd'))} m")
    print(f"   캡처 점이 디딘 발을 넘어선 거리 {med(g('short'))} m (넘어섬 {sum(1 for s in L if s['short'] > 0.03)} · 받음 {sum(1 for s in L if s['short'] <= 0.03)}) · 가던 쪽 앞발이 디딤 {sum(1 for s in L if s['lead'])} · 뒷발이 디딤 {sum(1 for s in L if s['lead'] is False)}")
    for nm, sel in (('앞발 디딤', lambda s: s['lead']), ('뒷발 디딤', lambda s: s['lead'] is False)):
        M = [s for s in L if sel(s)]
        if M: print(f"     {nm} [{len(M)}]: 발 옮긴 거리 {med([s['moved'] for s in M])} · 디딘 자리 가던 쪽 {med([s['ahead'] for s in M])} · 남은 발 {med([s['oahead'] for s in M])} · 넘어선 거리 {med([s['short'] for s in M])} · 몸에서 0.45 m 넘게 뻗음 {sum(1 for s in M if s['reach'] > 0.45)}")
show('모든 디딤', S)
show('첫 디딤', [s for s in S if s['nth'] == 1])
show('둘째 뒤 디딤', [s for s in S if s['nth'] > 1])
show('옆으로 가던 디딤', [s for s in S if s['side']])
show('앞뒤로 가던 디딤', [s for s in S if not s['side']])
show('디딜 때 몸 1.0 m/s 밑', [s for s in S if s['v'] < 1.0])
show('디딜 때 몸 1.0 m/s 넘음', [s for s in S if s['v'] >= 1.0])
