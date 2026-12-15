# 규칙을 일부러 어기게 src 를 고친 뒤 시험 파일을 돌려 깨지는지 봄 (재기만 · 칸 r90/mut = 본판 + 시험 패치) — python3 mut.py <칸> <이름> …
import subprocess, sys, re, os
cell = sys.argv[1]; names = sys.argv[2:]
def sub(path, old, new, count=1):
    p = os.path.join(cell, path); s = open(p, encoding='utf-8').read()
    assert s.count(old) == count, f'{path}: {s.count(old)} 번 나옴 — {old[:60]}'
    open(p, 'w', encoding='utf-8').write(s.replace(old, new))
MUT = {
  'mord_nofire': (lambda: sub('src/ai.js', "    if (!mordHeadReach(me)) return false;\n    return this.mordGo();", "    if (!mordHeadReach(me)) return false;\n    return false;"), ['mordschlag', 'secret_sfx']),
  'mord_nowindow': (lambda: sub('src/ai.js', "    if (!(P.win > 0) || busy || !this.secretFree()", "    if (busy || !this.secretFree()"), ['mordschlag', 'secret_sfx']),
  'mord_noreach': (lambda: sub('src/ai.js', "    if (!mordHeadReach(me)) return false;\n    return this.mordGo();", "    return this.mordGo();"), ['mordschlag', 'secret_sfx']),
  'sfx_nosound': (lambda: sub('src/ai.js', "    useSecret(this.me); // 판당 쓸 수 셈 (10/29 19:5x — 사람 창과 같은 칸 fighter.secretUsed)\n    this.secretBursts = (this.secretBursts ?? 0) + 1; // 결정타 연출 (터뜨림 = 낸 순간)\n    this.setTechCue(S.nameKo ?? S.name, 'secret');\n    return true;\n  }\n\n  /** 비기를 낸다", "    useSecret(this.me); // 판당 쓸 수 셈 (10/29 19:5x — 사람 창과 같은 칸 fighter.secretUsed)\n    this.setTechCue(S.nameKo ?? S.name, 'secret');\n    return true;\n  }\n\n  /** 비기를 낸다"), ['secret_sfx']),
  'sfx_at_press': (lambda: sub('src/ai.js', "    const busy = !!this.secretRun || this.drillOut || kneeling;\n    // 몸 붙이기 (mordPressGo)", "    const busy = !!this.secretRun || this.drillOut || kneeling;\n    if (me.barge?.phase === 'press' && !P.mutS) { P.mutS = 1; this.secretBursts = (this.secretBursts ?? 0) + 1; }\n    // 몸 붙이기 (mordPressGo)"), ['secret_sfx']),
  'sfx_at_window': (lambda: sub('src/ai.js', "      P.win = SECRET.playerWindow;\n      P.wins++;\n    }\n    if (!(P.win > 0) || busy || !this.secretFree()", "      P.win = SECRET.playerWindow;\n      P.wins++;\n      this.secretBursts = (this.secretBursts ?? 0) + 1;\n    }\n    if (!(P.win > 0) || busy || !this.secretFree()"), ['secret_sfx']),
  'run_ignore_fast': (lambda: sub('src/run.js', "if (R.hold >= RUN.hold - 1e-9 && !(f.gait.fastK > 1)) {", "if (R.hold >= RUN.hold - 1e-9) {"), ['run_burst_foot']),
  'icp_nocv': (lambda: sub('src/ai_intercept.js', "  S.cvTry++;\n", "\n"), ['ai_intercept']),
  'w_cv_thin': (lambda: sub('src/ai_intercept.js', "  S.cvTry++;\n", "  if (S.arm % 4 === 0) S.cvTry++;\n"), ['ai_intercept']),
  'w_grace': (lambda: sub('src/ai.js', "me.barge?.phase === 'step' ? me.barge : null)", "null)"), ['mordschlag', 'secret_sfx']),
  'w_keep_push': (lambda: sub('src/ai.js', "    this.press.win = 0; // 창 하나에 한 번\n    this.press.go = this.press.goBarge = false;", "    this.press.win = 0; // 창 하나에 한 번\n    this.press.go = this.press.goBarge = this.press.go;"), ['mordschlag']),
  'w_fire_in_press': (lambda: sub('src/ai.js', "    if (!(P.win > 0) || busy || !this.secretFree()", "    if (!(P.win > 0 || me.barge?.phase === 'press') || busy || !this.secretFree()"), ['mordschlag', 'secret_sfx']),
  'w_run_overrun': (lambda: sub('src/run.js', "R.hold >= RUN.hold - 1e-9 && !(f.gait.fastK > 1)", "R.hold >= RUN.hold - 1e-9 && (!(f.gait.fastK > 1) || R.hold >= RUN.hold + 0.3)"), ['run_burst_foot']),
  'icp_noarm': (lambda: sub('src/ai_intercept.js', "  S.arm++;\n", "\n"), ['ai_intercept']),
}
for n in names:
    subprocess.run(['git', '-C', cell, 'checkout', '-q', '--', 'src'], check=True)
    fn, tests = MUT[n]; fn()
    for t in tests:
        r = subprocess.run(['node', '--test', f'tools/sim/{t}.test.mjs'], cwd=cell, capture_output=True, text=True)
        out = r.stdout
        fails = re.findall(r'^not ok \d+ - (.*)$', out, re.M)
        errs = re.findall(r"error: \|-\n\s+(.*)|error: '(.*)'", out)
        errs = [(a or b)[:230] for a, b in errs]
        m = re.search(r'^# pass (\d+)', out, re.M); f = re.search(r'^# fail (\d+)', out, re.M)
        print(f'[{n}] {t}: 통과 {m and m[1]} · 깨짐 {f and f[1]}')
        for i, x in enumerate(fails): print(f'    깨진 시험: {x[:110]}'); 
        for e in errs: print(f'      글: {e}')
    subprocess.run(['git', '-C', cell, 'checkout', '-q', '--', 'src'], check=True)
