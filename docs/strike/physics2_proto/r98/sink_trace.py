# sink_trace.py — (읽기만 · 12/17 · 감사 쉰째 4) 내려앉은 넘어짐(fall_mech 의 sink:knee)의 앞 1.5 s 를 고리(fall_context --mech --ringOut)에서 따라감
#  python3 sink_trace.py <폴더> <칸 이름(base|aid)>   → 무기 · 상황 · 근육 몫 · 무릎 굽힘 · 무릎 토크 ÷ 한도 · 골반 높이 · 가던 쪽의 가운데 값(넘어짐 앞 1.5 · 1.0 · 0.5 · 0.25 · 0 s)
import sys, json, glob, collections, statistics as st
d, T = sys.argv[1], sys.argv[2]
mech = {f"{r['seed']}:{r['who']}:{r['t']}": r for r in json.load(open(f"{d}/{T}_sum.json"))['rows']}
F = []
for f in sorted(glob.glob(f"{d}/{T}_*.ring.json")):
    j = json.load(open(f)); dt = j['dt']
    for x in j['falls']:
        m = mech.get(x['key'])
        if m: F.append((m, x['ring'], dt))
med = lambda a: (round(st.median(a), 2) if a else None)
def at(ring, dt, back):
    i = len(ring) - 1 - int(round(back / dt)); return ring[i] if i >= 0 else None
def grp(name, sel):
    R = [(m, r, dt) for m, r, dt in F if sel(m, r, dt)]
    print(f"## {T} · {name} [{len(R)}] 무기 " + ' '.join(f"{k[:3]}:{v}" for k, v in collections.Counter(m['weapon'] for m, _, _ in R).most_common()) + f" · 상처 뒤 {sum(1 for m, _, _ in R if m.get('wound'))} · 일어선 뒤(4 s) {sum(1 for m, _, _ in R if m.get('afterGetup'))} · 제풀에 {sum(1 for m, _, _ in R if m['self'])}")
    for b in (1.5, 1.0, 0.5, 0.25, 0.0):
        S = [s for s in (at(r, dt, b) for _, r, dt in R) if s]
        if not S: continue
        sup = lambda s: max((k for k in ('kF', 'kB') if s.get(k) and s[k]['st']), key=lambda k: s[k]['N'], default=None)
        kr = [s[sup(s)]['kr'] for s in S if sup(s)]; phi = [s[sup(s)]['phi'] for s in S if sup(s)]
        print(f"   −{b:4.2f} s: 골반 {med([s['y'] for s in S])} · 앞 빠르기 {med([s['vf'] for s in S])} · 근육 몫 {med([s.get('mus', 1) for s in S])} (0.9 밑 {sum(1 for s in S if s.get('mus', 1) < 0.9)}) · 버티는 무릎 굽힘 {med(phi)} rad · 토크 ÷ 한도 {med(kr)} (0.95 넘음 {sum(1 for x in kr if x >= 0.95)}/{len(kr)}) · 두 발 딛음 {sum(1 for s in S if s.get('kF') and s.get('kB') and s['kF']['st'] and s['kB']['st'])} · 걷는 중 {sum(1 for s in S if s.get('walking'))} · 스틱 뒤 {sum(1 for s in S if (s.get('my') or 0) < -0.3)} · 캡처 점 앞뒤 {med([s['cpF'] for s in S if s.get('cpF') is not None])} · 모드 " + ' '.join(f"{k}:{v}" for k, v in collections.Counter(s.get('mode') for s in S).most_common(3)))
back = lambda m, r, dt: (at(r, dt, 0.25) or {}).get('vf', 0) < -0.3
print(f"# {T}: 넘어짐 {len(F)} · 기계 원인 " + ' '.join(f"{k}:{v}" for k, v in collections.Counter(m['mech']['cause'] for m, _, _ in F).most_common()))
grp('sink:knee 전체', lambda m, r, dt: m['mech']['cause'] == 'sink:knee')
grp('sink:knee · 상처 없음', lambda m, r, dt: m['mech']['cause'] == 'sink:knee' and not m.get('wound'))
grp('sink:knee · 뒤로 가던 중', lambda m, r, dt: m['mech']['cause'] == 'sink:knee' and back(m, r, dt))
grp('sink:knee · 일어선 뒤 4 s 안', lambda m, r, dt: m['mech']['cause'] == 'sink:knee' and m.get('afterGetup'))
