# foot_trace.py — (읽기만 · 12/17 · 감사 쉰넷째 3) 발이 못 따라가 넘어진 것(fall_mech 의 cap:short · cap:late · cap:nostep · tilt:other · rule)을 상황별로 가름
#  python3 foot_trace.py <폴더> <칸 이름> [--rows]   · 들어오는 것: fall_context --mech --ringOut 의 고리(1/60 s) + fall_mech --out 요약
#  상황: 가던 쪽(넘어짐 앞 0.5 s 의 몸 빠르기) · 조종(막대) · 제 칼 · 닿음 · 상처 · 다리 성함 · 받침 밖으로 나간 쪽 · 그동안의 걸음(뗀 때 · 디딘 때 · 디딘 뒤 남은 거리)
import sys, json, glob, collections, statistics as st
d, T = sys.argv[1], sys.argv[2]
ROWS = '--rows' in sys.argv
mech = {f"{r['seed']}:{r['who']}:{r['t']}": r for r in json.load(open(f"{d}/{T}_sum.json"))['rows']}
F = []
for f in sorted(glob.glob(f"{d}/{T}_*.ring.json")):
    j = json.load(open(f)); dt = j['dt']
    for x in j['falls']:
        m = mech.get(x['key'])
        if m: F.append((m, [s for s in x['ring'] if s['st'] == 'stand'], dt))
C = collections.Counter
med = lambda a: (round(st.median(a), 2) if a else None)
def at(R, dt, back):
    i = len(R) - 1 - int(round(back / dt)); return R[i] if 0 <= i < len(R) else (R[0] if R else None)
def way(vf, vr, lim=0.3):
    if max(abs(vf), abs(vr)) < lim: return '섬'
    if abs(vr) > abs(vf): return '옆'
    return '뒤' if vf < 0 else '앞'
def info(m, R, dt):
    k = m['mech']; o = {}
    s5 = at(R, dt, 0.5) or {}
    o['go'] = way(s5.get('vf', 0), s5.get('vr', 0))
    o['stick'] = way(s5.get('my', 0), s5.get('mx', 0), 0.2)
    o['mus'] = '성함' if s5.get('mus', 1) >= 0.97 else ('아픔' if s5.get('mus', 1) >= 0.59 else '피')
    o['leg'] = '성함' if s5.get('hp', 1) >= 0.97 else '다침'
    o['wound'] = (m['wound']['zone'] if m.get('wound') else '없음')
    o['contact'] = m.get('contact'); o['stroke'] = k.get('stroke'); o['weapon'] = m['weapon'][:3]; o['why'] = m['why']
    o['mode'] = s5.get('mode'); o['walk'] = bool(s5.get('walking'))
    last = R[-1] if R else {}
    o['cpway'] = way(last.get('cpF', 0), last.get('cpR', 0), 0.05)
    i = k.get('iCap', -1)
    if i is not None and i >= 0 and i < len(R):
        Cc = R[i:]; o['capT'] = round(len(Cc) * dt, 2)
        sw0 = Cc[0].get('F') or Cc[0].get('B'); o['sw0'] = sw0 or '-'
        lift = land = None; kinds = []
        for n in range(1, len(Cc)):
            a, b = Cc[n - 1], Cc[n]
            for L in ('F', 'B'):
                if not a.get(L) and b.get(L):
                    kinds.append(b[L]);
                    if lift is None: lift = n * dt
                if a.get(L) and not b.get(L) and land is None: land = n * dt
        o['lift'] = None if lift is None else round(lift, 2); o['land'] = None if land is None else round(land, 2)
        o['kinds'] = '+'.join(kinds) if kinds else (sw0 or '없음')
        o['capMax'] = k.get('capMax'); o['v0'] = round((Cc[0].get('vf', 0) ** 2 + Cc[0].get('vr', 0) ** 2) ** 0.5, 2)
        o['cmd0'] = round(Cc[0].get('cmd', 0), 2)
    return o
G = collections.defaultdict(list)
for m, R, dt in F: G[m['mech']['cause']].append((m, info(m, R, dt)))
print(f"# {T}: 넘어짐 {len(F)} · 기계 원인 " + ' '.join(f"{k}:{len(v)}" for k, v in sorted(G.items(), key=lambda x: -len(x[1]))))
def show(name, L):
    if not L: return
    c = lambda key: ' '.join(f"{k}:{v}" for k, v in C(str(o.get(key)) for _, o in L).most_common(7))
    print(f"## {name} [{len(L)}] 무기 {c('weapon')} | 판정 {c('why')}")
    print(f"   가던 쪽 {c('go')} | 막대 {c('stick')} | 받침 밖 쪽 {c('cpway')} | 제 칼 {c('stroke')}")
    print(f"   닿음 {c('contact')} | 상처 {c('wound')} | 근육 {c('mus')} | 다리 {c('leg')} | 걷는 중 {c('walk')}")
    n = lambda key: [o[key] for _, o in L if o.get(key) is not None]
    if n('capT'):
        print(f"   받침 밖 → 넘어짐 {med(n('capT'))} s · 나갈 때 몸 빠르기 {med(n('v0'))} · 명령 빠르기 {med(n('cmd0'))} · 그때 든 발 {c('sw0')}")
        print(f"   그 뒤 뗌 {len(n('lift'))}건(가운데 {med(n('lift'))} s) · 디딤 {len(n('land'))}건(가운데 {med(n('land'))} s) · 걸음 종류 {c('kinds')}")
    if ROWS:
        for m, o in L: print('    ', m['seed'], m['who'], m['t'], ' '.join(f"{k}={v}" for k, v in o.items()))
for name in ('cap:short', 'cap:late', 'cap:nostep', 'tilt:other', 'rule'):
    L = G.get(name, [])
    show(name, L)
    show(name + ' · 다리 성함 · 상처 없음', [(m, o) for m, o in L if o['leg'] == '성함' and o['wound'] == '없음' and o['mus'] != '피'])
foot = [x for k in ('cap:short', 'cap:late', 'cap:nostep', 'tilt:other') for x in G.get(k, [])]
print(f"# 발 갈래 합 {len(foot)} : 가던 쪽 × 막대 " + ' '.join(f"{k}:{v}" for k, v in C(o['go'] + '/' + o['stick'] for _, o in foot).most_common(12)))
print("# 발 갈래 : 가던 쪽 × 닿음 " + ' '.join(f"{k}:{v}" for k, v in C(o['go'] + '/' + str(o['contact']) for _, o in foot).most_common(14)))
print("# 발 갈래 : 무기 × 가던 쪽 " + ' '.join(f"{k}:{v}" for k, v in C(o['weapon'] + '/' + o['go'] for _, o in foot).most_common(12)))
