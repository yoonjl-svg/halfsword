// dbg1.mjs — 한 판(상대 앞 · 탭 하나)에서 고친 가지의 물음 값들을 찍는다 (재기만 · 찍는 줄을 넣은 사본 칸에서만 돈다)
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const ROOT = resolve(String(args.root));
const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const DT = H.DT, v = +args.v, foeD = +(args.foe ?? 3.5);
class Dummy { constructor(me) { this.me = me; this.stats = {}; } update() { this.me.move.set(0, 0); this.me.stickX = 0; this.me.stickY = 0; } }
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const G = H.newRound({ walls: false, weapon: String(args.weapon ?? 'rapier'), seed: 100 + v, AIClass: Dummy, gap: foeD });
const P = G.player, R = rng(1000 + v * 7919);
P.humanInput = true;
for (let i = 0; i < Math.round((3.0 + 0.013 * (v - 320)) / DT); i++) { P.move.set(0, 0); P.stickX = 0; P.stickY = 0; G.step(); }
P.stamina.value = 100;
const ph = 1.2 + 0.6 * R(); let tapped = null, last = '';
const L = P.gait.legs; const was = { F: true, B: true };
for (let i = 0; i < 4 / DT; i++) {
  const t = i * DT; const on = !(tapped != null && t >= tapped + 1.0);
  P.move.set(0, on ? 1 : 0); P.stickX = 0; P.stickY = on ? 1 : 0; P.runReach = 0;
  if (tapped == null && t >= ph) { tapped = t; P.skill.thrust(); console.log('탭 t=' + t.toFixed(2) + ' dfoe=' + P.foeDistance().toFixed(2)); }
  let rec = null; globalThis.__dbg = tapped != null ? (o) => { rec = o; } : null;
  was.F = L.F.stance; was.B = L.B.stance;
  G.step();
  const dt = tapped != null ? (t - tapped).toFixed(2) : '-';
  for (const k of ['F', 'B']) if (was[k] && !L[k].stance) console.log(`  +${dt} 뗌 ${k} ${L[k].kind}${P.gait.req?.swap ? ' swap' : ''} dfoe=${P.foeDistance().toFixed(2)}`);
  for (const k of ['F', 'B']) if (!was[k] && L[k].stance) console.log(`  +${dt} 디딤 ${k}`);
  if (rec && rec.st[0] && rec.st[1]) { const s = JSON.stringify(rec); const key = JSON.stringify({ ...rec, age: 0, vfw: 0, d1: 0, comAhead: 0 }); if (key !== last) { console.log(`  +${dt} 물음 ${s}`); last = key; } }
  if (P.state !== 'stand') { console.log(`  +${dt} 넘어짐 state=${P.state}`); break; }
}
