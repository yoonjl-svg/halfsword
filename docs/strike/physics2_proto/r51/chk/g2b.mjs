// r50/chk/same_path.mjs 와 같은 꼴 · 길이를 스텝 수로 받는다.
// node same_path_n.mjs <나무> raw <스텝> <씨앗>
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const [root, mode, steps = '1800', seed = '7'] = process.argv.slice(2);
const u = (p) => pathToFileURL(join(root, p)).href;
const H = await import(u('tools/sim/harness_m.mjs'));
const G = mode === 'stand' ? H.newRound({ walls: true, seed: +seed, weapon: 'rapier', weapon2: 'longsword' }) : H.newRound({ walls: true, seed: +seed, weapon: 'rapier', weapon2: 'longsword', AI2Class: H.AI });
if (mode === 'hook') {
  const Hn = await import(u('tools/sim/honesty.mjs'));
  const bodiesOf = (f) => { const seen = new Set(), out = []; for (const [n, b] of [...Object.entries(f.bodies), ['sword', f.sword]]) if (b && !seen.has(b.handle)) { seen.add(b.handle); out.push([n, b]); } return out; };
  const LP = Hn.attach(G.world, bodiesOf(G.player), { fighter: G.player }), LE = Hn.attach(G.world, bodiesOf(G.enemy), { fighter: G.enemy });
  LP.foe = LE; LE.foe = LP;
  Hn.hook(G, [LP, LE]);
}
const n = +steps;
const lines = [];
for (let i = 0; i < n; i++) {
  G.step();
  const h = createHash('sha1');
  for (const f of [G.player, G.enemy]) for (const b of [...Object.values(f.bodies), f.sword]) {
    if (!b) continue; const t = b.translation(), r = b.rotation(), v = b.linvel(), w = b.angvel();
    h.update(new Float64Array([t.x, t.y, t.z, r.x, r.y, r.z, r.w, v.x, v.y, v.z, w.x, w.y, w.z]));
  }
  h.update(`${G.player.state}|${G.enemy.state}|${G.player.hp ?? ''}|${G.enemy.hp ?? ''}`);
  lines.push(h.digest('hex').slice(0, 12));
}
process.stdout.write(lines.join('\n') + '\n');
