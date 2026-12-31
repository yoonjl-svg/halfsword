// step_look.mjs — '눈에 달라지는 것'을 세는 앞머리 (재기 전용 · 게임 파일은 안 건드림). 쓰기: SCORE_ROOT=<칸> node --import <이 파일> tools/sim/fall_context.mjs …
//  일본 걸음의 몸마다: 기술 걸음(받은 부탁)의 갈래(내딛기 · 지나 딛기 · 모아 딛기 · 끌어붙임) 수 · 걸음 길이 · 뜬 시간 · 발 차례 바뀜 · 몸 빠르기 · 서 있던 시간. 끝에 'look: {…}' 한 줄
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const { Gait } = await import(pathToFileURL(join(resolve(process.env.SCORE_ROOT), 'src/gait.js')).href);
const A = { sec: 0, dist: 0, steps: 0, flips: 0, k: {} }, W = new WeakMap();
const td = Gait.prototype.touchdown, up = Gait.prototype.update, rq = Gait.prototype.requestStep;
const front = (g, h) => { const x = Math.cos(h), z = -Math.sin(h), F = g.legs.F.plant, B = g.legs.B.plant; return (F.x - B.x) * x + (F.z - B.z) * z > 0 ? 'F' : 'B'; };
Gait.prototype.requestStep = function (o = {}) { const ok = rq.call(this, o); if (ok && this.P.tradition === 'japanese' && this.req.draw) A.ask = (A.ask ?? 0) + 1; return ok; };
Gait.prototype.update = function (dt, ...a) {
  if (this.P.tradition === 'japanese' && this.active && this.f.state === 'stand') { A.sec += dt; A.dist += Math.hypot(this.vf?.x ?? 0, this.vf?.z ?? 0) * dt; }
  return up.call(this, dt, ...a);
};
Gait.prototype.touchdown = function (l, sp) {
  if (this.P.tradition !== 'japanese' || this.f.state !== 'stand') return td.call(this, l, sp);
  const r = this.req, k = l.kind === 'req' && r ? (r.kind === 'retreat' ? '물러딛기' : ((r.kind === 'lunge') !== !!r.swap ? '내딛기' : '지나딛기') + (r.kind === 'lunge' && r.swap ? '(바뀜)' : '')) : l.kind;
  const x0 = l.p0?.x, z0 = l.p0?.z, T = l.T, v = td.call(this, l, sp), q = (A.k[k] ??= { n: 0, len: 0, T: 0, v: 0 });
  q.n++; q.T += T || 0; q.len += Math.hypot(l.plant.x - x0, l.plant.z - z0) || 0; q.v += Math.hypot(this.vf?.x ?? 0, this.vf?.z ?? 0); A.steps++;
  const w = front(this, this.f.heading); if (W.get(this) && W.get(this) !== w) A.flips++; W.set(this, w); return v;
};
process.on('exit', () => console.log('look: ' + JSON.stringify(A)));
