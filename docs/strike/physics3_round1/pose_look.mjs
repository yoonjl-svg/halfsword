// pose_look.mjs — 선 자세와 걷는 자세의 보이는 값을 재는 앞머리 (재기 전용): 일본 · 이탈리아 걸음의 몸마다 골반 높이(설 때 · 걸을 때) · 두 발이 다 딛은 때의 앞뒤 · 좌우 사이 · 골반이 1 초에 오르내린 거리. 끝에 'pose: {…}' 한 줄
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const { Gait } = await import(pathToFileURL(join(resolve(process.env.SCORE_ROOT), 'src/gait.js')).href);
const A = {}, up = Gait.prototype.update, Y = new WeakMap();
Gait.prototype.update = function (dt, ...a) {
  const r = up.call(this, dt, ...a), t = this.P?.tradition;
  if ((t !== 'japanese' && t !== 'italian') || !this.active || this.f.state !== 'stand') { Y.delete(this); return r; }
  const m = this.f.move, d = Math.abs(m.y) > 0.1 && Math.abs(m.y) >= Math.abs(m.x) ? (m.y < 0 ? '뒤로' : '앞으로') : Math.hypot(m.x, m.y) > 0.1 ? '옆으로' : '섬';
  const q = ((A[t] ??= {})[d] ??= { s: 0, y: 0, s2: 0, len: 0, wid: 0, bob: 0 }), y = this.f.bodies.pelvis.translation().y, F = this.legs.F, B = this.legs.B;
  q.s += dt; q.y += y * dt; if (Y.has(this)) q.bob += Math.abs(y - Y.get(this)); Y.set(this, y);
  if (F.stance && B.stance) { const h = this.f.heading, x = Math.cos(h), z = -Math.sin(h), dx = F.plant.x - B.plant.x, dz = F.plant.z - B.plant.z; q.s2 += dt; q.len += Math.abs(dx * x + dz * z) * dt; q.wid += Math.abs(-dx * z + dz * x) * dt; }
  return r;
};
process.on('exit', () => console.log('pose: ' + JSON.stringify(A)));
