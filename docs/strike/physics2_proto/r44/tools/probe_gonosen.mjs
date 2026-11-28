// r44 — secret_sfx.test 'AI 고노센' 장면(씨앗 1 · 장검 대 우치가타나 · 숙련도 5)에서 12 s 동안 칼끝 장부 · 상처 · 몸 상태를 적음 (읽기만 · 시험과 같은 사람 걸음)
import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const ROOT = resolve(process.argv[2] ?? '.'); const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const H = await imp('tools/sim/harness_m.mjs'); const { Combat } = await imp('src/combat.js');
const g = H.newRound({ walls: false, weapon: 'longsword', weapon2: 'uchigatana', seed: 1, persona: { proficiency: 5 } });
const A = g.ai, E = g.enemy; const log = [];
if (Combat.prototype.pierceStep) { const o = Combat.prototype.pierceStep; Combat.prototype.pierceStep = function (w, p, dt) { const was = p.pierced; o.call(this, w, p, dt); if (p.pierced && !was) log.push(`t ${g.t.toFixed(2)} 뚫림 ${p.pr.w.fighter.name}→${p.pr.v.part}`); }; }
const ow = g.combat.hooks.onWound; g.combat.hooks.onWound = (a, v, r, ...x) => { ow?.(a, v, r, ...x); log.push(`t ${g.t.toFixed(2)} 상처 ${a.name}→${r.zone}:${r.type} sev ${(+r.severity).toFixed(2)}`); };
g.before = () => g.player.move.set(0, g.t > 2 && E.foeDistance() > A.M.reach ? 0.6 : 0);
let firstNear = null;
for (let i = 0; i < 120 * 12; i++) { g.step(); const near = g.t > 2.6 && E.state === 'stand' && g.player.state === 'stand' && E.foeDistance() < A.M.reach + 0.3 && A.secretFree() && !A.secretRun; if (near && firstNear == null) firstNear = g.t; }
console.log(`처음 '가까움' ${firstNear?.toFixed(2) ?? '없음'} · 끝 상태 P ${g.player.state} E ${E.state}`); console.log(log.slice(0, 12).join('\n'));
