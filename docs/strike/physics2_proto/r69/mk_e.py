import sys
p, v = sys.argv[1], sys.argv[2]
t = open(p).read()
a = " && !((!this.legs.F.stance && this.legs.F.kind === 'req') || (!this.legs.B.stance && this.legs.B.kind === 'req'))) want.addScaledVector(fwd, -(want.x * fwd.x + want.z * fwd.z));"
b = "const reqHalt = this.lastTDKind === 'req' && !(mv && mv.lengthSq() > 1e-6);"
assert t.count(a) == 1 and t.count(b) == 1
if '1' in v: t = t.replace(a, ") want.addScaledVector(fwd, -(want.x * fwd.x + want.z * fwd.z));")
if '2' in v: t = t.replace(b, "const reqHalt = this.lastTDKind === 'req';")
open(p, 'w').write(t)
