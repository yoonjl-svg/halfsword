import sys,json,collections
sys.path.insert(0,sys.argv[1]); 
exec(open(sys.argv[1]+'/sum4.py').read().split('agg=')[0])
agg=collections.OrderedDict(); fails=collections.defaultdict(list)
for f in sys.argv[2:]:
    tag=f.split('/')[-1].rsplit('_',1)[0]
    for l in open(f):
        r=json.loads(l); ln=r.get('tag') or line(r); k=(tag,r.get('W','?')[:4],r.get('cand','?'),ln)
        a=agg.setdefault(k,[0,0,0])
        if r.get('err') or r.get('na'): a[2]+=1; fails[k].append('ERR '+str(r.get('err'))); continue
        ok=r.get('ok')
        if r.get('test')=='PAIR': ok = r['dP']<1e-3 and r['posSteps']==0
        if r.get('test')=='LEN': ok = r['maxDiff']<1e-6
        if r.get('dMass') or r.get('dI'): a[2]+=1000
        if ok is None: continue
        a[1]+=1; a[0]+= bool(ok)
        if not ok: fails[k].append(r)
for k,(p,n,e) in agg.items(): print(*k, f'{p}/{n}', f'err{e}' if e else '')
