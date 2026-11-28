// 다시 보는 쪽: 싸움 한 판에서 deepenWound 부름과 strike 가 null 인 장부 스텝을 셈 (읽기만)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const a = Object.fromEntries(process.argv.slice(2).map((x) => { const m = x.match(/^--([^=]+)=(.*)$/); return [m[1], m[2]]; }));
const ROOT = resolve(a.root); const H = await import(pathToFileURL(join(ROOT, 'tools/sim/harness_m.mjs')).href);
const W = a.w, s = +a.seed; let k = 0; const out = { deep: [], nullStrike: [], pierced: 0 };
const G = H.newRound({ walls: true, seed: s, weapon: W, weapon2: W, AI2Class: H.AI });
for (const f of [G.player, G.enemy]) { const o = f.deepenWound.bind(f); f.deepenWound = (h, w, d, e) => { out.deep.push({ k, vic: f.index, part: h.part, sevBefore: w?.severity, d, dead: f.state === 'dead' }); return o(h, w, d, e); }; }
const C = G.combat; const ps = C.pierceStep?.bind(C);
const seen = new Set();
if (ps) C.pierceStep = function (world, p, dt) { const r = ps(world, p, dt); if (p.pierced && !seen.has(p)) { seen.add(p); out.pierced++; if (!p.woundObj) out.nullStrike.push({ k, part: p.pr?.v?.part ?? null, inherited: !!p.wrec && p.wrec.woundObj === p.woundObj }); else if (p.wrec && p.wrec.woundObj === p.woundObj && out.deep) (out.inh ??= []).push({ k, part: p.pr?.v?.part }); } return r; };
for (; k < 3600 && !G.over; k++) G.step();
console.log(JSON.stringify({ W, seed: s, pierced: out.pierced, deep: out.deep, noWound: out.nullStrike, inh: out.inh ?? [] }));
