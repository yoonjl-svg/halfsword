# run_table.py — (읽기만) 뛰기 표: r99/run_jobs.txt 의 결과(칸 × 치기 넷)를 한 표로 — 세 무기의 빠르기 · 멈춤 · 넘어짐 · 맞았을 때 넘어짐 · 도움 크기
#  python3 run_table.py <결과 폴더>
import sys, json, statistics as st, os
d = sys.argv[1]
med = lambda a: (st.median(a) if a else float('nan'))
names = {'M': '본판 그대로', 'T0': '옛 바탕(한도 2.3 · 도움 0)', 'A05': '세움 50 + 밀기 0.05', 'A10': '세움 50 + 밀기 0.10', 'A05x': '0.05 + 맞으면 꺼짐', 'A10x': '0.10 + 맞으면 꺼짐'}
print('| 칸 | 무기 | 빠르기(실제 m/s) | 안 치고 넘어짐 | 멈추는 거리 m | 발 미끄럼(1 m 마다 mm) | 미는 힘 평균(체중 %) | 맞아 넘어짐: 앞으로 밂 · 옆 · 뒤로 밂 (/16) | 치기 앞 한 스텝 바뀜 최고 m/s | 맞은 뒤 꺼진 시간 s |')
print('|---|---|---|---|---|---|---|---|---|---|')
tot = {}
for c in names:
    R = {}
    for k in 'nfsb':
        p = f"{d}/{c}_{k}.json"
        R[k] = json.load(open(p)) if os.path.exists(p) else []
    for w in ('longsword', 'rapier', 'zweihander'):
        n = [r for r in R['n'] if r['weapon'] == w]
        if not n: continue
        ok = [r for r in n if not r['fell']]
        kf = [sum(1 for r in R[k] if r['weapon'] == w and r['kicked'] and r['fell']) for k in 'fsb']
        kn = [sum(1 for r in R[k] if r['weapon'] == w and r['kicked']) for k in 'fsb']
        jr = max([r['joltRun'] for k in 'nfsb' for r in R[k] if r['weapon'] == w] or [0])
        off = med([r['offT'] for k in 'fsb' for r in R[k] if r['weapon'] == w and r['kicked']])
        t = tot.setdefault(c, [0, 0, 0, 0, 0]); t[0] += sum(1 for r in n if r['fell']); t[1] += len(n)
        for i in range(3): t[2 + i] += kf[i]
        print(f"| {names[c]} | {w} | {med([r['vEndReal'] for r in n]):.2f} | {sum(1 for r in n if r['fell'])}/{len(n)} | {med([r['stopDist'] for r in ok if r['stopDist'] is not None]):.2f} | {1000 * med([r['slipPerM'] for r in n]):.0f} | {100 * med([r['aidAvgBW'] for r in n]):.1f} | {kf[0]} · {kf[1]} · {kf[2]} (친 판 {kn[0]} · {kn[1]} · {kn[2]}) | {jr:.2f} | {off:.2f} |")
print()
print('세 무기 합(48 판씩): ' + ' / '.join(f"{names[c]} — 안 치고 넘어짐 {t[0]}/{t[1]} · 맞아 넘어짐 앞 {t[2]} · 옆 {t[3]} · 뒤 {t[4]}" for c, t in tot.items()))
