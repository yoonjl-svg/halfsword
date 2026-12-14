// ─────────────────────────────────────────────────────────────
//  생사전 전용 맵 (사장님 11/21 '생사전 맵 1과 3으로 두 개 만들어.' — 설계 docs/design/saengsa_3v3_2026-11-21.md §3-1 · §3-3 · §5 · 기록 docs/strike/saengsa_maps_2026-11-21.md)
//
//  무대 표 SAENGSA_MAPS — 맵마다 한 줄. 그림(stage_saengsa_maps.js) · 충돌체 · 시작 자리 · AI 길(길목 머리 점) · 카메라 테두리 · 판 시작 훑기 · 고르기 화면 작은 그림이
//   모두 이 표에서 mapGeo(줄) 로 셈한 몫을 읽는다 — 값을 고치면 맵이 따라 바뀐다 (설계 §5 '사장님이 고칠 값').
//  좌표: 판 가운데 (0, 0) · 0 편(내 편)은 −x 끝에서 +x 를 본다 · 길목(다리 · 문)은 z ∓ 로 둘. 길이는 m.
//  이기는 조건은 (가) 전멸만 — 지금 그대로 (사장님 11/21). 거점(point) · 길목 점(chokes)은 (나) 두 거점 쥐기를 위해 표에 미리 적어 두기만 한다(지금 규칙은 읽지 않음).
//  생사전 판의 맵은 회차로 (사장님 11/21 '16강전은 열린 원, 8강전은 두 다리, 4강전과 결승은 성벽 안뜰로 하자.' — saengsaMapOf · 다시보기 · 이어받기 · 고르기 화면 같음):
//   결승에서 센 거리 — 결승 · 4강 = 성벽 안뜰 · 8강 = 두 다리 개울 · 그 앞(16강 …) = 열린 원(전용 맵 없음 — 지금 무대 그대로). 전 '경기 씨앗으로 둘 가운데 하나'(11/21 맵 첫 판).
//   상대 AI 팀끼리 빠른 셈은 맵을 모르니 그대로.
// ─────────────────────────────────────────────────────────────
import { CIRCLE_FIELD, rectField } from './field.js';
import { SAENGSA } from './config.js';
import { bracketTeams, roundsOf } from './saengsa_rules.js';

export const SAENGSA_MAPS = Object.freeze([
  // 안 1 · 강가 두 다리 (설계 §3-1 · §5-1): 개울(못 건넘)을 건너는 다리 둘 — 난간 · 둔덕이 낮아 카메라 · 시야가 지금 그대로
  Object.freeze({
    id: 'bridges',
    stage: 'saengsa_bridges', // 무대 id (stages.js) — 생사전 판에서만 짓는다
    name: '두 다리 개울', // 화면 이름 (고르기 화면 · 싸움 화면 왼쪽 위)
    size: [36, 24], // 판 크기 x × z (가장자리 둔덕 안쪽 면)
    edge: { show: 0.7, block: 1.2 }, // 가장자리 낮은 돌 둔덕: 보이는 높이 · 막이 높이 (지금 울타리와 같은 1.2 m) — 12/14 보이는 높이 0.5 → 0.7 (보이지 않는 막이와 덜 어긋나게)
    stream: 4, // 개울 너비 (x — 들어갈 수 없음 · 3 m 밑이면 긴 칼이 건너 닿음)
    lanes: { z: 7, width: 2.6, length: 5.6 }, // 다리 둘: z ∓ 7 (사이 14 m) · 너비 2.6 · 길이 5.6
    rail: { show: 0.95, block: 1.2 }, // 다리 난간: 보이는 높이 · 막이 높이 — 12/14 보이는 높이 0.5 → 0.95 (허리 높이 돌 난간 · 막이와 덜 어긋나게)
    start: { x: 14, z: [-2.5, 0, 2.5] }, // 시작 자리: 편마다 x ∓ 14 · 셋이면 z −2.5 · 0 · +2.5 (둘 ∓1.25 · 하나 0)
    point: 1.3, // 거점 원 반지름 — 다리 가운데 ((나) 몫 · 지금 규칙은 읽지 않음)
    camOut: 1.3, // 카메라가 둔덕 밖으로 나갈 수 있는 거리 (지금 원: 울타리 9.19 → 카메라 10.5 m 와 같은 몫)
    sweep: { r0: 16, h0: 7 }, // 판 시작 훑기: 가운데에서 반지름 · 높이 (두 다리가 다 보이게 — 설계 §3-6)
  }),
  // 안 3 · 문 둘 성벽 안뜰 (설계 §3-3 · §5-3): 가운데 성벽(못 넘음 · 너머가 안 보임)을 지나는 문 둘 — 문루 아래 지붕 있는 좁은 길
  Object.freeze({
    id: 'court',
    stage: 'saengsa_court',
    name: '성벽 안뜰',
    size: [34, 22],
    edge: { show: 4, block: 4 }, // 바깥 높은 성벽 (카메라를 가둠)
    wall: { height: 3, thick: 1.5 }, // 가운데 성벽 높이 · 두께 (1.2 m 밑으로 낮추면 시야가 열려 다리 맵과 비슷해짐)
    lanes: { z: 6, width: 2.4, length: 3.4 }, // 문 둘: z ∓ 6 (사이 12 m) · 문길 너비 2.4 · 깊이 3.4 (문루 아래)
    gate: { tower: 1.2, height: 3.8, roof: 2.7 }, // 문루: 문길 양옆 탑 두께(z) · 문루 높이 · 지붕 밑 높이
    start: { x: 13, z: [-2.5, 0, 2.5] },
    point: 1.2, // 거점 원 — 문길 가운데 ((나) 몫)
    camOut: -0.45, // 카메라는 바깥 성벽 안쪽 면에서 이만큼 안 (음수 = 안쪽)
    sweep: { r0: 12.5, h0: 10 }, // 바깥 성벽 위로 훑음 (안뜰 안 · 성벽 둘 위에서 문 둘이 다 보이게)
    // 안뜰 나무 상자 (12/13 — 전엔 그림만이라 몸 · 칼이 지나갔다): [x, 붙은 바깥 성벽 쪽(z 부호), 너비 x, 깊이 z, 높이] — mapGeo 가 판 가운데 점대칭 짝을 더함(두 편 같게).
    //  충돌체 · AI 띠(edgeDist — 가까이 가지 않음)이되 길 셈(segBlocked)에는 넣지 않음 (바깥 테두리처럼 — 상자 하나 때문에 문으로 돌아가지 않게) · 시야는 가리지 않음(낮음)
    props: [[-11.2, -1, 1.3, 0.75, 0.85], [-9.9, -1, 0.8, 0.7, 0.55], [-6.4, 1, 1.0, 0.7, 0.7]],
  }),
]);
export const SAENGSA_MAP_BY_ID = Object.freeze(Object.fromEntries(SAENGSA_MAPS.map((m) => [m.id, m])));
export const SAENGSA_MAP_BY_STAGE = Object.freeze(Object.fromEntries(SAENGSA_MAPS.map((m) => [m.stage, m])));
export const isSaengsaStage = (stageId) => !!SAENGSA_MAP_BY_STAGE[stageId];

/** 회차 → 맵 (사장님 11/21 '16강전은 열린 원, 8강전은 두 다리, 4강전과 결승은 성벽 안뜰로 하자.'): 결승에서 센 거리 0 · 1 · 2 → 맵 id · 그 앞은 열린 원(지금 무대) */
export const SAENGSA_ROUND_MAPS = Object.freeze(['court', 'court', 'bridges']);

/**
 * 경기 → 맵 줄 — 하나뿐인 셈 (다시보기 · 이어받기 · 고르기 화면 · 싸움 판이 모두 이것을 읽는다): round = 그 경기 회차(0 = 첫 회차) · rounds = 대회 회차 수(roundsOf(팀 수)).
 *  결승에서 센 거리(rounds − 1 − round)로 — 16 팀이 아닌 대진표(시험 · bracketTeams)도 결승 · 4강 = 성벽 안뜰 · 8강 = 두 다리 · 그 앞 = 열린 원.
 *  돌려줌: 맵 줄 | null (열린 원 — 전용 맵 없이 지금 무대 그대로 · 1:1 과 같은 원 판)
 */
export function saengsaMapOf(round, rounds = roundsOf(bracketTeams(SAENGSA))) {
  const id = SAENGSA_ROUND_MAPS[Math.max(0, (rounds | 0) - 1 - (round | 0))];
  return id ? SAENGSA_MAP_BY_ID[id] : null;
}
/** 대회 t 의 경기 m 의 맵 줄 | null (고르기 화면 · 다시보기 — saengsaMapOf) */
export const mapOfMatch = (t, m) => saengsaMapOf(m.round, roundsOf(t.teams.length));
/** 경기 판(matchSetup 꼴 · 그 판에서 만든 spec — round · rounds)의 맵 줄 | null (싸움 판 · 이어받기 — saengsaMapOf). rounds 가 없는 옛 판은 지금 대진표 크기로 */
export const mapOfSetup = (setup) => saengsaMapOf(setup?.round ?? 0, setup?.rounds ?? undefined);

/** 표 한 줄 → 셈한 몫 (막이 상자 · 길목 · 충돌체 · 거점 · 시작 자리 · 카메라 테두리) — 그림 · 물리 · AI · 작은 그림이 같이 읽는다 */
export function mapGeo(m) {
  const hx = m.size[0] / 2, hz = m.size[1] / 2;
  const blocks = [], lanes = [], colliders = [], rails = [], points = [], props = [];
  const box = (x0, x1, y0, y1, z0, z1) => colliders.push({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] });
  const L = m.lanes, lw = L.width / 2, ll = L.length / 2;
  const laneZ = [-L.z, L.z];
  // 바깥 테두리 막이 (두께 0.4 m · 둔덕 / 성벽 높이) — 안쪽 면이 판 크기
  const et = m.edge.block >= 3 ? 1.0 : 0.4, eh = m.edge.block;
  box(-hx - et, -hx, 0, eh, -hz - et, hz + et);
  box(hx, hx + et, 0, eh, -hz - et, hz + et);
  box(-hx, hx, 0, eh, -hz - et, -hz);
  box(-hx, hx, 0, eh, hz, hz + et);
  // 막이 띠를 z 로 길목에서 끊어 놓는다: [z0, z1] 조각들
  const cuts = (gap) => {
    const out = [];
    let z = -hz;
    for (const zc of laneZ) { out.push([z, zc - gap]); z = zc + gap; }
    out.push([z, hz]);
    return out;
  };
  if (m.stream) {
    const sw = m.stream / 2;
    for (const [z0, z1] of cuts(lw)) {
      blocks.push({ x0: -sw, x1: sw, z0, z1, h: 0, kind: 'water' });
      box(-sw, -sw + 0.4, 0, m.rail.block, z0, z1); // 물가 막이 (안쪽 면 = 물가 선)
      box(sw - 0.4, sw, 0, m.rail.block, z0, z1);
    }
    for (const zc of laneZ) {
      for (const s of [-1, 1]) {
        const z = zc + s * (lw + 0.1);
        box(-ll, ll, 0, m.rail.block, z - 0.1, z + 0.1); // 다리 난간 막이 (두께 0.2 · 안쪽 면 = 다리 가장자리)
        rails.push({ x0: -ll, x1: ll, z0: z - 0.1, z1: z + 0.1 });
      }
    }
  }
  if (m.wall) {
    const wt = m.wall.thick / 2, G = m.gate, gt = G.tower;
    for (const [z0, z1] of cuts(lw + gt)) {
      blocks.push({ x0: -wt, x1: wt, z0, z1, h: m.wall.height, sight: true, kind: 'wall' });
      box(-wt, wt, 0, m.wall.height, z0, z1);
    }
    for (const zc of laneZ) {
      for (const s of [-1, 1]) {
        const za = zc + s * lw, zb = zc + s * (lw + gt);
        const z0 = Math.min(za, zb), z1 = Math.max(za, zb);
        blocks.push({ x0: -ll, x1: ll, z0, z1, h: G.height, sight: true, kind: 'tower' });
        box(-ll, ll, 0, G.height, z0, z1);
      }
      box(-ll, ll, G.roof, G.height, zc - lw, zc + lw); // 문루 지붕 (문길 위)
    }
  }
  // 안뜰 소품 (상자 — 바깥 성벽에 붙임 · 점대칭 짝)
  for (const [x, s, w, d, h] of m.props ?? []) {
    for (const k of [1, -1]) {
      const px = x * k, side = s * k, z0 = side < 0 ? -hz : hz - d, z1 = side < 0 ? -hz + d : hz;
      props.push({ x0: px - w / 2, x1: px + w / 2, z0, z1, h, kind: 'crate' });
      box(px - w / 2, px + w / 2, 0, h, z0, z1);
    }
  }
  for (const zc of laneZ) {
    const head = m.stream ? 0.6 : 0.6;
    lanes.push({ x0: -ll, x1: ll, z0: zc - lw, z1: zc + lw, ends: [{ x: -ll - head, z: zc }, { x: ll + head, z: zc }] });
    points.push({ x: 0, z: zc, r: m.point });
  }
  const co = m.camOut;
  return {
    id: m.id,
    half: { x: hx, z: hz },
    blocks,
    lanes,
    rails,
    props, // 소품 (상자 — 충돌체 · edgeDist 만 · 길 셈 · 시야에는 없음)
    colliders,
    points, // 거점 ((나) 몫)
    chokes: lanes.flatMap((l) => l.ends), // 길목 점 = 길목 양쪽 머리 ((나) 몫 · AI 길이 지금 읽음)
    cam: { x0: -hx - co, x1: hx + co, z0: -hz - co, z1: hz + co },
    roofs: m.wall ? laneZ.map((zc) => ({ x0: -ll, x1: ll, z0: zc - lw, z1: zc + lw, y0: m.gate.roof, y1: m.gate.height })) : [],
    start: m.start,
  };
}

/** 시작 자리 (자리 차례 — teams[i] = 자리 i 의 편): 0 편 x = −start.x 에서 +x 를 · 1 편 +start.x 에서 −x 를 본다. 편 안 셋 = z 표 그대로 · 둘 = ∓ 반 간격 · 하나 = 0 */
export function mapSpawnSpots(m, teams) {
  const size = [0, 0];
  for (const t of teams) size[t]++;
  const seen = [0, 0];
  const zs = m.start.z, gap = zs.length > 1 ? zs[1] - zs[0] : 0;
  return teams.map((t) => {
    const k = seen[t]++;
    const n = size[t];
    const z = n >= zs.length ? zs[Math.min(k, zs.length - 1)] + (k >= zs.length ? (k - zs.length + 1) * gap : 0) : (k - (n - 1) / 2) * gap;
    return { x: t === 0 ? -m.start.x : m.start.x, z, heading: t === 0 ? 0 : Math.PI, team: t };
  });
}

const FIELDS = new Map();
/** 무대 id → 지도 꼴 (생사전 전용 맵이 아니면 원 무대) */
export function fieldForStage(stageId) {
  const m = SAENGSA_MAP_BY_STAGE[stageId];
  if (!m) return CIRCLE_FIELD;
  if (!FIELDS.has(m.id)) FIELDS.set(m.id, rectField({ ...mapGeo(m), map: m }));
  return FIELDS.get(m.id);
}
/** 맵 id → 지도 꼴 (시뮬 · 시험) */
export const fieldOfMap = (id) => fieldForStage(SAENGSA_MAP_BY_ID[id]?.stage);

/** 열린 원 회차의 고르기 화면 작은 그림 (11/21 G — 전용 맵 그림과 같은 꼴 · 같은 높이: 바깥 = 둔덕 빛 · 원 = 땅과 울타리 · 두 편 시작 점) */
export function circleThumbSvg({ w = 132 } = {}) {
  const R = 9.19, pad = 1.2, H = (R + pad) * 2, W = H * 1.45; // 울타리 반지름 9.19 m (CIRCLE_FIELD) · 가로 몫은 전용 맵 그림(약 1.45)과 같게
  const h = Math.round((w * H) / W), cx = W / 2, cy = H / 2;
  const parts = [`<rect x="0" y="0" width="${W.toFixed(2)}" height="${H.toFixed(2)}" fill="#857a62"/>`, `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${R}" fill="#c8b48f" stroke="#5a4b3d" stroke-width="0.6"/>`];
  for (const t of [0, 1]) for (const z of [-2.5, 0, 2.5]) parts.push(`<circle cx="${(cx + (t ? 4 : -4)).toFixed(2)}" cy="${(cy + z).toFixed(2)}" r="0.9" fill="${t ? '#a33a2c' : '#d9a441'}" stroke="#2b241d" stroke-width="0.25"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" width="${w}" height="${h}" aria-hidden="true">${parts.join('')}</svg>`;
}

/** 고르기 화면 작은 그림 (위에서 본 꼴 — 표에서 바로 그린 SVG 글): 땅 · 물 · 벽 · 길목 · 두 편 시작 점 (거점은 (나) 규칙이 들어올 때까지 그리지 않음) */
export function mapThumbSvg(m, { w = 132 } = {}) {
  const G = mapGeo(m);
  const pad = 1.2, W = m.size[0] + pad * 2, H = m.size[1] + pad * 2;
  const h = Math.round((w * H) / W);
  const X = (x) => (x + G.half.x + pad).toFixed(2), Z = (z) => (z + G.half.z + pad).toFixed(2);
  const rect = (b, fill, extra = '') => `<rect x="${X(b.x0)}" y="${Z(b.z0)}" width="${(b.x1 - b.x0).toFixed(2)}" height="${(b.z1 - b.z0).toFixed(2)}" fill="${fill}"${extra}/>`;
  const ground = m.stream ? '#b9ad86' : '#c8b48f', water = '#5f8fa8', wall = '#6a5a4a', deck = '#8d7150', rim = m.stream ? '#857a62' : '#5a4b3d';
  const parts = [`<rect x="0" y="0" width="${W}" height="${H}" fill="${rim}"/>`, rect({ x0: -G.half.x, x1: G.half.x, z0: -G.half.z, z1: G.half.z }, ground)];
  for (const b of G.blocks) parts.push(rect(b, b.kind === 'water' ? water : wall));
  for (const l of G.lanes) parts.push(rect(l, m.stream ? deck : '#b39b78'));
  for (const t of [0, 1]) for (const z of m.start.z) parts.push(`<circle cx="${X(t ? m.start.x : -m.start.x)}" cy="${Z(z)}" r="0.9" fill="${t ? '#a33a2c' : '#d9a441'}" stroke="#2b241d" stroke-width="0.25"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" aria-hidden="true">${parts.join('')}</svg>`;
}
