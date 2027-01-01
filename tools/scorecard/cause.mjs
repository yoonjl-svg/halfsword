// cause.mjs — 넘어짐의 까닭을 가르는 '끄기' 앞머리 (재기 전용 · 게임 파일은 안 건드림 · 물리 3.0 1 바퀴 걸음 1-1). 어떤 재기 도구든 돌기 앞에 이 프로세스에서만 몸을 덮어쓴다.
//  쓰기: SCORE_ROOT=<칸 뿌리> CAUSE=<꼴[,꼴]> node --import ./tools/scorecard/cause.mjs <도구 …>     건 꼴과 걸린 횟수를 표준 오류에 남긴다 — 0 이면 안 걸린 것
//   back0    뒤로 가는 조종을 0 으로 (AI 가 정한 move 의 뒤 몫만 · 옆과 앞은 그대로 · 걸음 공격의 부탁(gait.req)은 안 건드림)
//   clash0   칼끼리 부딪히지 않음 (칼의 충돌 거름에서 '칼'을 뺌 — 막기도 안 됨)
//   arm05    칼을 올리는 동안(AI 의 windup · approach · rdWind) 팔 · 칼이 몸통을 되미는 모멘트의 절반을 밖에서 지우고, 다리가 맞받는 몫도 절반으로
//   gait:jp · gait:de   걸음 값(gait.P)을 일본 · 독일(= 바탕 GAIT) 것으로 — 칼과 AI 는 그대로
//   it:cut · it:follow · it:cad   베기 · 지나 딛기를 런지로 바꾸는 칸 뺌 · 앞발 먼저 차례 뺌 · 보폭 상한과 박자와 두 발 디딤 몫을 독일 것
//   it:all · it:pair · it:rhythm · it:stance   이탈리아 걸음의 몸만: 걸음 값 전부 독일 것 · 짝걸음만 뺌 · 박자 걸음만 뺌 · 자세 너비와 길이만 독일 것 (걸음 1-2 의 가르기)
//   jp:cut · jp:settle · jp:low · jp:follow   일본 걸음의 몸만: 베며 내딛기와 끌어붙임만 뺌(지나 딛기로) · 서 있는 자세 고쳐 딛기만 뺌 · 골반 높이만 독일 것 · 가까이서 앞발 먼저 딛는 차례만 뺌
//   때와 몫을 더 가르기(12/31 감사의 넷째 답): jp:lowS · jp:lowW  선 높이만 · 걷는 높이만 독일 것 | jp:lowSh · jp:lowWh · jp:lowh  그 절반(유파 값과 독일 값의 가운데 · 끝은 둘 다)
//     jp:lowB · jp:lowBh  뒤로 갈 때만 걷는 높이를 독일 것 · 그 절반 (12/31 감사의 다섯째 답 — 일본의 낮은 자세는 사장님이 정하신 방향이라 덜 잃는 차례로)
//     jp:followB · jp:followF  앞발 먼저 차례를 뒤로 갈 때만 · 앞으로 갈 때만 뺌 | it:len · it:wid · it:back  자세 길이만 · 너비만 · 뒤로 갈 때만 길이와 너비를 독일 것 | it:lenh · it:widh · it:backh · it:stanceh  그 절반
//     뒤로 · 앞으로 갈 때 = 조종(move)의 앞뒤 몫이 0.1 을 넘고 옆 몫보다 작지 않을 때. 읽을 때마다 그때의 조종으로 정함
//   it:bmul  이탈리아의 '뒤 느려짐 없앰'을 뺌 = 첫 뒷걸음부터 모든 유파처럼 × 0.7 (2 바퀴 · 가르기만) | it:settle  일본처럼 서 있는 동안 자세를 고쳐 딛음
//   gait:it   모든 몸의 걸음 값을 이탈리아 것으로
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const want = String(process.env.CAUSE ?? '').split(',').filter(Boolean);
if (want.length) {
  const u = (p) => pathToFileURL(join(resolve(process.env.SCORE_ROOT), p)).href;
  const { Fighter } = await import(u('src/fighter.js')), { AI } = await import(u('src/ai.js')), { Gait, gaitParams } = await import(u('src/gait.js')), { GAIT } = await import(u('src/config.js'));
  const { BIT, WEAPON_GROUPS } = await import(u('src/self_contact.js')), { LegDrive } = await import(u('src/legs_vmc.js')), { Vector3 } = await import(u('node_modules/three/build/three.module.js'));
  const DE = (...k) => Object.fromEntries(k.map((q) => [q, GAIT[q]]));
  const PART = { 'it:all': null, 'it:pair': { pair: undefined }, 'it:rhythm': { rhythm: undefined }, 'it:stance': DE('guardLength', 'guardWidth', 'width', 'minWidth'),
    'it:bmul': { backMul: undefined, backCap: undefined }, 'it:settle': { settleStance: true },
    'it:cut': { cutStep: undefined, passAs: undefined }, 'it:follow': { footwork: undefined }, 'it:cad': { ...DE('maxStride', 'cadence0', 'dsFrac'), strideK: undefined },
    'jp:cut': { cutStep: undefined, passAs: undefined }, 'jp:settle': { settleStance: false }, 'jp:low': DE('guardHeight', 'walkHeight'), 'jp:follow': { footwork: undefined } };
  const HALF = (...k) => (v) => Object.fromEntries(k.map((q) => [q, (v[q] + GAIT[q]) / 2])), WID = ['guardWidth', 'width', 'minWidth'], ST = ['guardLength', ...WID];
  const dir = (g) => { const m = g.f.move; return Math.abs(m.y) > 0.1 && Math.abs(m.y) >= Math.abs(m.x) ? Math.sign(m.y) : 0; };
  /** 그 쪽(sg)으로 갈 때만 to 의 값을, 아니면 유파 값을 내는 칸 */
  const WHEN = (sg, to) => (v, g) => Object.defineProperties({}, Object.fromEntries(Object.entries(typeof to === 'function' ? to(v) : to).map(([q, x]) => [q, { enumerable: true, get: () => (dir(g) === sg ? x : v[q]) }])));
  Object.assign(PART, { 'jp:lowS': DE('guardHeight'), 'jp:lowW': DE('walkHeight'), 'jp:lowSh': HALF('guardHeight'), 'jp:lowWh': HALF('walkHeight'), 'jp:lowh': HALF('guardHeight', 'walkHeight'),
    'jp:lowB': WHEN(-1, DE('walkHeight')), 'jp:lowBh': WHEN(-1, HALF('walkHeight')), 'jp:followB': WHEN(-1, { footwork: undefined }), 'jp:followF': WHEN(1, { footwork: undefined }),
    'it:len': DE('guardLength'), 'it:wid': DE(...WID), 'it:back': WHEN(-1, DE(...ST)), 'it:lenh': HALF('guardLength'), 'it:widh': HALF(...WID), 'it:stanceh': HALF(...ST), 'it:backh': WHEN(-1, HALF(...ST)) });
  const n = {}, hit = (k) => { n[k] = (n[k] ?? 0) + 1; }, has = (k) => want.includes(k);
  for (const k of want) if (!['back0', 'clash0', 'arm05', 'gait:jp', 'gait:de', 'gait:it', ...Object.keys(PART)].includes(k)) { console.error(`cause: ${k} 없음`); process.exit(3); }

  const up = new WeakMap(), upd = AI.prototype.update; // 칼을 올리는 중인 몸
  AI.prototype.update = function (...a) { const r = upd.apply(this, a); up.set(this.me, this.mode === 'attack' && ['windup', 'approach', 'rdWind'].includes(this.phase)); return r; };

  const step = Fighter.prototype.step;
  Fighter.prototype.step = function (dt) {
    if (has('back0') && this.move.y < 0) { this.move.y = 0; hit('back0'); }
    if (has('clash0') && this.sword) for (let i = 0; i < this.sword.numColliders(); i++) { const c = this.sword.collider(i); if (c.collisionGroups() === WEAPON_GROUPS) { c.setCollisionGroups(WEAPON_GROUPS & ~BIT.weapon); hit('clash0'); } }
    const r = step.call(this, dt);
    const D = this.legDrive;
    if (has('arm05') && D?._half && this.state === 'stand') { const m = D.armM; this.bodies.chest.applyTorqueImpulse({ x: -m.x * dt, y: -m.y * dt, z: -m.z * dt }, true); hit('arm05'); } // armM 은 이미 절반 = 남은 몫과 같은 크기를 지움
    return r;
  };
  if (has('arm05')) { // armM 은 앞 값에 섞어 가므로(lerp) 온 값을 따로 들고 절반만 보여 준다
    const upName = Object.getOwnPropertyNames(LegDrive.prototype).find((k) => k !== 'constructor' && /armOk2 = this\.armOk/.test(String(LegDrive.prototype[k])));
    if (!upName) { console.error('cause: arm05 를 걸 자리를 못 찾음'); process.exit(3); }
    const f0 = LegDrive.prototype[upName];
    LegDrive.prototype[upName] = function (...a) {
      if (!this._raw) { const raw = (this._raw = new Vector3()), D = this; this.armM.lerp = function (t, k) { raw.lerp(t, k); D._half = !!up.get(D.f ?? D.fighter); return this.copy(raw).multiplyScalar(D._half ? 0.5 : 1); }; const set = this.armM.set; this.armM.set = function (x, y, z) { raw.set(x, y, z); D._half = false; return set.call(this, x, y, z); }; }
      return f0.apply(this, a);
    };
  }
  const g = want.find((k) => k.startsWith('gait:'));
  if (g) Object.defineProperty(Gait.prototype, 'P', {
    configurable: true, get() { return this._P; },
    set(v) { hit(g); const f = this.f ?? this.fighter; this._P = g === 'gait:de' || !f ? (g === 'gait:de' ? GAIT : v) : gaitParams(Object.create(f, { swordArt: { value: { ...(f.swordArt ?? {}), tradition: g === 'gait:it' ? 'italian' : 'japanese' } }, schoolFootwork: { value: true } })); },
  });
  const pt = want.find((k) => k in PART), TR = pt?.startsWith('it:') ? 'italian' : 'japanese';
  if (pt) Object.defineProperty(Gait.prototype, 'P', { configurable: true, get() { return this._P; }, set(v) { if (v?.tradition !== TR) { this._P = v; return; } hit(pt); const o = typeof PART[pt] === 'function' ? PART[pt](v, this) : PART[pt]; this._P = o ? Object.create(v, Object.getOwnPropertyDescriptors(o)) : GAIT; } });
  process.on('exit', () => console.error(`cause: ${want.join(',')} · 걸린 횟수 ${want.map((k) => `${k} ${n[k] ?? 0}`).join(' · ')}`));
}
