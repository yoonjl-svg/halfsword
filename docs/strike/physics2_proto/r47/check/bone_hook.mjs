// 머리 뼈 띠 사건 적기 (읽기만): pierceBone 앞뒤로 band 가 서고 풀리는 스텝과 깊이 · 풀린 까닭
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const CM = await import(pathToFileURL(join(process.cwd(), 'src/combat.js')).href);
const EV = [];
const o = CM.Combat.prototype.pierceBone;
CM.Combat.prototype.pierceBone = function (p, vcol, tip, B) {
  const had = p.band ? { ...p.band } : null; const br0 = p.boneBroke; const prev = p.bdep;
  const F = o.call(this, p, vcol, tip, B);
  if (p.zone !== 'head') return F;
  const ctx = globalThis.__wctx || {};
  if (!had && p.band) EV.push({ seed: ctx.seed, k: this.stepNo, ev: 'set', h0: +p.band.h0.toFixed(4), prev: prev == null ? null : +prev.toFixed(4) });
  if (had && !p.band) EV.push({ seed: ctx.seed, k: this.stepNo, ev: p.boneBroke > br0 ? 'broke' : 'back', h0: +had.h0.toFixed(4), dep: +p.bdep.toFixed(4) });
  return F;
};
process.on('exit', () => writeFileSync(process.env.BOUT, JSON.stringify(EV)));
