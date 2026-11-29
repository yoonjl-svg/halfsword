import sys,json,collections
# 칸 = (파일 꼬리표, 칼, 후보, 줄 이름)
def line(r):
    t=r.get('test')
    if t=='T13':
        if r.get('hold',0)>=15: return 'S 0.8x15s'
        if r.get('hold')==3: return 'S 0.95x3s'
        if r.get('tilt'): return 'S tilt30'
        if r.get('mult') in (1.05,): return 'S 1.05x0.6s'
        return 'T13'+('h' if r.get('mh') else 'f')
    if t=='T14':
        if r.get('offcap'): return 'S off'
        if r.get('hold')==3: return 'S T14 0.95x3s'
        if r.get('mult')==1.05: return 'S T14 1.05'
        return 'T14'+('h' if r.get('mh') or r.get('mode')=='hand' else 'f')
    if t=='ROT': return 'S rot'
    if t=='T15':
        if r.get('k') in (0.95,1.05): return 'S T15 0.95/1.05'
        if r.get('v0')==4: return 'S T15 4m/s'
        return 'T15'
    return t
agg=collections.OrderedDict(); fails=collections.defaultdict(list)
for f in sys.argv[1:]:
    tag=f.split('/')[-1].rsplit('_',1)[0]
    for l in open(f):
        r=json.loads(l); k=(tag,r.get('W','?'),r.get('cand','?'),line(r))
        a=agg.setdefault(k,[0,0,0])
        if r.get('err') or r.get('na'): a[2]+=1; fails[k].append('ERR '+str(r.get('err'))); continue
        ok=r.get('ok')
        if r.get('test')=='PAIR': ok = r['dP']<1e-3 and r['posSteps']==0
        if r.get('test')=='LEN': ok = r['maxDiff']<1e-6
        if ok is None: continue
        a[1]+=1; a[0]+= bool(ok)
        if not ok: fails[k].append(r)
for k,(p,n,e) in agg.items(): print(*k, f'{p}/{n}', f'err{e}' if e else '')
if '-v' in sys.argv[0:1]: pass
