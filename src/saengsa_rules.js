// 생사전 규칙 (사장님 10/29 14:1x · 14:2x · 14:5x — 설계 docs/design/saengsa_2026-10-29.md): 대진표 만들기 · 경기 시각 · 상대끼리 경기 저절로 끝내기 · 기권 · 출전 고르기 ·
//  빠른 셈 · 결과 적기 · 쉬는 동안 회복 · 왕의 하사품.
//  순수 함수 — 인물 · 무기 자료는 부르는 쪽이 넘긴다(src/saengsa_roster.js · 시험 tools/sim/saengsa.test.mjs 는 가짜 자료). 값은 config.js SAENGSA 한 곳.
//  대회 t = { v, day, seed, signedAt, teams: [{ mine, members: [사람] }], matches: [경기], status 'active' | 'done', champion, endedAt, chests }
//   사람 = { key '팀-자리', id(인물 id · 'player' · 'nameless'), weapon(내 팀은 첫 경기 무기 배정 전까지 null), school(그 무기 유파), tier(무기 등급), prof { german … chinese (, none) }, hp, injuries [부상], dead,
//          cloth · tag · main · sub(무명 검객만 — 옷 색 줄 번호 · 붙인 이름 · 메인 · 보조 유파 — 대회마다 새로 만든다, makeNameless) · sig(상대 팀 인물만 — 제 전용무기 id · 무기 다섯에 들면 나눠 주기 덤 armScore) }
//   내 팀 무기 = 내가 배정(경기마다 — 사장님 10/29 18:2x · assignWeapons). 신청 때는 배정하지 않는다(사장님 11/18 '캐릭터 선택 ui에는 무기까지 배정할 필요가 없어' —
//    대회에 들 때 내 팀 세 사람은 무기 없이(null) · 첫 경기 화면의 '무기 배정'에서 처음 받는다 · 무기 없는 사람은 나서지 못함 validPicks). 입장 조건 = entryMissing (호칭 · 가진 무기 수)
//   부러진 무기 (사장님 10/29 20:1x): 사람 broken(지금 든 무기가 부러짐) · 내 팀 = 대회 t.broken [무기 id] · 상대 팀 = pool[].broken — 대회 끝까지 그대로 · 결과 fighters[key].broken
//   상대 팀 = { mine false, members, pool: [{ weapon, school, tier }] } — 무기 아홉(SAENGSA.aiPool.size — 11/19 '9개로 하자' · 전 다섯 · 카드 확률 뽑기 · ??? 뺌 — 사장님 10/29 19:5x · 11/19 전용무기를 먼저 넣지 않음 · makePool) · 사람 무기 = aiArm(신청 때 · 경기 뒤마다 — 저마다 가장 잘 맞는 무기)
//   전용무기는 팀마다 하나(사장님 11/18 '전용무기는 팀당 하나야'): 팀 사이에는 막지 않는다 — 상대 팀은 무기 묶음에 우연히 들 때만 · 내가 가졌으면 내 팀도 배정 (createTournament 머리말)
//  시험판(cfg.testMode — 사장님 10/29 17:5x): 신청 창 늘 열림 · 내 경기는 두 팀을 알면 바로 · 상대끼리 경기는 앞 대진이 다 끝나면 바로 · 쉬는 시간 · 대진 시각 · 기권 없음 · 결과 시각 = 셈한 때
//  바로 시작(cfg.instant — 사장님 11/12 '참여하면 바로 시작 … 밤 10시부터 새벽 2시 사이'): 경기 차례 · 결과 시각은 시험판과 같다(noWait) · 신청 창(열리는 때) · 기권 마감 · 한 열림에 대회 하나는 그대로
//   부상 = { part 'arm' | 'leg' | 'torso' | 'head', sev(상처 심각도 — combat.js 와 같은 잣대), rests } · 중상 = sev ≥ SAENGSA.seriousAt · 경상 = woundMin ~ 그 밑
//    나은 흔적(11/21 — sev < woundMin · 경상이 쉬어 나으면 woundMin − restEdge 0.09 로 남음 · isTrace): 부상이 아님 — 부상 줄 · 힘 · 쉼 단계 · 고르기 어디에도 안 셈(injuriesOf 로 거름) ·
//     실제 싸움에는 닫힌 상처로 들고 감(saengsa_match.js snapshotFromPerson). 같은 부위를 또 다치면 새 부상이 덮음(addInjury). 옛 저장(saengsa-1 · 2)에는 흔적이 없다(모든 부상 ≥ woundMin)
//    rests 는 10/29 쉼 규칙(경상 두 번 쉬면 나음)의 쉰 수 — 11/21 쉼 규칙(한 단계씩 나음 · rest)부터 읽지 않는다(새 부상은 0 · 옛 저장 꼴 그대로 둠)
//   팀 0 = 내 팀(자리 0 = 나) · 대진표 자리는 씨앗으로 섞는다 · 첫 대진 경기만 a · b(팀 번호)를 적고, 다음 대진은 앞 두 경기의 이긴 팀(sidesOf).
//  경기 = { id 'r<대진>m<번호>', round, index, a, b, result } · 결과 = { at(저장 시각), winner 'a' | 'b', entrants { a: [key], b: [key] }, fighters { key: { hp, injuries, alive, downed? } },
//   by 'quick' | 'engine' | 'forfeit', seed, ver, pre { a: [사람], b: [사람] }, rest? { key: 쉼 } } — seed · entrants · pre(경기 전 두 팀) · ver 는 2단계 다시보기 몫(사장님 10/29 14:5x — 같은 씨앗 · 같은 판으로 다시 셈).
//   rest = 이긴 팀에서 그 경기에 나서지 않아 쉰 사람마다 되찾은 것 { gain(되찾은 체력), steps: [{ part, from 'serious' | 'light' }], hp, injuries(쉰 뒤) } — 결과 카드 글 몫 (11/21 · 결승 뒤 · 옛 저장에는 없음)
//   2단계 엔진(실제 싸움 — 2:2 · 11/20 부터 3:3 까지)도 같은 꼴을 돌려준다(matchSetup → 엔진 → finishMine · 설계 §8).
//   downed = 코마(11/21 — 이긴 편에서 출혈 · 기절로 쓰러졌다 산 사람: 체력 SAENGSA.downedHp · 중상 하나 넘게 · saengsa_match.js resultFromMatch · 빠른 셈 quickResolve) — 결과 카드 '코마' · 옛 저장에는 없음
//   쉼 물건 (11/21 E — config SAENGSA.items): 팀 items { aid: 응급처치약 수 } · boxes [다음 무기상자 무기 — 대회를 만들 때 뽑아 둠] · 내 팀 pool [이번 대회 무기 — 연 무기상자] ·
//    결과 gift { 쉰 사람 열쇠: 받은 물건 } — 내 팀은 결과 화면에서 고름(null = 아직 · 다음 내 경기 전에 안 고르면 응급처치약) · { kind 'aid' } | { kind 'box', weapon } · 옛 저장(saengsa-4 까지)에는 없음(상자 더미가 없으면 응급처치약만)
import { SAENGSA } from './config.js';
import { roundAt, restUntil, startAt, signupWindow, windowOf, shiftDay, openAlways } from './saengsa_clock.js';
import { NAMELESS_NAMES } from './saengsa_names.js';

export const SCHOOLS5 = Object.freeze(['german', 'italian', 'iberian', 'japanese', 'chinese']);
/** 무명 검객 인물 id (사장님 10/29 15:5x — 이름난 인물은 한 대회에 한 번씩 · 남는 자리를 채움 · 겉모습 saengsa_nameless.js) */
export const NAMELESS = 'nameless';
export const INJURY_PARTS = Object.freeze(['arm', 'leg', 'torso', 'head']);
/** 저장한 결과의 판 (다시보기가 같은 셈인지 가린다 — 빠른 셈 · 엔진 셈이 바뀌면 올린다) */
export const SAENGSA_VER = 'saengsa-7'; // 11/21 G 맵은 회차로 (16강 열린 원 · 8강 두 다리 · 4강 · 결승 성벽 안뜰 — 같은 씨앗이어도 맵이 바뀐 경기는 엔진 판이 다름) (전 'saengsa-6' — F 상대 팀 무기 여섯 · AI 물건 고르기 기대 이득 · 'saengsa-5' — E 쉼 물건(응급처치약 · 무기상자) · 'saengsa-4' — C 잘린 팔다리 · 이탈 · 빠른 셈 잘림 · 'saengsa-3' — 코마(이긴 편 쓰러짐 → 체력 10 + 중상 · 빠른 셈 즉사 몫) · 한 단계 나음 끝쪽 띠 · 나은 흔적 (전 'saengsa-2' — 빠른 셈 이긴 쪽 피해 · 수 몫 · 쉼 규칙 · 'saengsa-1')

// ── 씨앗 난수 (게임 난수 Math.random 을 건드리지 않는다) ──
/** 글 · 수 묶음 → 32 비트 씨앗 (FNV-1a) */
export function hash32(...xs) {
  let h = 0x811c9dc5;
  for (const ch of xs.join('|')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** 씨앗 → [0, 1) 난수 (mulberry32) */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOne = (r, list) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
/** 무게 표 { 열쇠: 무게 } 에서 하나 */
const pickWeighted = (r, table) => { const e = Object.entries(table), sum = e.reduce((s, [, w]) => s + w, 0); let u = r() * sum; for (const [k, w] of e) { if ((u -= w) < 0) return k; } return e.at(-1)[0]; };
function shuffle(r, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 대진표 팀 수 = SAENGSA.teams 를 2 의 거듭제곱으로 내림 (2 이상) */
export const bracketTeams = (cfg = SAENGSA) => 2 ** Math.floor(Math.log2(Math.max(2, Math.floor(cfg.teams) || 2)));
/** 대진 수 (16 팀 = 4: 16강 · 8강 · 4강 · 결승) */
export const roundsOf = (teamCount) => Math.round(Math.log2(teamCount));

/**
 * 신청 → 대회 하나 (씨앗이 같으면 바이트까지 같은 대회).
 *  companions: 동료 둘 — 인물 id 또는 NAMELESS(무명 검객 — 둘 다여도 됨 · 옷 색 = 자리 1 → 줄 0 · 자리 2 → 줄 1, 고르기 칸 미리 보기와 같게)
 *  roster: 이름난 인물 id 목록 — 상대 팀에는 한 대회에 한 번씩만(내 동료는 뺌 · 사장님 10/29 15:5x): 팀을 섞은 차례로 한 팀에 한 명씩 돌려 넣고(16 팀이면 아홉 팀에 한 명씩)
 *   남는 자리는 무명 검객 — 옷 색은 팀마다 서로 다르게(씨앗)
 *  weapons: 내 팀 세 자리의 처음 무기 [나, 동료 1, 동료 2] — 신청(saengsa_store.js signUp)은 넘기지 않아 모두 null(첫 경기 무기 배정에서 받음 — 사장님 11/18) ·
 *   시험이 무기를 든 팀을 바로 만들 때만 준다(전 10/29 18:2x 신청 때 배정 · 그 전 빈 자리는 drawWeapon 무작위 — 11/18 걷음: 난수를 쓰지 않음)
 *  전용무기 = 팀마다 하나 (사장님 11/18 '전용무기는 팀당 하나야' — 전 10/29 22:3x '한 대회에 같은 전용무기 둘 없음'을 갈음): 팀 사이에는 서로 막지 않는다.
 *   상대 팀 무기 묶음(아홉)은 무작위 뽑기뿐 — 주인의 전용무기를 먼저 넣지 않는다(사장님 11/19 '늘 전용무기가 아니라 … 랜덤하게 무기 배분 … 그중 제일 적절한 걸 들어야지'):
 *   전용무기도 다른 무기처럼 우연히 들 수 있고, 들면 나눠 주기(aiArm)에서 주인에게 덤(armScore sig)이 붙는다 · 다른 팀 · 내 팀 무기를 피하지 않는다(한 팀 무기 묶음 안에서만 서로 다르게).
 *   내가 그 무기를 가졌으면 경기마다 배정에서 내 팀 한 사람에게 줄 수 있다(assignUnique — 한 팀 안에서 한 무기는 한 사람). 같은 무기를 두 몸이 함께 드는 것은 엔진에 문제없다(무기 자료는 읽기만 · 모양 · 기운 · 손 힘은 몸마다 —
 *   1:1 롱소드 대 롱소드와 같음) · 부러짐도 팀마다 따로(내 팀 t.broken · 상대 팀 무기 묶음의 줄).
 *   (전 11/18 첫 안 · 둘째 안 '가진 전용무기는 내 팀 몫'은 사장님이 거둠 — 내가 가졌다고 주인이 못 받거나, 상대가 들었다고 내가 못 주는 길은 모두 걷음: owned 인자 · reserved · lockedSignatures)
 *  상대 팀: 무기 묶음 = makePool(drawPool(rnd, SAENGSA.aiPool.size — 아홉)) → aiArm 이 사람마다 나눠 줌 (사장님 10/29 19:5x · 11/19 — 전 10/29 '전용무기를 포함해서' 먼저 넣던 것을 걷음)
 *  weaponInfo(id) → { school, tier } · profOf(인물 id) → { german … chinese, none }
 */
export function createTournament({ day, seed, at, companions, roster, weapons = [], broken = [], drawWeapon, drawPool = null, signatureOf = null, weaponInfo, profOf, owned = [], cfg = SAENGSA }) {
  const sigOf = signatureOf ?? ((id) => cfg.signature?.[id] ?? null);
  const n = bracketTeams(cfg), size = cfg.teamSize, r = rng(seed);
  const usedNames = new Set();
  const fighter = (team, slot, id, given = null, cloth = null) => {
    const f = { key: `${team}-${slot}`, id, weapon: null, school: null, tier: null, prof: { ...profOf(id) }, hp: cfg.hpMax, injuries: [], dead: false };
    if (team === 0 && given) { Object.assign(f, { weapon: given }, pickInfo(weaponInfo(given))); if (broken.includes(given)) f.broken = true; } // 내 팀은 준 무기만(신청은 없음 — 첫 경기 무기 배정) · 상대 팀 무기는 아래 aiArm
    if (id === NAMELESS) Object.assign(f, { cloth: cloth ?? 0 }, makeNameless(r, usedNames, cfg));
    else if (team !== 0 && sigOf(id)) f.sig = sigOf(id); // 제 전용무기 id — 무기 묶음에 우연히 들면 나눠 주기 덤(armScore · 11/19 — 늘 받는 것이 아님)
    return f;
  };
  const mineIds = ['player', ...companions].slice(0, size);
  const teams = [{ mine: true, members: mineIds.map((id, s) => fighter(0, s, id, weapons[s] ?? null, s - 1)) }];
  // 상대 팀: 이름난 인물은 한 번씩만 — 섞은 팀 차례로 한 팀에 한 명씩 돌려 넣고(다 돌면 둘째 자리) · 남는 자리는 무명 검객
  const named = shuffle(r, roster.filter((id) => id !== NAMELESS && !mineIds.includes(id)));
  const lineup = Array.from({ length: n - 1 }, () => []);
  const teamOrder = shuffle(r, lineup.map((_, i) => i));
  for (let s = 0, k = 0; s < size && k < named.length; s++) for (const ti of teamOrder) if (k < named.length) lineup[ti].push(named[k++]);
  lineup.forEach((ids, i) => {
    const cloths = shuffle(r, Array.from({ length: cfg.nameless.cloth.length }, (_, c) => c)); // 한 팀 안에서는 옷 색이 서로 다르게
    let c = 0;
    while (ids.length < size) ids.push(NAMELESS);
    const team = { mine: false, members: ids.map((id, s) => fighter(i + 1, s, id, null, id === NAMELESS ? cloths[c++ % cloths.length] : null)) };
    team.pool = makePool(r, team.members, { drawPool, drawWeapon, weaponInfo }, cfg);
    aiArm(team, cfg);
    teams.push(team);
  });
  const seats = shuffle(r, teams.map((_, i) => i)); // 대진표 자리 → 팀 번호
  const matches = [];
  for (let rd = 0; rd < roundsOf(n); rd++) {
    for (let i = 0; i < n >> (rd + 1); i++) matches.push({ id: `r${rd}m${i}`, round: rd, index: i, a: rd ? null : seats[2 * i], b: rd ? null : seats[2 * i + 1], result: null });
  }
  // 무기상자 더미 (11/21 E): 팀마다 따로 씨앗(대진 · 무기 묶음 뽑기와 섞이지 않게) · 상대 팀 무기 묶음과 같은 뽑기 · 그 팀이 이미 가진 무기(내 팀 = 가진 무기 · 상대 = 무기 묶음)는 빼고
  teams.forEach((team, i) => {
    const have = i === 0 ? [...owned] : (team.pool ?? []).map((w) => w.weapon);
    team.items = { aid: 0 };
    team.boxes = makePool(rng(hash32(seed, 'box', i)), [], { drawPool: drawPool && ((r, n) => drawPool(r, n, have)), drawWeapon: (r) => { for (let k = 0; k < 16; k++) { const w = drawWeapon(r); if (!have.includes(w)) return w; } return drawWeapon(r); }, weaponInfo }, { ...cfg, aiPool: { ...cfg.aiPool, size: cfg.items.boxStock } });
  });
  return { v: 1, day, seed: seed >>> 0, signedAt: at, teams, matches, status: 'active', champion: null, endedAt: null, chests: null, broken: [...new Set(broken)] };
}

/**
 * 무명 검객 하나 (사장님 10/29 17:5x 대회마다 새로 · 18:2x 결정 숫자): 다섯 유파 저마다 other 범위(0) · 메인 유파(무작위) main 범위(0 ~ 2) ·
 *  보조 유파(무작위 — 메인과 같을 수 있고, 같으면 높은 쪽만 남아 한 유파만 높음) sub 범위(0 ~ 2) · 0 = 그 유파 못 씀 ·
 *  이름 = 메인 유파 문화의 이름 표에서(한 대회 안에서 되도록 안 겹침)
 *  돌려줌 { prof, main, sub, tag }
 */
export function makeNameless(r, used = new Set(), cfg = SAENGSA) {
  const N = cfg.nameless, int = ([lo, hi]) => lo + Math.min(hi - lo, Math.floor(r() * (hi - lo + 1)));
  const prof = Object.fromEntries(SCHOOLS5.map((s) => [s, int(N.other)]));
  const main = pickOne(r, SCHOOLS5), sub = pickOne(r, SCHOOLS5);
  const mainV = int(N.main), subV = int(N.sub);
  prof[main] = mainV;
  prof[sub] = sub === main ? Math.max(mainV, subV) : subV;
  const pool = NAMELESS_NAMES[main] ?? [], fresh = pool.filter((n) => !used.has(n));
  const tag = pickOne(r, fresh.length ? fresh : pool) ?? '';
  used.add(tag);
  return { prof, main, sub, tag };
}

const pickInfo = ({ school, tier, frag = 0 }) => ({ school, tier, frag }); // frag = 무기 파손률(충돌 한 번 — 빠른 셈 부러짐)
// ── 상대 팀 무기 묶음(아홉 — 11/19 · 전 다섯) · 나눠 주기 (사장님 10/29 19:5x — 'AI 팀에게도 랜덤 무기를 5개 지급해 … 가장 최적의 배분으로 스스로 판단해서 나눠주게 해') ──
/**
 * 그 팀의 무기 SAENGSA.aiPool.size 개(아홉 — 사장님 11/19 '9개로 하자' · 전 다섯 10/29 19:5x) = drawPool(rnd, size, []) — 무작위 뽑기뿐(사장님 11/19 — 전 10/29 19:5x '전용무기를 포함해서': 사람들의 전용무기를 먼저 넣던 것을 걷음).
 *  (부르는 쪽 — saengsa_roster.js — 이 카드 뽑기 확률에서 ??? 를 뺀 표로 서로 다르게 뽑는다 — 전용무기도 다른 무기처럼 그 표에 있음) · drawPool 이 없으면 drawWeapon 을 겹치지 않게 되풀이.
 *  한 팀 무기 묶음은 서로 다르게(팀 안에서만 — 다른 팀과는 겹쳐도 됨). members 는 받지만 쓰지 않는다(부르는 꼴 그대로). 돌려줌 [{ weapon, school, tier }]
 */
export function makePool(r, members, { drawPool = null, drawWeapon, weaponInfo }, cfg = SAENGSA) {
  const size = cfg.aiPool.size;
  const ids = [];
  const skip = (w) => ids.includes(w);
  if (drawPool) ids.push(...drawPool(r, size, []).filter((w, i, all) => all.indexOf(w) === i));
  for (let k = 0; ids.length < size && k < 64; k++) { const w = drawWeapon(r); if (!skip(w)) ids.push(w); }
  return ids.slice(0, size).map((weapon) => ({ weapon, ...pickInfo(weaponInfo(weapon)) }));
}
/**
 * 한 사람에게 한 무기를 줄 때의 점수 = 그 사람이 그 무기로 얼마나 잘 싸우나 (config SAENGSA.aiArm — 확인 전):
 *  몸 상태 × (prof × 그 무기 유파 숙련도 + tier[등급] + 제 전용무기면 sig) − (숙련도 0 이면 zero)
 *  (제 전용무기 덤: 엔진에서 주인은 제 전용무기로 제 꾸러미를 씀 — 롤랑 뒤랑달 · 베르나르도 티소나 · 쥘리아 달타냥은 AI 꾸러미 id = 무기 id · 빠른 셈 power 에는 덤 없음)
 *  몸 상태 = 빠른 셈과 같은 체력 · 부상 몫(quick.hpFloor · injuryK) — 다친 사람은 좋은 무기 차례가 뒤로 · 숙련도 = profFor(무유파 무기 규칙 포함)
 */
export function armScore(f, w, cfg = SAENGSA) {
  const A = cfg.aiArm, q = cfg.quick;
  const prof = profFor({ prof: f.prof, school: w.school });
  const fit = (q.hpFloor + (1 - q.hpFloor) * Math.max(0, Math.min(cfg.hpMax, f.hp)) / cfg.hpMax) * injuryK(f, cfg);
  return fit * (A.prof * prof + (A.tier[w.tier] ?? 0) + (f.sig && f.sig === w.weapon ? A.sig : 0) - (w.broken ? A.broken : 0)) - (prof <= 0 ? A.zero : 0);
}
/**
 * 상대 팀 무기 나눠 주기: 살아 있는 사람마다 무기 묶음(team.pool — 아홉) 가운데 하나씩 — 점수(armScore) 합이 가장 큰 배분(9P3 = 504 가지를 다 셈 · 같으면 먼저 센 것).
 *  셈은 무기 n 개에서 산 사람 k 명의 순열 n!/(n−k)! — 아홉에서 셋 504 · 한 번 약 0.04 ms (11/19 잼: 넷 3024 · 0.1 ms · 다섯 15120 · 0.6 ms · 여섯 60480 · 3.3 ms — 팀이 커져도 대회 하나에 몇 십 ms 안 · 기록 docs/strike/saengsa_ui_2026-11-18.md §0-1).
 *  죽은 사람은 마지막 무기 그대로(그 무기도 산 사람이 쓸 수 있음). pool 이 없으면(옛 저장) 그대로. 돌려줌: 나눴나
 */
export function aiArm(team, cfg = SAENGSA) {
  const pool = team?.pool;
  if (!Array.isArray(pool) || !pool.length || team.mine) return false;
  const alive = team.members.filter((f) => pickable(f, cfg)); // 이탈한 사람은 무기를 받지 않음 (11/21 C — 마지막 무기 그대로)
  const k = Math.min(alive.length, pool.length);
  const score = alive.map((f) => pool.map((w) => armScore(f, w, cfg)));
  let best = null, bestSum = -Infinity;
  const pick = [], used = new Array(pool.length).fill(false);
  (function walk(i, sum) {
    if (i === k) { if (sum > bestSum + 1e-9) { bestSum = sum; best = [...pick]; } return; }
    for (let j = 0; j < pool.length; j++) {
      if (used[j]) continue;
      used[j] = true; pick.push(j);
      walk(i + 1, sum + score[i][j]);
      pick.pop(); used[j] = false;
    }
  })(0, 0);
  (best ?? []).forEach((j, i) => { Object.assign(alive[i], { weapon: pool[j].weapon, school: pool[j].school, tier: pool[j].tier, frag: pool[j].frag ?? 0 }); if (pool[j].broken) alive[i].broken = true; else delete alive[i].broken; });
  return !!best;
}

// ── 고용 값 (사장님 10/29 14:5x '동료를 고용할 때 금화를 내는 걸로' · 11/19 '숙련 6 캐릭터들은 금화에 더해 뿔피리 1개로 가격 책정. 5 캐릭은 금화에 더해 머리 1~3개 랜덤') ──
/** 고용에 쓰는 재화 차례 (금화 · 머리 · 뿔피리 — lobby_progress.js 지갑 열쇠) */
export const HIRE_CURRENCIES = Object.freeze(['coins', 'heads', 'horns']);
/**
 * 이름난 인물 고용 값: best = 그 인물의 가장 높은 숙련도 → { coins, heads?, horns? } (덤이 없으면 그 열쇠도 없음).
 *  금화 = hire.base + hire.step × best (그대로) · 덤 = hire.extra[best] 의 [적어도, 많아야] 에서 씨앗 난수 hash32('hire', day, id) —
 *  day = 신청 창의 날(saengsa_clock.js signupWindow().day — 자정을 넘어도 그 창 동안 같음) · 같은 날 · 같은 인물이면 어디서 보아도 같은 값 · 날이 바뀌면 다시 굴림 (Math.random 안 씀)
 */
export function hireCost(best, { id = '', day = '' } = {}, cfg = SAENGSA) {
  const H = cfg.hire, out = { coins: H.base + H.step * best };
  const ex = H.extra?.[best];
  if (!ex) return out;
  const r = rng(hash32('hire', day, id));
  for (const k of HIRE_CURRENCIES) {
    if (!ex[k]) continue;
    const [lo, hi] = ex[k];
    const n = lo + Math.min(hi - lo, Math.floor(r() * (hi - lo + 1)));
    if (n > 0) out[k] = n;
  }
  return out;
}
/** 고용 값 여럿의 합 → { coins, heads, horns } (없는 재화는 0 · 특별 동료 { token } 은 0) */
export const sumCost = (costs) => Object.fromEntries(HIRE_CURRENCIES.map((k) => [k, (costs ?? []).reduce((s, c) => s + (c?.[k] ?? 0), 0)]));
/** 지갑 { coins, heads, horns } 으로 cost 를 낼 때 모자란 재화 (차례 금화 · 머리 · 뿔피리 — 빈 목록이면 낼 수 있음) */
export const shortOf = (wallet, cost) => HIRE_CURRENCIES.filter((k) => (wallet?.[k] ?? 0) < (cost?.[k] ?? 0));

// ── 입장 조건 · 무기 배정 (사장님 10/29 18:2x) ──
/** 입장(신청) 조건에서 모자란 것: [{ kind 'title' }, { kind 'weapons', have, need }] — 빈 목록이면 됨. hasTitle = 호칭(cfg.entry.title)을 가졌나 · owned = 가진 무기 수 */
export function entryMissing({ hasTitle, owned }, cfg = SAENGSA) {
  const out = [];
  if (!hasTitle) out.push({ kind: 'title' });
  if (!(owned >= cfg.entry.weapons)) out.push({ kind: 'weapons', have: owned | 0, need: cfg.entry.weapons });
  return out;
}
/**
 * 동료 고르기 한 번 누름 (대기실 고르기 카드 — 사장님 11/18 '한 번에 모든 캐릭터를 복수 선택할 수 잇게'): ids = 고른 차례(동료 1 · 동료 2) → 새 목록 (원본은 그대로).
 *  고른 인물을 누르면 뺌(뒤 사람이 앞으로) · 안 고른 인물은 자리가 남으면 뒤에 · 다 찼으면 그대로(누를 수 없음).
 *  무명 검객(둘 다여도 됨): 자리가 남으면 하나 더 · 다 찼으면 무명 검객을 모두 뺌 — 0 → 1 → 2 → 0
 */
export function toggleCompanion(ids, id, max = SAENGSA.teamSize - 1) {
  const out = (ids ?? []).filter(Boolean).slice(0, max);
  if (!id) return out;
  const has = out.includes(id);
  if (id === NAMELESS) return out.length < max ? [...out, id] : out.filter((x) => x !== id);
  if (has) return out.filter((x) => x !== id);
  return out.length < max ? [...out, id] : out;
}
/** 배정이 맞나: 자리마다(only 의 자리만) 가진 무기 · assignUnique 면 서로 다르게 */
export function validAssignment(weapons, owned, only = [0, 1, 2], cfg = SAENGSA) {
  if (!Array.isArray(weapons)) return false;
  const used = only.map((i) => weapons[i]);
  if (!used.every((w) => typeof w === 'string' && owned.includes(w))) return false;
  return !cfg.assignUnique || new Set(used).size === used.length;
}
/** 경기 전 내 팀 무기 바꾸기 (나설 수 있는 사람만 — 죽은 사람 · 이탈한 사람(11/21 C)은 그대로): weapons [나, 동료 1, 동료 2] · 돌려줌: 바꿨나(틀리면 아무것도 안 바꿈) ·
 *  가진 무기면 무엇이든 — 상대 팀이 같은 전용무기를 들었어도 (팀마다 하나 — 사장님 11/18 · 전 lockedSignatures 로 막던 것을 걷음) */
export function assignWeapons(t, weapons, { owned, weaponInfo }, cfg = SAENGSA) {
  const members = t?.teams?.[0]?.members ?? [];
  const alive = members.map((f, i) => (pickable(f, cfg) ? i : -1)).filter((i) => i >= 0);
  if (!validAssignment(weapons, owned, alive, cfg)) return false;
  const broken = new Set(t.broken ?? []);
  for (const i of alive) {
    const f = members[i], w = weapons[i];
    if (f.weapon !== w) Object.assign(f, { weapon: w }, pickInfo(weaponInfo(w)));
    if (broken.has(w)) f.broken = true; else delete f.broken; // 부러진 내 무기는 대회 끝까지 부러진 채 (사장님 10/29 20:1x)
  }
  return true;
}

// ── 대진표 읽기 ──
export const matchById = (t, id) => t.matches.find((m) => m.id === id) ?? null;
const matchAt = (t, round, index) => t.matches.find((m) => m.round === round && m.index === index) ?? null;
/** 이 경기의 두 팀 [a, b] (팀 번호 · 아직 모르면 null) */
export function sidesOf(t, m) {
  if (!m.round) return [m.a, m.b];
  return [winnerOf(t, matchAt(t, m.round - 1, 2 * m.index)), winnerOf(t, matchAt(t, m.round - 1, 2 * m.index + 1))];
}
/** 이긴 팀 번호 (끝나지 않았으면 null) */
export function winnerOf(t, m) {
  if (!m?.result) return null;
  return sidesOf(t, m)[m.result.winner === 'a' ? 0 : 1];
}
/** 대진표 자리 차례의 팀 번호 (첫 대진 a, b, a, b … — 화면의 '1번 팀' … 이름) */
export const seatOrder = (t) => t.matches.filter((m) => m.round === 0).flatMap((m) => [m.a, m.b]);
/** 그 팀이 이 대진(round) 앞에서 마지막으로 결과를 저장한 시각 (없으면 null) */
function lastResultAt(t, team, round) {
  let at = null;
  for (const m of t.matches) if (m.round < round && m.result && sidesOf(t, m).includes(team)) at = Math.max(at ?? -Infinity, m.result.at);
  return at;
}
/** 앞 대진이 다 끝났나 (기다림 없는 판의 상대끼리 경기 차례) */
const roundDone = (t, round) => t.matches.every((m) => m.round !== round || m.result);
/** 경기 사이 기다림이 없나 — 대진 시각 · 쉬는 시간 없이 바로 (본판 cfg.instant — 사장님 11/12 · 시험판 cfg.testMode) */
export const noWait = (cfg = SAENGSA) => !!(cfg.instant || cfg.testMode);
/**
 * 이 경기를 시작할 수 있는 시각 = max(대진 시각, 두 팀 저마다 마지막 결과 + 쉬는 시간) · 두 팀을 아직 모르면 null
 *  기다림 없음(noWait — 바로 시작 · 시험판): 시각 없음 — 내 경기는 두 팀을 알면 0(바로) · 상대끼리 경기는 앞 대진이 다 끝나야 0 (아니면 null)
 */
export function readyAt(t, m, cfg = SAENGSA) {
  const [A, B] = sidesOf(t, m);
  if (A == null || B == null) return null;
  if (noWait(cfg)) return isMine(t, m) || m.round === 0 || roundDone(t, m.round - 1) ? 0 : null;
  let at = roundAt(t.day, m.round, cfg);
  for (const team of [A, B]) {
    const last = lastResultAt(t, team, m.round);
    if (last != null) at = Math.max(at, restUntil(last, cfg));
  }
  return at;
}
/** 내 경기 마감 = 다음 신청 창이 열리는 때(대회 날 밤 10시 — 사장님 10/29 14:5x). 이때까지 하지 않은 내 경기는 기권 (바로 시작에서도 그대로 — 새벽 2시 뒤에도 이때까지 이어 함) */
export const deadlineOf = (t, cfg = SAENGSA) => windowOf(shiftDay(t.day, 1), cfg).from;
/** 내 팀이 든 경기인가 */
export const isMine = (t, m) => sidesOf(t, m).includes(0);
/**
 * 경기 상태: 'done' 끝 · 'wait' 앞 경기를 기다림 · 'soon' 시각 전(또는 쉬는 중) · 'ready' 내 경기 — 지금 싸울 수 있음 · 'due' 다음 셈(advance)에 끝남(상대끼리 · 마감 지난 내 경기)
 */
export function matchState(t, m, now, cfg = SAENGSA) {
  if (m.result) return 'done';
  const at = readyAt(t, m, cfg);
  if (at == null) return 'wait';
  if (now < at) return 'soon';
  return isMine(t, m) && (openAlways(cfg) || now < deadlineOf(t, cfg)) ? 'ready' : 'due';
}
/** 내 팀이 떨어졌나 */
export const myTeamOut = (t) => !!t && t.matches.some((m) => m.result && sidesOf(t, m).includes(0) && winnerOf(t, m) !== 0);
/** 내 팀의 다음 경기 (졌거나 대회가 끝났으면 null) */
export function myMatch(t) {
  if (!t || t.status === 'done' || myTeamOut(t)) return null;
  return t.matches.find((m) => !m.result && isMine(t, m)) ?? null;
}

// ── 부상 ──
/** 중상인가 (11/21 쉼 규칙부터 쉬면 한 단계씩 나음 — healStep) */
export const isSerious = (inj, cfg = SAENGSA) => inj.sev >= cfg.seriousAt;
/** 나은 흔적인가 (경상이 쉬어 나은 자리 — sev < woundMin): 부상이 아님 · 실제 싸움에만 닫힌 상처로 들고 감 */
export const isTrace = (inj, cfg = SAENGSA) => !(inj?.sev >= cfg.woundMin);
/** 이탈인가 (11/21 C — 칼 팔이나 다리를 잃음 · SAENGSA.outLimbs): 살아 있으나 그 대회에 다시 나서지 못함 */
export const isOut = (f, cfg = SAENGSA) => (f?.lost ?? []).some((l) => cfg.outLimbs.includes(l));
/** 나설 수 있나 (살아 있음 · 이탈 아님) */
export const pickable = (f, cfg = SAENGSA) => !!f && !f.dead && !isOut(f, cfg);
/** 부상만 (나은 흔적을 뺌) — 부상 줄 · 힘 · 쉼 단계 · 고르기가 읽는 목록 */
export const injuriesOf = (list, cfg = SAENGSA) => (list ?? []).filter((i) => !isTrace(i, cfg));
// ── 쉼 물건 (11/21 E — config SAENGSA.items) ──
const itemsOf = (team) => (team.items ??= { aid: 0 });
/** 팀이 가진 응급처치약 수 */
export const aidCount = (team) => team?.items?.aid ?? 0;
/** 내 팀이 경기마다 배정에서 고를 수 있는 무기 = 가진 무기 + 이번 대회 무기(연 무기상자 — 내 팀 pool). F(대회 무기 목록)가 오면 여기 한 곳 */
export const teamWeapons = (t, owned) => [...new Set([...(owned ?? []), ...(t?.teams?.[0]?.pool ?? []).map((w) => w.weapon)])];
/** 무기상자 열기: 팀 상자 더미의 다음 무기 → 팀 무기(pool). 더미가 없으면(옛 저장 · 다 씀) null */
export function openBox(team) {
  const w = team?.boxes?.shift();
  if (!w) return null;
  (team.pool ??= []).push({ ...w });
  return w;
}
/** 응급처치약 쓰기: 산 사람의 그 부위 부상(나은 흔적 말고) 한 단계(healStep) · 체력 그대로 · 돌려줌 { part, from } | null (약이 없음 · 사람 · 부상이 없음) */
export function useAid(team, key, part, cfg = SAENGSA) {
  const items = itemsOf(team), f = team.members.find((x) => x.key === key && !x.dead);
  const i = f ? f.injuries.findIndex((x) => x.part === part && !isTrace(x, cfg)) : -1;
  if (!(items.aid > 0) || i < 0) return null;
  const from = isSerious(f.injuries[i], cfg) ? 'serious' : 'light';
  f.injuries[i] = healStep(f.injuries[i], cfg);
  items.aid--;
  return { part, from };
}
/** AI 팀의 다음 경기 값 = 다음 경기에 나설 사람(aiPick)의 빠른 셈 힘(power) 합 */
function teamValue(team, cfg, final) {
  return aiPick(team.members, cfg, { final }).reduce((s, k) => s + power(team.members.find((f) => f.key === k), cfg), 0);
}
/**
 * AI 가 고르는 물건 (11/21 F — 사장님 'ai도 상황에 따라 무기상자나 응급처치약을 고르게 해.' · 전 E: 부러진 무기 · 숙련도 0 무기가 있으면 상자):
 *  두 물건의 기대 이득을 같은 잣대(다음 경기에 나설 사람의 빠른 셈 힘 합 — teamValue)로 견줘 큰 쪽 · 같으면 응급처치약. 난수 없음.
 *  응급처치약 = 나설 수 있는 사람의 부상 하나를 한 단계 낫게 할 때 가운데 가장 큰 이득 (이미 가진 약은 먼저 쓴 몸에서 — aiUseAids 와 겹치지 않게)
 *  무기상자 = 남은 상자 더미의 무기 하나하나를 무기 묶음에 더해 다시 나눠 줄 때(aiArm)의 이득 평균 — 다음 상자가 무엇인지는 보지 않음(더미 = 같은 뽑기의 표본) · 더미가 없으면 고르지 않음
 *  final = 다음 경기가 결승인가 (결승은 산 사람 모두 나섬 — aiPick)
 */
export function aiGift(team, cfg = SAENGSA, { final = false } = {}) {
  const now = structuredClone(team);
  aiUseAids(now, cfg);
  const base = teamValue(now, cfg, final);
  let aid = 0;
  for (const f of now.members) {
    if (!pickable(f, cfg)) continue;
    for (const inj of injuriesOf(f.injuries, cfg)) {
      const keep = f.injuries;
      f.injuries = keep.map((x) => (x === inj ? healStep(x, cfg) : x));
      aid = Math.max(aid, teamValue(now, cfg, final) - base);
      f.injuries = keep;
    }
  }
  const stock = team.boxes ?? [];
  if (!stock.length || !Array.isArray(team.pool)) return 'aid';
  let box = 0;
  for (const w of stock) {
    const c = structuredClone(now);
    c.pool.push({ ...w });
    aiArm(c, cfg);
    box += teamValue(c, cfg, final) - base;
  }
  return box / stock.length > aid + 1e-12 ? 'box' : 'aid';
}
/** AI 응급처치약 쓰기: 약이 있는 동안 — 고치면 빠른 셈 힘이 가장 많이 오르는 사람의 그 부상부터(나설 수 있는 사람만) */
export function aiUseAids(team, cfg = SAENGSA) {
  for (;;) {
    if (!(aidCount(team) > 0)) return;
    let best = null;
    for (const f of team.members) {
      if (!pickable(f, cfg)) continue;
      const p0 = power(f, cfg);
      for (const inj of injuriesOf(f.injuries, cfg)) {
        const g = power({ ...f, injuries: f.injuries.map((x) => (x === inj ? healStep(x, cfg) : x)) }, cfg) - p0;
        if (!best || g > best.g + 1e-12) best = { key: f.key, part: inj.part, g };
      }
    }
    if (!best || !(best.g > 0)) return;
    useAid(team, best.key, best.part, cfg);
  }
}
/** 물건 받기 (쉰 사람 하나에 하나 — applyResult 의 rest 뒤): 내 팀 = 고를 몫(null) · AI 팀 = aiGift 대로 바로(상자는 열어 무기 묶음에 · 다시 나눠 줌) 뒤 약을 씀. 돌려줌: gift */
function giveItems(team, keys, cfg, final = false) {
  const gift = {};
  for (const k of keys) {
    if (team.mine) { gift[k] = null; continue; }
    const kind = aiGift(team, cfg, { final }), w = kind === 'box' ? openBox(team) : null; // 상황에 따라 (11/21 F — 한 사람 몫마다 앞 몫을 쓴 뒤의 팀으로 다시 견줌)
    if (w) { gift[k] = { kind: 'box', weapon: w.weapon }; aiArm(team, cfg); }
    else { itemsOf(team).aid++; gift[k] = { kind: 'aid' }; }
    aiUseAids(team, cfg);
  }
  return gift;
}
/** 내 팀 물건 고르기 (결과 화면 — 쉰 사람마다 응급처치약 · 무기상자 하나): 돌려줌 받은 것 | null (고를 몫이 아님 · 이미 고름 · 상자가 없음) */
export function takeGift(t, m, key, kind, cfg = SAENGSA) {
  const g = m?.result?.gift;
  if (!g || !Object.hasOwn(g, key) || g[key] != null || !key.startsWith('0-')) return null;
  const team = t.teams[0];
  if (kind === 'box') { const w = openBox(team); if (!w) return null; g[key] = { kind: 'box', weapon: w.weapon }; }
  else if (kind === 'aid') { itemsOf(team).aid++; g[key] = { kind: 'aid' }; }
  else return null;
  return g[key];
}
/** 고르지 않은 내 물건 = 응급처치약 (다음 내 경기를 적기 전 · 기권 전) */
function settleGifts(t, cfg) {
  for (const m of t.matches) for (const [k, v] of Object.entries(m.result?.gift ?? {})) if (v == null && k.startsWith('0-')) takeGift(t, m, k, 'aid', cfg);
}

/** 부상 몫 (빠른 셈 힘 · 무기 나눠 주기 — 부상 하나마다 × 경상 · 중상 값 · 나은 흔적은 안 셈) */
const injuryK = (f, cfg) => injuriesOf(f.injuries, cfg).reduce((k, i) => k * (isSerious(i, cfg) ? cfg.quick.injuryK.serious : cfg.quick.injuryK.light), 1);
/** 부상 더하기: 같은 부위에 이미 있으면 더 깊은 쪽 심각도로 · 쉰 수는 0 부터 (나은 흔적 자리를 또 다치면 새 부상이 덮음 — 새 부상은 늘 woundMin 이상) */
function addInjury(list, part, sev) {
  const out = list.map((i) => ({ ...i }));
  const old = out.find((i) => i.part === part);
  if (old) { old.sev = Math.max(old.sev, sev); old.rests = 0; } else out.push({ part, sev, rests: 0 });
  return out;
}
/** 2단계: 실제 싸움 상처(fighter.wounds — { part, severity }) → 부상 (woundMin 아래 긁힘은 뺌 · 몸 부위 → 넷) */
const WOUND_PART = { head: 'head', neck: 'head', chest: 'torso', abdomen: 'torso', pelvis: 'torso', uarmS: 'arm', uarmO: 'arm', farmS: 'arm', farmO: 'arm', thighF: 'leg', thighB: 'leg', shinF: 'leg', shinB: 'leg', footF: 'leg', footB: 'leg' };
export function injuriesFromWounds(prior, wounds, cfg = SAENGSA) {
  let out = (prior ?? []).map((i) => ({ ...i }));
  for (const w of wounds ?? []) {
    const part = WOUND_PART[w.part];
    if (part && w.severity >= cfg.woundMin) out = addInjury(out, part, w.severity);
  }
  return out;
}
/**
 * 부상 하나가 한 단계 나음 (사장님 11/21 '중상에서 경상이 될 때는 경상에서 중상에 가장 가까운 끝쪽 띠에 넣어. 경상이 나을 때도 마찬가지.'):
 *  중상 → 경상(심각도 seriousAt − restEdge = 0.49) · 경상 → 나은 흔적(woundMin − restEdge = 0.09 — isTrace) · 나은 흔적은 그대로(더 나아가지 않음)
 */
export const healStep = (inj, cfg = SAENGSA) => (isTrace(inj, cfg) ? { ...inj } : { ...inj, sev: Math.round(((isSerious(inj, cfg) ? cfg.seriousAt : cfg.woundMin) - cfg.restEdge) * 1e6) / 1e6 });
/**
 * 한 번 쉼 (이긴 팀 — 경기와 경기 사이 · 사장님 11/21 '쉬면 체력+35 부상 1단계씩 회복(중상->경상->완치.. 예시임) 출전하면 회복 불가.' · 사람 팀 · AI 팀 같음):
 *  그 경기에 나서지 않은 산 사람 = 체력 + restHeal · 부상마다 한 단계(healStep — 나은 흔적은 그대로 · 단계 글 없음) · 나선 사람 = 되찾음 없음.
 *  돌려줌: { key: { gain, steps: [{ part, from }], hp, injuries } } (쉰 사람만 — 결과 카드 글 몫)
 */
export function rest(members, entrants, cfg = SAENGSA) {
  const out = {};
  for (const f of members) {
    if (f.dead || entrants.includes(f.key)) continue;
    const hp = Math.min(cfg.hpMax, f.hp + cfg.restHeal);
    const steps = injuriesOf(f.injuries, cfg).map((i) => ({ part: i.part, from: isSerious(i, cfg) ? 'serious' : 'light' })); // 나은 흔적은 단계 없음
    out[f.key] = { gain: hp - f.hp, steps, hp, injuries: f.injuries.map((i) => healStep(i, cfg)) };
    f.hp = hp;
    f.injuries = out[f.key].injuries.map((i) => ({ ...i }));
  }
  return out;
}

// ── 빠른 셈 ──
/** 그 무기를 든 숙련도: 무기 유파 칸 · 무유파 무기인데 none 칸이 없으면(주 유파가 무유파가 아닌 사람) 다섯 유파 가운데 가장 높은 값 − 1 (확인 전 · 확인표 2799) */
export function profFor(f) {
  const p = f?.prof ?? {};
  if (p[f?.school] != null) return p[f.school];
  if (f?.school !== 'none') return 0;
  return Math.max(0, Math.max(0, ...SCHOOLS5.map((s) => p[s] ?? 0)) - 1);
}
/** 한 사람의 힘 (config SAENGSA.quick): 그 무기 유파 숙련도 · 무기 등급 · 남은 체력 · 부상(경상 · 중상) */
export function power(f, cfg = SAENGSA) {
  if (!f || f.dead) return 0;
  const q = cfg.quick;
  const prof = profFor(f);
  const hpK = q.hpFloor + (1 - q.hpFloor) * Math.max(0, Math.min(cfg.hpMax, f.hp)) / cfg.hpMax;
  return (q.profBase + q.profStep * prof) * (q.tierK[f.tier] ?? 1) * hpK * injuryK(f, cfg) * (f.broken ? q.brokenK : 1) * (f.lost?.includes('armO') ? q.oneArmK : 1); // 빈손 팔을 잃음 (11/21 C)
}
/** 나서는 쪽의 힘 = 힘 합 × 수 몫 (countK — 하나 · 둘 · 셋) */
export function sidePower(list, cfg = SAENGSA) {
  const sum = list.reduce((s, f) => s + power(f, cfg), 0), k = cfg.quick.countK;
  return list.length ? sum * k[Math.min(list.length, k.length) - 1] : 0;
}
/** a 쪽이 이길 확률 */
export function winChance(a, b, cfg = SAENGSA) {
  const pa = sidePower(a, cfg) ** cfg.quick.sharp, pb = sidePower(b, cfg) ** cfg.quick.sharp;
  return pa + pb > 0 ? pa / (pa + pb) : 0.5;
}
/**
 * 빠른 셈 한 판 (씨앗 고정 — 같은 입력 · 같은 씨앗이면 늘 같은 결과): sides { a: [사람], b: [사람] } → { winner, fighters: { key: { hp, injuries, alive } } }
 *  진 쪽 한 사람 = loseDmg 만큼 체력을 잃고 injury.lose 확률로 새 부상.
 *  이긴 쪽 한 사람 (11/21 — 설계안 §2-4 · P = 이긴 편의 경기 전 이김 확률): winDie 확률로 쓰러짐 · 아니면 0 ~ winLoss 체력을 잃고 winInjury 확률로 새 부상(심각도 injurySev).
 *   쓰러짐(11/21 코마 — 엔진 resultFromMatch 와 같은 뜻): winInstant 몫은 즉사(죽음) · 나머지는 코마(체력 downedHp + 중상 하나 · downed) · 잃은 체력이 남은 체력 이상이어도 코마(피를 다 흘림).
 *   잘림(11/21 C — 엔진 재기 몫 winSever): 산 사람마다 out 확률로 이탈(칼 팔 · 다리 — lost · 그 부위 중상) · 아니면 armO 확률로 빈손 팔(lost armO · 팔 중상).
 *  이긴 쪽은 적어도 한 사람이 산다(모두 즉사면 경기 전 체력이 가장 많던 사람이 체력 1 로)
 */
export function quickResolve(sides, seed, cfg = SAENGSA) {
  const q = cfg.quick, r = rng(seed);
  const pa = winChance(sides.a, sides.b, cfg);
  const winner = r() < pa ? 'a' : 'b';
  const P = winner === 'a' ? pa : 1 - pa; // 이긴 편의 경기 전 이김 확률
  const fighters = {};
  const heavy = () => Math.round((cfg.seriousAt + (Math.max(cfg.seriousAt, q.injurySev[1]) - cfg.seriousAt) * r()) * 100) / 100; // 코마의 중상 심각도 (seriousAt ~ injurySev 큰 쪽)
  for (const side of ['a', 'b']) {
    const won = side === winner;
    for (const f of sides[side]) {
      let injuries = (f.injuries ?? []).map((i) => ({ ...i }));
      if (won && r() < q.winDie[0] + q.winDie[1] * (1 - P)) { // 쓰러짐
        if (r() < q.winInstant) fighters[f.key] = { hp: 0, injuries, alive: false };
        else fighters[f.key] = { hp: cfg.downedHp, injuries: addInjury(injuries, pickOne(r, INJURY_PARTS), heavy()), alive: true, downed: true };
        continue;
      }
      const dmg = Math.round(won ? q.winLoss[0] * (q.winLoss[1] - P) * r() : q.loseDmg[0] + (q.loseDmg[1] - q.loseDmg[0]) * r());
      if (r() < (won ? q.winInjury[0] + q.winInjury[1] * (1 - P) : q.injury.lose)) {
        const part = pickOne(r, INJURY_PARTS);
        injuries = addInjury(injuries, part, Math.round((q.injurySev[0] + (q.injurySev[1] - q.injurySev[0]) * r()) * 100) / 100);
      }
      const hp = Math.max(0, f.hp - dmg);
      if (won && hp <= 0) fighters[f.key] = { hp: cfg.downedHp, injuries: addInjury(injuries, pickOne(r, INJURY_PARTS), heavy()), alive: true, downed: true }; // 피를 다 흘림 → 코마
      else fighters[f.key] = { hp, injuries, alive: hp > 0 };
    }
  }
  // 잘림 (11/21 C — 앞 굴림 다음): 이긴 쪽 산 사람만(진 쪽은 대회에서 빠짐 · 죽은 사람은 셈 없음)
  for (const f of sides[winner]) {
    const o = fighters[f.key];
    if (!o.alive) continue;
    const u = r(), S = q.winSever;
    const limb = u < S.out ? pickWeighted(r, S.outSplit) : u < S.out + S.armO ? 'armO' : null;
    if (!limb) continue;
    o.lost = [...new Set([...(f.lost ?? []), limb])];
    o.injuries = addInjury(o.injuries, limb.startsWith('arm') ? 'arm' : 'leg', heavy());
  }
  const team = sides[winner];
  if (team.length && team.every((f) => !fighters[f.key].alive)) {
    const best = team.reduce((x, y) => (y.hp > x.hp ? y : x));
    fighters[best.key] = { ...fighters[best.key], hp: 1, alive: true };
  }
  // 무기 부러짐 (사장님 10/29 20:1x — 앞 난수 다음에 굴려 승패 · 체력 · 부상은 전과 같음): 나선 사람마다 1 − (1 − 파손률)^breakClashes · 이미 부러졌으면 그대로
  for (const side of ['a', 'b']) {
    for (const f of sides[side]) {
      const p = 1 - (1 - Math.max(0, Math.min(1, f.frag ?? 0))) ** q.breakClashes;
      if (f.broken || (p > 0 && r() < p)) fighters[f.key].broken = true;
    }
  }
  return { winner, fighters };
}
/**
 * 상대 팀이 내보낼 사람 (가린 채 고름 — 내 고름을 보지 않는다 · 사장님 10/29 14:5x): 산 사람을 센 차례로 세워
 *  가장 센 둘은 늘 나가고 · 셋째(가장 약한 사람)는 체력 aiThirdHp 이상일 때만 · 결승(final — 뒤에 쉼이 없는 경기)은 산 사람 모두 (entrantsMax 까지)
 *  11/21 쉼 규칙(나서지 않은 사람만 + 35 · 한 단계 — rest) 아래 어림으로 정함(기록 docs/strike/saengsa_rest_2026-11-21.md) · 전 '체력 aiPairHp 40 이상 모두 · 둘 밑이면 가장 센 하나'
 */
export function aiPick(members, cfg = SAENGSA, { final = false } = {}) {
  const alive = members.filter((f) => pickable(f, cfg)).sort((x, y) => power(y, cfg) - power(x, cfg) || (x.key < y.key ? -1 : 1)).slice(0, cfg.entrantsMax); // 이탈한 사람은 빼고 (11/21 C)
  const sit = !final && alive.length > 2 && alive.at(-1).hp < cfg.aiThirdHp; // 셋째가 지쳤으면 쉼
  return (sit ? alive.slice(0, -1) : alive).map((f) => f.key);
}
/** 이 경기가 결승인가 (뒤에 쉼이 없는 경기 — aiPick) */
export const isFinal = (t, m) => m.round >= roundsOf(t.teams.length) - 1;

// ── 결과 적기 ──
/**
 * 결과를 대회에 적는다: 경기 결과(다시보기 몫 seed · ver · 경기 전 두 팀 pre 와 함께) · 두 팀 사람 상태(체력 · 부상 · 죽음) ·
 *  이긴 팀은 다음 경기까지 한 번 쉰다(rest) · 결승이면 대회 끝
 */
export function applyResult(t, m, { winner, fighters, entrants, by = 'quick' }, at, cfg = SAENGSA) {
  const [A, B] = sidesOf(t, m);
  const pre = { a: structuredClone(t.teams[A].members), b: structuredClone(t.teams[B].members) };
  m.result = { at, winner, entrants: { a: [...entrants.a], b: [...entrants.b] }, fighters: structuredClone(fighters), by, seed: hash32(t.seed, m.id), ver: SAENGSA_VER, pre };
  if (t.resume?.matchId === m.id) delete t.resume; // 끝난 경기는 이어받을 몸이 없다 (SAENGSA.resumeState — 결과 · 기권 · 빠른 셈 모두)
  for (const team of [A, B]) {
    for (const f of t.teams[team].members) {
      const o = fighters[f.key];
      if (!o) continue;
      f.hp = o.hp; f.injuries = o.injuries.map((i) => ({ ...i, sev: Math.max(0, Math.min(1, i.sev)) })); f.dead = !o.alive; // 실제 싸움 상처 심각도는 1 을 넘을 수 있다(2단계 — 2.23 까지) → 0 ~ 1
      if (o.lost?.length) f.lost = [...new Set([...(f.lost ?? []), ...o.lost])]; // 잘린 팔다리는 대회 끝까지 (11/21 C — 결과에 없어도 지우지 않음)
      if (o.broken) { // 부러진 무기는 대회 끝까지 (사장님 10/29 20:1x): 내 팀 = t.broken · 상대 팀 = 무기 묶음의 그 줄
        f.broken = true;
        if (t.teams[team].mine) t.broken = [...new Set([...(t.broken ?? []), f.weapon])];
        else for (const w of t.teams[team].pool ?? []) if (w.weapon === f.weapon) w.broken = true;
      }
    }
  }
  const W = winner === 'a' ? A : B;
  if (m.round < roundsOf(t.teams.length) - 1) { // 이긴 팀은 쉼 (11/21 — 나서지 않은 사람만) · 이긴 상대 팀은 쉰 몸 · 죽음에 맞춰 무기를 다시 나눔 (사장님 10/29 19:5x)
    const healed = rest(t.teams[W].members, entrants[winner] ?? [], cfg);
    if (Object.keys(healed).length) { m.result.rest = healed; m.result.gift = giveItems(t.teams[W], Object.keys(healed), cfg, m.round + 1 >= roundsOf(t.teams.length) - 1); } // 쉰 사람마다 물건 하나 (11/21 E · F — 다음 경기가 결승인가)
    aiArm(t.teams[W], cfg);
  }
  else { t.status = 'done'; t.champion = W; t.endedAt = at; }
  return m.result;
}
const membersOf = (t, team, keys) => keys.map((k) => t.teams[team].members.find((f) => f.key === k)).filter(Boolean);
/** 내 경기에서 나설 사람이 없는 팀 (11/21 C — 모두 죽음 · 이탈): 'mine' · 'foe' · null (둘 다면 내 팀) */
function noneLeft(t, m) {
  const [A, B] = sidesOf(t, m), foe = A === 0 ? B : A;
  if (!t.teams[0].members.some((f) => pickable(f))) return 'mine';
  return foe != null && !t.teams[foe].members.some((f) => pickable(f)) ? 'foe' : null;
}
/**
 * 지금까지 끝날 경기를 저절로 끝낸다 (대진 차례대로): 상대끼리 경기 = 빠른 셈(결과 시각 = 그 경기를 시작할 수 있던 시각) ·
 *  마감(deadlineOf)까지 하지 않은 내 경기 = 기권(결과 시각 = 마감과 시작할 수 있던 시각 중 늦은 쪽 · 체력 · 부상 그대로). 돌려줌: 끝낸 경기 수
 */
export function advance(t, now, cfg = SAENGSA) {
  if (!t || t.status === 'done') return 0;
  const deadline = openAlways(cfg) ? Infinity : deadlineOf(t, cfg); // 시험판은 기권 없음 (바로 시작은 기권 그대로 — 결과 시각 = 마감)
  const dueAt = (m) => {
    const at = readyAt(t, m, cfg);
    if (at == null) return Infinity;
    if (isMine(t, m)) return noneLeft(t, m) ? at : openAlways(cfg) ? Infinity : Math.max(at, deadline); // 한 팀에 나설 사람이 없으면(모두 죽음 · 이탈 — 11/21 C) 곧바로 기권
    return at;
  };
  let n = 0;
  for (;;) {
    const m = t.matches.find((x) => { if (x.result) return false; const d = dueAt(x); return Number.isFinite(d) && d <= now; }); // 끝없음(두 팀 모름 · 시험판 내 경기)은 now = Infinity 여도 끝내지 않음
    if (!m) break;
    const [A, B] = sidesOf(t, m), at = noWait(cfg) && !isMine(t, m) ? now : dueAt(m); // 기다림 없는 판의 상대끼리 경기는 셈한 때 (시험판 내 경기는 여기 오지 않음)
    if (isMine(t, m)) {
      settleGifts(t, cfg); // 고르지 않은 내 물건은 응급처치약으로 (11/21 E)
      const mineSide = A === 0 ? 'a' : 'b', foeGone = noneLeft(t, m) === 'foe'; // 상대 팀에 나설 사람이 없으면 상대 기권 (11/21 C) · 그 밖(마감 · 내 팀에 나설 사람 없음)은 내 기권
      applyResult(t, m, { winner: (mineSide === 'a') === foeGone ? 'a' : 'b', fighters: {}, entrants: { a: [], b: [] }, by: 'forfeit' }, at, cfg);
    } else {
      const final = isFinal(t, m), entrants = { a: aiPick(t.teams[A].members, cfg, { final }), b: aiPick(t.teams[B].members, cfg, { final }) };
      if (!entrants.a.length || !entrants.b.length) { // 나설 사람이 없는 팀(모두 죽음 · 이탈 — 11/21 C)은 기권으로 짐 · 둘 다 없으면 씨앗 굴림
        const winner = entrants.a.length ? 'a' : entrants.b.length ? 'b' : rng(hash32(t.seed, m.id))() < 0.5 ? 'a' : 'b';
        applyResult(t, m, { winner, fighters: {}, entrants: { a: [], b: [] }, by: 'forfeit' }, at, cfg);
      } else {
        const res = quickResolve({ a: membersOf(t, A, entrants.a), b: membersOf(t, B, entrants.b) }, hash32(t.seed, m.id), cfg);
        applyResult(t, m, { ...res, entrants, by: 'quick' }, at, cfg);
      }
    }
    n++;
    if (t.status === 'done') break;
  }
  return n;
}
/** 내가 고른 사람이 맞나 (내 팀 · 살아 있음 · 무기를 받음(11/18 — 첫 경기 무기 배정 전에는 없음) · 1 ~ entrantsMax · 겹치지 않음) */
export function validPicks(t, picks, cfg = SAENGSA) {
  if (!Array.isArray(picks) || picks.length < 1 || picks.length > cfg.entrantsMax || new Set(picks).size !== picks.length) return false;
  return picks.every((k) => t.teams[0].members.some((f) => f.key === k && pickable(f, cfg) && typeof f.weapon === 'string')); // 이탈한 사람은 못 나섬 (11/21 C)
}
/**
 * 내 경기 판 (2단계 엔진에 넘기는 꼴 — 설계 §8): { matchId, round, rounds, seed, mineSide, sides: { a: [사람], b: [사람] }, entrants: { a, b }, control }
 *  rounds = 대회 회차 수 (11/21 G — 맵은 회차로: saengsa_maps.js saengsaMapOf(round, rounds))
 *  control = 'player'(내가 나섬 — 내 몸은 내가 · 함께 나선 동료는 AI) · 'watch'(동료만 — 지켜봄) (사장님 10/29 14:2x · 14:5x).
 *  상대 고름은 여기서(내 고름과 무관 — 가린 채 함께 고르고 입장 때 함께 보임). 지금 싸울 수 없으면(내 경기가 아님 · 시각 전 · 마감 뒤 · 고름이 틀림) null
 */
export function matchSetup(t, m, picks, now, cfg = SAENGSA) {
  if (!m || m.result || myMatch(t)?.id !== m.id || matchState(t, m, now, cfg) !== 'ready' || !validPicks(t, picks, cfg)) return null;
  const [A, B] = sidesOf(t, m), mineSide = A === 0 ? 'a' : 'b', foe = mineSide === 'a' ? B : A;
  const entrants = { [mineSide]: [...picks], [mineSide === 'a' ? 'b' : 'a']: aiPick(t.teams[foe].members, cfg, { final: isFinal(t, m) }) };
  const team = (side) => (side === 'a' ? A : B);
  return {
    matchId: m.id, round: m.round, rounds: roundsOf(t.teams.length), seed: hash32(t.seed, m.id), mineSide, entrants,
    sides: { a: structuredClone(membersOf(t, team('a'), entrants.a)), b: structuredClone(membersOf(t, team('b'), entrants.b)) },
    control: picks.includes('0-0') ? 'player' : 'watch',
  };
}
/**
 * 이어받을 내 경기 몸 (SAENGSA.resumeState — 사장님 10/30 08:2x "몸 상태 이어받기 방랑 · 생사전 둘 다 켜."): 지금 내 경기의 사본이면 { v, matchId, picks, arms, bodies, at } · 아니면 null.
 *  picks = 나선 내 사람 열쇠 · arms = 그때 배정한 내 팀 무기 셋 · bodies = { 열쇠: 몸 사본 } (넷 — src/fight_snapshot.js)
 */
export function resumeOf(t, matchId, cfg = SAENGSA) {
  const R = t?.resume;
  if (!cfg.resumeState || !R || R.v !== 1 || R.matchId !== matchId || myMatch(t)?.id !== matchId) return null;
  if (!Array.isArray(R.picks) || !R.picks.length || !Array.isArray(R.arms) || !R.bodies || typeof R.bodies !== 'object') return null;
  if (R.picks.length > cfg.entrantsMax) return null; // 한도가 줄기 전(12/13 3 → 2)에 셋이 나서 그만둔 경기: 이어받지 않고 그 경기를 처음 몸으로 다시 고름 (감사 N-056 — 이어받으면 고르기가 셋에 잠겨 '전투 입장'이 꺼진 채 멈춤) · 새로 들어가면 엔진이 이어받기를 덮어씀
  return R;
}
/** 내 경기 결과 적기 (엔진 결과 — 없으면 빠른 셈). 저장 시각 = now (옛 규칙의 쉬는 시간이 여기서부터 — 사장님 10/29) · 돌려줌: 경기 결과 · 판이 틀리면 null */
export function finishMine(t, m, picks, now, engineResult = null, cfg = SAENGSA) {
  const setup = matchSetup(t, m, picks, now, cfg);
  if (!setup) return null;
  settleGifts(t, cfg); // 고르지 않은 내 물건은 응급처치약으로 (11/21 E)
  const res = engineResult ?? quickResolve(setup.sides, setup.seed, cfg);
  return applyResult(t, m, { winner: res.winner, fighters: res.fighters, entrants: setup.entrants, by: engineResult ? 'engine' : 'quick' }, now, cfg);
}

// ── 대회 자리 · 하사품 · 일정 ──
/** 내 팀이 오른 자리: 'champion' 우승 · 'final' 준우승 · 'semi' 4강 · 'first' 그 앞 · null 아직 */
export function placeOf(t) {
  if (!t) return null;
  if (t.champion === 0) return 'champion';
  const R = roundsOf(t.teams.length);
  const lost = t.matches.find((m) => m.result && sidesOf(t, m).includes(0) && winnerOf(t, m) !== 0);
  if (!lost) return null;
  return lost.round === R - 1 ? 'final' : lost.round === R - 2 ? 'semi' : 'first';
}
/** 열 수 있는 왕의 하사품 수 (대회가 끝났을 때 · 우승 셋 · 준우승 하나 — 사장님 10/29 14:5x) */
export const chestCount = (t, cfg = SAENGSA) => (t?.status === 'done' ? cfg.chests[placeOf(t)] ?? 0 : 0);
/** 하사품 열기 (씨앗 고정): 하사품마다 표(chestTable)에서 무게로 한 줄 → [{ kind, amount }] — 이미 열었거나 없으면 null */
export function openChests(t, cfg = SAENGSA) {
  const n = chestCount(t, cfg);
  if (!n || t.chests) return null;
  const table = cfg.chestTable, total = table.reduce((s, x) => s + x.weight, 0);
  return Array.from({ length: n }, (_, i) => {
    let u = rng(hash32(t.seed, 'chest', i))() * total;
    const row = table.find((x) => (u -= x.weight) < 0) ?? table[table.length - 1];
    return { kind: row.kind, amount: row.amount };
  });
}
/** 새로 신청할 수 있나: 신청 창이 열렸고 · 대회가 없거나 끝났거나 내 팀이 떨어졌고 · 그 창의 대회에 이미 들지 않았을 때 */
export function canSignUp(now, t, cfg = SAENGSA) {
  const w = signupWindow(now, cfg);
  return w.open && (!t || t.status === 'done' || myTeamOut(t)) && (openAlways(cfg) || t?.day !== w.day); // 시험판 · 상시 열림은 같은 날 몇 번이고
}
/**
 * 일정 상태 (대기실 칸 · 생사전 화면 머리줄): kind
 *  'signup' 신청 받는 중(until 창 닫힘) · 'waiting' 신청함 · 첫 대진 전(startAt — 옛 규칙만) · 'running' 대회 진행 중(새벽 2시 뒤에도) · 'done' 내 대회 끝 · 'closed' 신청 창 밖
 *  'done' · 'closed' 의 opensAt = 다음에 새로 들어갈 수 있는 때(바로 시작에서 오늘 밤 대회를 마쳤으면 다음 날 밤)
 */
export function scheduleState(now, t, cfg = SAENGSA) {
  const w = signupWindow(now, cfg);
  if (t && t.status !== 'done' && !myTeamOut(t)) {
    const s = startAt(t.day, cfg);
    return now < s && !noWait(cfg) ? { kind: 'waiting', startAt: s } : { kind: 'running' };
  }
  if (canSignUp(now, t, cfg)) return { kind: 'signup', until: w.to, day: w.day };
  if (!noWait(cfg) && t && t.day === w.day && w.open) return { kind: 'waiting', startAt: startAt(t.day, cfg) }; // 옛 규칙: 이 창의 대회에 들었고 첫 대진 전
  if (t && t.status !== 'done') return { kind: 'running' };
  return { kind: t ? 'done' : 'closed', opensAt: w.open ? signupWindow(w.to, cfg).from : w.from };
}
