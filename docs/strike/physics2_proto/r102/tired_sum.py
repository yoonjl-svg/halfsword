# tired_sum.py — (읽기만) 지친 몸의 싸움(fall_context.mjs 의 f_*.json)을 칸마다 더함: 넘어짐 · 제풀에 · 산 몸 시간 · 넘어질 때 지침 단계
#  python3 tired_sum.py 이름=<폴더> …
import sys, json, glob, collections
for a in sys.argv[1:]:
    n, d = a.split('=', 1); J = [json.load(open(f)) for f in sorted(glob.glob(d + '/f_*.json'))]
    F = [r for j in J for r in j['falls']]; g = sum(j['fights'] for j in J); m = sum(j['bodyMin']['all'] for j in J)
    c = lambda k: ' · '.join(f'{x} {y}' for x, y in collections.Counter(k(r) for r in F).most_common())
    print(f"{n}: {g} 판 · 넘어짐 {len(F)} · 제풀에 {sum(1 for r in F if r['self'])} · 묶음마다 {[j['nFalls'] for j in J]} · 산 몸 시간 {m:.1f} / {g} 분(몸마다 평균 {30 * m / g:.1f} s) · 지침 단계 {c(lambda r: r['lvl'])} · 까닭 {c(lambda r: r['why'])} · 그때 제 칼 {c(lambda r: r['strokeOnset'])}")
