// ─────────────────────────────────────────────────────────────
//  생사전 전용 맵의 무대 그림 (사장님 11/21 '생사전 맵 1과 3으로 두 개 만들어.' — 설계 docs/design/saengsa_3v3_2026-11-21.md §3-1 · §3-3 ·
//   기록 docs/strike/saengsa_maps_2026-11-21.md). 낮 하나. 생사전 판에서만 짓는다 (여정 차례 STAGE_ORDER 에 없음).
//  모든 자리 · 크기는 무대 표(src/saengsa_maps.js SAENGSA_MAPS → mapGeo)에서 읽는다 — 충돌체 · AI 길 · 카메라 테두리와 같은 수.
//   ① 두 다리 개울: 늦은 아침 강가 풀밭 · 돌 둔덕으로 두른 판 · 가운데를 흐르는 개울(돌 축대) · 돌 다리 둘(낮은 난간) · 둘레 버드나무 · 갈대 · 먼 언덕
//   ② 성벽 안뜰 (2단계 — buildSaengsaCourt)
//  12/14 다듬기 (사장님 '생사전 전용맵 디자인은 개선점 없어?' — 그림만 · 충돌체 · AI 길 · 시작 자리는 그대로):
//   두 맵 — 두 편 색 깃발(0 편 금색 · 1 편 핏빛 — 성벽 안뜰은 뒷벽 · 두 다리는 판 밖 야영) · 땅 덧그림(시작 자리 → 문 · 다리로 닳은 길 · 얼룩)
//   성벽 안뜰 — 돌쌓기 질감 · 평지붕 → 맞배 기와지붕 · 올린 쇠창살 문 · 문길 횃불 · 네 귀 망루 · 뒷문 / 두 다리 — 물가 바위(보이지 않던 물가 막이를 보이게) · 허리 높이 돌 난간 · 풀 포기 · 들꽃 · 천막
//  폰 기준(3:3 은 1:1 의 3.3 배): 재질마다 한 메쉬로 합침(Kit) · 그림자는 다리 난간 · 둔덕 돌만 드리움(해 그림자 상자는 지금처럼 내 몸 둘레 ±4 m) · 움직이는 것은 물결 질감 하나
//  물리와는 상관없다 (막이는 main.js resetWorld → 지도 꼴 walls — 같은 표)
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, Kit, box, cyl, canvasTex } from './stage_kit.js';
import { SAENGSA_MAP_BY_ID, mapGeo } from './saengsa_maps.js';

const C = {
  grass: 0x76904a, grassDry: 0xa3a061, trodden: 0x8d9257, earth: 0x7a6546,
  stone: 0x9a958a, stoneDark: 0x6d6a62, moss: 0x5f6e3e,
  bed: 0x3d4a3c, water: 0x4f7f86, mossStone: 0x7d8466,
  bark: 0x4a3c2e, leaf: 0x5d7a35, willow: 0x7f9a4a, reed: 0x8c8a4e,
  hill: 0x6f8455, hillFar: 0x8fa3a0,
};

function skyDome(scene, top, mid, low) {
  const tex = canvasTex(4, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top); grad.addColorStop(0.42, mid); grad.addColorStop(0.52, low); grad.addColorStop(1, low);
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  mesh.name = 'sg-sky';
  scene.add(mesh);
}

/** 땅 꼴 (평평한 판 · 둔덕 밖 몇 m 부터 낮은 기복) */
const lumpY = (x, z, G) => {
  const out = Math.max(Math.abs(x) - G.half.x - 5, Math.abs(z) - G.half.z - 5, 0);
  if (out <= 0) return 0;
  const k = Math.min(1, out / 25);
  return k * (0.6 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 0.4 * Math.sin(z * 0.17 + x * 0.05) + 0.9 * k);
};

/** 풀밭: 개울 자리를 비운 두 장 (꼭짓점 색 — 판 안 밟힌 풀 · 둔덕 밖 풀 · 물가 흙) */
function meadow(scene, G, sw, r) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 });
  const grain = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 175 + Math.floor(r() * 80); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * h, 1, 2 + r() * 3); }
  });
  grain.repeat.set(24, 24);
  mat.map = grain;
  const cIn = new THREE.Color(C.trodden), cOut = new THREE.Color(C.grass), cDry = new THREE.Color(C.grassDry), cEarth = new THREE.Color(C.earth), tmp = new THREE.Color();
  for (const s of [-1, 1]) {
    const W = 90, D = 150, x0 = s * sw, xc = x0 + (s * W) / 2;
    const geo = new THREE.PlaneGeometry(W, D, 90, 100);
    geo.rotateX(-Math.PI / 2);
    geo.translate(xc, 0, 0);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.abs(x - x0) < 0.01) p.setX(i, x0); // 물가 선
      p.setY(i, lumpY(x, z, G));
      const inside = Math.abs(x) < G.half.x + 0.6 && Math.abs(z) < G.half.z + 0.6;
      const n = Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(z * 2.3 - x * 0.4) * 0.5;
      tmp.copy(inside ? cIn : cOut).lerp(cDry, 0.25 + 0.2 * n);
      const bank = Math.max(0, 1 - (Math.abs(x) - sw) / 0.9);
      if (bank > 0) tmp.lerp(cEarth, bank * 0.7);
      // 다리 머리 밟힌 흙
      for (const L of G.lanes) for (const e of L.ends) { const d = Math.hypot(x - e.x, z - e.z); if (d < 2.4) tmp.lerp(cEarth, (1 - d / 2.4) * 0.45); }
      const k = 0.92 + (Math.sin(x * 7.1) * Math.cos(z * 6.3)) * 0.05;
      col[i * 3] = tmp.r * k; col[i * 3 + 1] = tmp.g * k; col[i * 3 + 2] = tmp.b * k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    m.name = 'sg-meadow';
    scene.add(m);
  }
}

/** 흐르는 물: 물결 무늬 질감을 흐름 쪽으로 밀어 움직임 (update) */
function stream(scene, sw, r) {
  const tex = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#7a9fa3'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = r() * h, x = r() * w, l = 6 + r() * 26, a = 0.08 + r() * 0.18;
      g.fillStyle = r() < 0.6 ? `rgba(235,245,240,${a})` : `rgba(30,60,64,${a})`;
      g.fillRect(x, y, 1 + r() * 2, l);
    }
  });
  tex.repeat.set(1, 18);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(sw * 2 + 0.2, 150).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.water, map: tex, roughness: 0.22, metalness: 0.05 }));
  water.position.y = -0.55;
  water.name = 'sg-water';
  water.receiveShadow = true;
  scene.add(water);
  return tex;
}

/** 버드나무 · 나무 한 그루 (줄기 + 잎 덩이) */
function tree(K, r, x, z, h, willow = false) {
  const lean = (r() - 0.5) * 0.15;
  K.put('bark', cyl(0.12 * h * 0.2 + 0.08, 0.2 * h * 0.2 + 0.12, h * 0.55, 6), C.bark, [x, h * 0.27, z], [lean, r() * 6, lean * 0.5], 1, { vary: 0.2 });
  const n = willow ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = r() * h * 0.18, s = h * (willow ? 0.2 : 0.24) * (0.8 + r() * 0.4);
    const y = h * (willow ? 0.62 : 0.68) + r() * h * 0.18;
    K.put('leaf', new THREE.IcosahedronGeometry(1, 0), willow ? C.willow : C.leaf, [x + Math.cos(a) * d, y, z + Math.sin(a) * d], [r(), r() * 6, r()], [s * 1.15, s * (willow ? 1.35 : 0.9), s * 1.15], { vary: 0.25, noise: 0.1, rough: 0.05 * s });
  }
}

// ── 두 맵 공용 꾸밈 (12/14 사장님 '생사전 전용맵 디자인은 개선점 없어?' — 그림만 · 충돌체 · AI 길 · 카메라 테두리와 상관없음) ──
/** 두 편 색 (화면 편 색과 같은 집안 — 0 편 금색 · 1 편 핏빛, 천이라 조금 낮춤) */
const TEAM_CLOTH = ['#b8862f', '#792820'];
/** 편 깃발 천 질감 (세로 긴 깃발 — 테두리 · 가운데 엇갈린 두 칼 · 아래 제비꼬리는 투명) */
function bannerTex(team) {
  return canvasTex(128, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w / 2, h * 0.86); c.lineTo(0, h); c.closePath();
    c.fillStyle = TEAM_CLOTH[team]; c.fill();
    c.lineWidth = 7; c.strokeStyle = 'rgba(20,14,10,.35)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2); // 천 결
    c.strokeStyle = team ? '#e8d2b0' : '#2b1d12'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.28, h * 0.22); c.lineTo(w * 0.72, h * 0.6); c.moveTo(w * 0.72, h * 0.22); c.lineTo(w * 0.28, h * 0.6); c.stroke(); // 엇갈린 두 칼
    c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.2, h * 0.5); c.lineTo(w * 0.36, h * 0.5); c.moveTo(w * 0.64, h * 0.5); c.lineTo(w * 0.8, h * 0.5); c.stroke(); // 코등이
  });
}
const bannerMats = new Map();
const bannerMat = (team) => {
  if (!bannerMats.has(team)) bannerMats.set(team, new THREE.MeshStandardMaterial({ map: bannerTex(team), roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5 }));
  return bannerMats.get(team);
};
/** 깃발 한 장 (세로 — 위 가운데가 (x, y, z) · yaw = 천 면이 보는 쪽) — bins[편] 에 모았다가 bannerMeshes 가 편마다 한 메쉬로 (그리기 호출 줄임) */
function hangBanner(bins, team, [x, y, z], yaw, w = 1.1, h = 2.6) {
  const g = new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0).rotateY(yaw).translate(x, y, z);
  (bins[team] ??= []).push(g);
}
function bannerMeshes(scene, bins) {
  for (const [team, list] of Object.entries(bins)) {
    if (!list?.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list, false), bannerMat(+team));
    for (const g of list) g.dispose();
    m.castShadow = true;
    m.receiveShadow = true;
    m.name = 'sg-banner-' + team;
    scene.add(m);
  }
}
/** 돌쌓기 질감 (성벽 — 켜마다 길이가 다른 마름돌 · 줄눈 · 얼룩 · 가로로 이어 붙음). 꼭짓점 색에 곱한다 */
function ashlarTex(seed) {
  const r = rng(seed);
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#a7a094'; c.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      let u = -r() * 50;
      const end = u + w;
      while (u < end) {
        const bw = Math.min(40 + r() * 56, end - u), v = 208 + Math.floor(r() * 34);
        for (const o of [0, w]) {
          const x = u + o;
          c.fillStyle = `rgb(${v},${v - 4},${v - 11})`; c.fillRect(x + 1.5, j * rh + 1.5, bw - 3, rh - 3);
          c.fillStyle = 'rgba(255,250,240,.16)'; c.fillRect(x + 2, j * rh + 2, bw - 4, 2);
          c.fillStyle = 'rgba(60,52,44,.16)'; c.fillRect(x + 2, j * rh + rh - 5, bw - 4, 3);
        }
        for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(70,62,54,${0.04 + r() * 0.08})`; c.fillRect((u + 2 + r() * (bw - 10) + w) % w, j * rh + 3 + r() * (rh - 9), 3 + r() * 9, 2 + r() * 5); }
        u += bw;
      }
    }
  });
}
/** 기와 질감 (지붕 — 줄마다 반 칸 엇갈린 둥근 기와 · 줄은 질감 세로 = 용마루와 나란히: 지붕 윗면 boxUV 는 u = 월드 x(물매 쪽) · v = 월드 z) */
function tileTex() {
  const r = rng(61051);
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#4a3024'; c.fillRect(0, 0, w, h);
    for (let col = 0; col < 8; col++) for (let k = -1; k < 9; k++) {
      const x = col * 16, y = k * 16 + (col % 2) * 8, v = 150 + Math.floor(r() * 50);
      const g = c.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, `rgb(${v * 0.55},${v * 0.36},${v * 0.27})`); g.addColorStop(0.5, `rgb(${v},${v * 0.64},${v * 0.47})`); g.addColorStop(1, `rgb(${v * 0.55},${v * 0.36},${v * 0.27})`);
      c.fillStyle = g; c.fillRect(x, y + 1, 14, 14);
      c.fillStyle = 'rgba(25,15,10,.45)'; c.fillRect(x + 13, y, 3, 16);
    }
  });
}
/** 땅 위 얇은 덧그림 판 (판 안 — 닳은 길 · 얼룩 · 꽃). 투명한 곳은 아래 땅 그대로.
 *  높이 0.001 m = 바닥에 붙은 핏자국(src/effects.js — 0.001 ~ 0.003 m) 밑 · 기울기 몫 당김(polygonOffsetFactor)은 0 — 비스듬히 보면 그 몫이 몇 mm 위의 핏자국까지 덮었다 (감사 12/15 · 12/14 전엔 0.004 m · −1). 땅(0 m)과는 1 mm 와 한 칸 당김(units −1)으로 가름 */
function groundDecal(scene, map, x0, x1, z0, z1, name, opaque = false) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.001, (z0 + z1) / 2);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 1, transparent: !opaque, alphaTest: opaque ? 0 : 0.02, depthWrite: opaque, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.name = name;
  scene.add(m);
  return m;
}
/** 닳은 길 하나를 캔버스에 (판 좌표 점들 — X · Z 는 캔버스 화소로 바꾸는 셈 · k = m 당 화소 · color 의 A 자리에 진하기):
 *  선을 긋지 않고 0.25 m 마다 흐린 둥근 얼룩을 찍는다 (가장자리가 흐리게 번진 길 — 캔버스 filter 는 폰 Safari 에서 안 될 수 있어 쓰지 않음) */
function wornPath(c, pts, X, Z, k, wide, color) {
  const inner = color.replace('A', '0.10'), outer = color.replace('A', '0');
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25));
    for (let j = 0; j < n; j++) {
      const t = j / n, x = X(x0 + (x1 - x0) * t), z = Z(z0 + (z1 - z0) * t), rad = (wide / 2) * k * (0.85 + 0.3 * Math.sin(i * 7.1 + j * 1.7));
      const g = c.createRadialGradient(x, z, 0, x, z, rad);
      g.addColorStop(0, inner); g.addColorStop(0.55, inner); g.addColorStop(1, outer);
      c.fillStyle = g; c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
    }
  }
}

/**
 * ① 두 다리 개울. lights = main.js { hemi, sun }. 돌려줌 { update, excite, sunOffset, fighterLight }
 */
export function buildSaengsaBridges(scene, { hemi, sun } = {}) {
  const m = SAENGSA_MAP_BY_ID.bridges, G = mapGeo(m);
  const r = rng(52117);
  const K = new Kit(52119);
  const sw = m.stream / 2, hx = G.half.x, hz = G.half.z;
  scene.background = new THREE.Color(0xb7d0dc);
  scene.fog = new THREE.Fog(0xb9cfd6, 70, 380);
  if (hemi) { hemi.color.setHex(0xdcebf5); hemi.groundColor.setHex(0x6b6a4c); hemi.intensity = 1.45; }
  if (sun) { sun.color.setHex(0xfff1dc); sun.intensity = 2.3; }
  skyDome(scene, '#5f95c4', '#a9c9dc', '#cfdcd8');
  meadow(scene, G, sw, r);
  const flow = stream(scene, sw, r);

  // ── 개울 바닥 · 돌 축대 (물가 선 = 막이 안쪽 면 · 판 밖까지 흐름) ──
  K.put('bed', box(sw * 2 + 0.4, 0.1, 150), C.bed, [0, -1.05, 0]);
  for (const s of [-1, 1]) {
    for (let z = -74; z < 74; z += 1.1) {
      const len = 1.05 + r() * 0.05, h = 0.95 + r() * 0.08;
      K.put(Math.abs(z) < hz + 3 ? 'stone' : 'rock', box(0.42, h, len), r() < 0.2 ? C.stoneDark : C.stone, [s * (sw + 0.15), -0.07 - h / 2, z + len / 2], [0, (r() - 0.5) * 0.03, 0], 1, { rough: 0.04, vary: 0.18, noise: 0.08 });
    }
    // 축대 머리 돌 (땅과 같은 높이 — 물가 선)
    for (let z = -74; z < 74; z += 0.9) K.put(Math.abs(z) < hz + 3 ? 'stone' : 'rock', box(0.5, 0.08, 0.86), C.stone, [s * (sw + 0.2), -0.01, z + 0.45], [0, (r() - 0.5) * 0.05, 0], 1, { rough: 0.03, vary: 0.15 });
  }
  // 판 끝 개울 가로 큰 돌 (둔덕이 개울을 건너는 자리 — 막이와 같은 선)
  for (const s of [-1, 1]) for (let x = -sw + 0.3; x < sw; x += 0.75) K.put('stone', new THREE.IcosahedronGeometry(0.45, 0), C.stoneDark, [x + (r() - 0.5) * 0.15, -0.45, s * (hz + 0.25)], [r(), r() * 6, r()], [1.0, 0.85, 0.9], { rough: 0.08, vary: 0.2 });
  // 물가 바위 (12/14): 보이지 않던 물가 막이(1.2 m)를 보이게 — 막이 띠(물가 선에서 물 쪽 0.4 m) 위에 고르지 않은 바위 줄 · 이끼 · 다리 자리는 비움 · 축대가 곧은 수로처럼 보이던 것을 깸
  for (const s of [-1, 1]) {
    for (let z = -hz - 4; z < hz + 4; z += 0.42 + r() * 0.38) {
      if (G.lanes.some((L) => z > L.z0 - 0.4 && z < L.z1 + 0.4)) continue;
      const sc = 0.15 + r() * 0.15; // 가로 반지름 ≤ 0.35 m · 가운데가 물가 선에서 물 쪽 0.22 m — 땅 쪽으로 0.13 m 밖으로 안 나옴 (발과 덜 겹치게)
      K.put(Math.abs(z) < hz + 3 ? 'stone' : 'rock', new THREE.IcosahedronGeometry(1, 0), r() < 0.3 ? C.mossStone : r() < 0.5 ? C.stoneDark : C.stone, [s * (sw - 0.22 + (r() - 0.5) * 0.08), 0.02 + sc * 0.3, z], [r(), r() * 6, r()], [sc * (1.0 + r() * 0.15), sc * (0.8 + r() * 0.6), sc * (1.1 + r() * 0.5)], { rough: 0.04, vary: 0.18, noise: 0.1 });
    }
  }
  for (let i = 0; i < 26; i++) { // 물 속 돌 (물결 위로 머리만)
    const z = (r() - 0.5) * 2 * (hz + 6);
    if (G.lanes.some((L) => z > L.z0 - 0.8 && z < L.z1 + 0.8)) continue;
    const sc = 0.18 + r() * 0.22;
    K.put('rock', new THREE.IcosahedronGeometry(1, 0), C.stoneDark, [(r() - 0.5) * (sw * 2 - 0.9), -0.62, z], [r(), r() * 6, r()], [sc * 1.4, sc, sc * 1.2], { rough: 0.05, vary: 0.2 });
  }

  // ── 돌 다리 둘 (자리 · 너비 · 길이 · 난간 = 무대 표) ──
  for (const L of G.lanes) {
    const zc = (L.z0 + L.z1) / 2, w = L.z1 - L.z0, len = L.x1 - L.x0;
    K.put('deck', box(len, 0.28, w + 0.06), C.stone, [0, -0.13, zc], [0, 0, 0], 1, { uv: 'box', uvScale: 0.6, vary: 0.08, noise: 0.05 });
    // 디딤 판석 줄 (밟는 면)
    for (let x = L.x0 + 0.2; x < L.x1 - 0.1; x += 0.55) K.put('deck', box(0.5, 0.03, w - 0.08), r() < 0.3 ? C.stoneDark : C.stone, [x + 0.25, 0.005, zc], [0, 0, 0], 1, { vary: 0.14, noise: 0.06 });
    // 아치 (물 위 옆에서 보이는 둥근 밑)
    for (const s of [-1, 1]) {
      const arch = new THREE.TorusGeometry(sw * 0.92, 0.2, 4, 12, Math.PI);
      K.put('stone', arch, C.stoneDark, [0, -1.0, zc + s * (w / 2 - 0.12)], [0, 0, 0], [1, 0.4, 1], { vary: 0.1 });
    }
    // 난간: 보이는 높이 rail.show (막이는 rail.block — 보이지 않는 벽) · 끝 기둥
    const rh = m.rail.show;
    for (const rail of G.rails.filter((q) => q.z1 > L.z0 - 0.5 && q.z0 < L.z1 + 0.5)) {
      const z = (rail.z0 + rail.z1) / 2;
      K.put('rail', box(len, rh - 0.08, 0.22), C.stone, [0, (rh - 0.08) / 2, z], [0, 0, 0], 1, { rough: 0.02, uv: 'box', uvScale: 0.6, vary: 0.1 });
      K.put('rail', box(len + 0.06, 0.08, 0.3), C.stoneDark, [0, rh - 0.04, z], [0, 0, 0], 1, { vary: 0.08 });
      for (const ex of [L.x0, L.x1]) K.put('rail', box(0.34, rh + 0.16, 0.34), C.stone, [ex, (rh + 0.16) / 2, z], [0, 0, 0], 1, { rough: 0.03, vary: 0.12 });
    }
  }

  // ── 가장자리 낮은 돌 둔덕 (보이는 높이 edge.show — 막이 1.2 m 는 보이지 않는 벽 · 안쪽 면 = 판 크기) ──
  const sh = m.edge.show;
  const mound = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.8)), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const s = 0.36 + r() * 0.16;
      K.put('stone', new THREE.IcosahedronGeometry(1, 0), r() < 0.3 ? C.stoneDark : C.stone, [x, sh * 0.42, z], [r(), -ang + r() * 0.3, r() * 0.3], [s * 1.35, sh * 0.62, s], { rough: 0.06, vary: 0.2, noise: 0.08 });
    }
    // 흙 둑 (돌 뒤)
    K.put('earth', box(L, sh * 0.7, 1.0), C.moss, [(x0 + x1) / 2 + Math.cos(ang + Math.PI / 2) * 0, sh * 0.2, (z0 + z1) / 2], [0, -ang, 0], [1, 1, 1], { rough: 0.12, vary: 0.1 });
  };
  const o = 0.68; // 둔덕 돌 가운데 = 안쪽 면에서 바깥으로 (돌 안쪽 끝이 막이 면 밖)
  for (const s of [-1, 1]) {
    mound(s * (hx + o), -hz - o, s * (hx + o), hz + o); // 서 · 동
    mound(-hx - o, s * (hz + o), -sw - 0.4, s * (hz + o)); // 북 · 남 (개울 자리는 비움 — 큰 돌이 막음)
    mound(sw + 0.4, s * (hz + o), hx + o, s * (hz + o));
  }

  // ── 둘레: 버드나무 (물가) · 나무 · 갈대 · 바위 · 먼 언덕 ──
  for (const s of [-1, 1]) for (const z of [-hz - 6, hz + 7, -hz - 15, hz + 16]) tree(K, r, s * (sw + 2.2 + r() * 2), z + (r() - 0.5) * 3, 6.5 + r() * 2, true);
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = 0.5 + r() * 0.5;
    const x = Math.cos(a) * (hx + 7 + d * 30), z = Math.sin(a) * (hz + 7 + d * 30);
    if (Math.abs(x) < sw + 3) continue;
    tree(K, r, x, z, 5 + r() * 4, false);
  }
  for (let i = 0; i < 70; i++) {
    const s = r() < 0.5 ? -1 : 1, z = (r() - 0.5) * 140;
    if (Math.abs(z) < hz + 1.5 && r() < 0.6) continue; // 판 안 물가는 드물게
    const x = s * (sw + 0.35 + r() * 0.6);
    for (let k = 0; k < 5; k++) K.put('reed', cyl(0.004, 0.02, 0.9 + r() * 0.7, 3, true), C.reed, [x + (r() - 0.5) * 0.4, 0.4, z + (r() - 0.5) * 0.6], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], 1, { vary: 0.25 });
  }
  for (let i = 0; i < 24; i++) {
    const a = r() * Math.PI * 2, x = Math.cos(a) * (hx + 4 + r() * 20), z = Math.sin(a) * (hz + 4 + r() * 20);
    if (Math.abs(x) < sw + 2) continue;
    K.put('rock', new THREE.IcosahedronGeometry(1, 1), C.stoneDark, [x, lumpY(x, z, G) - 0.1, z], [r(), r() * 6, r()], [0.4 + r() * 0.9, 0.3 + r() * 0.5, 0.4 + r() * 0.8], { rough: 0.15, vary: 0.2 });
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.2, d = 190 + r() * 90;
    K.put('hill', new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), r() < 0.5 ? C.hill : C.hillFar, [Math.cos(a) * d, -3, Math.sin(a) * d], [0, r() * 6, 0], [55 + r() * 60, 10 + r() * 18, 40 + r() * 45], { vary: 0.12, noise: 0.03 });
  }

  // 판 안 풀 포기 (12/14 — 그림만 · 발이 지나감): 물가 · 다리 머리 · 시작 자리는 비움
  for (let i = 0; i < 260; i++) {
    const s = r() < 0.5 ? -1 : 1, x = s * (sw + 0.8 + r() * (hx - sw - 1.2)), z = (r() - 0.5) * 2 * (hz - 0.6);
    if (G.lanes.some((L) => L.ends.some((e) => Math.hypot(x - e.x, z - e.z) < 1.6)) || Math.abs(Math.abs(x) - m.start.x) < 1.5) continue;
    for (let k = 0; k < 3; k++) K.put('reed', cyl(0.002, 0.016, 0.16 + r() * 0.18, 3, true), r() < 0.5 ? C.grass : C.grassDry, [x + (r() - 0.5) * 0.12, 0.08, z + (r() - 0.5) * 0.12], [(r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6], 1, { vary: 0.3 });
  }
  // 덧그림 (12/14): 두 편 시작 자리 → 다리 머리로 닳은 길 · 들꽃 무리 · 짙은 풀 얼룩 (개울 자리는 투명)
  {
    const k = 32, W = Math.round(2 * hx * k), H = Math.round(2 * hz * k), X = (x) => (x + hx) * k, Z = (z) => (z + hz) * k, rr = rng(52123);
    const map = canvasTex(W, H, (c) => {
      c.clearRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { // 짙은 풀 · 클로버 얼룩
        const x = X((rr() < 0.5 ? -1 : 1) * (sw + 0.5 + rr() * (hx - sw))), z = Z((rr() - 0.5) * 2 * hz), rad = (0.6 + rr() * 1.8) * k;
        const g = c.createRadialGradient(x, z, 0, x, z, rad);
        g.addColorStop(0, rr() < 0.6 ? 'rgba(70,96,40,.22)' : 'rgba(150,150,80,.18)'); g.addColorStop(1, 'rgba(70,96,40,0)');
        c.fillStyle = g; c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
      }
      for (const s of [-1, 1]) for (const L of G.lanes) { // 닳은 길
        const e = L.ends.find((q) => Math.sign(q.x) === s), zc = (L.z0 + L.z1) / 2;
        wornPath(c, [[s * m.start.x, 0], [s * (m.start.x - 4), zc * 0.45], [s * (e.x * s + 2), zc * 0.92], [e.x, e.z]], X, Z, k, 1.3, 'rgba(118,96,60,A)');
      }
      const COL = ['#ece9de', '#ece9de', '#dcc35a', '#dcc35a', '#a892c4'];
      for (let i = 0; i < 60; i++) { // 들꽃 무리 (작은 점 · 흰 · 노랑 위주)
        const s = rr() < 0.5 ? -1 : 1, cx = s * (sw + 1 + rr() * (hx - sw - 1.5)), cz = (rr() - 0.5) * 2 * (hz - 0.5), col = COL[Math.floor(rr() * COL.length)];
        for (let j = 0; j < 18; j++) { c.fillStyle = col; c.globalAlpha = 0.55; c.beginPath(); c.arc(X(cx + (rr() - 0.5) * 2.4), Z(cz + (rr() - 0.5) * 2.4), 0.8 + rr() * 1.1, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = 1;
      }
      c.clearRect(X(-sw), 0, X(sw) - X(-sw), H); // 개울 자리
    });
    groundDecal(scene, map, -hx, hx, -hz, hz, 'sg-meadow-decal');
  }
  // 두 편 야영 (12/14 — 판 밖 · 둔덕 너머 시작 자리 뒤): 천막 둘 · 편 깃발 셋 · 모닥불 — 어느 쪽이 내 편인지 멀리서 보임
  const banners = {};
  for (const t of [0, 1]) {
    const s = t ? 1 : -1, bx = s * (hx + 4.4);
    for (const z of [-3.4, 3.4]) {
      K.put('tent', new THREE.ConeGeometry(1.55, 2.3, 4, 1), 0xd9cdb0, [bx + s * 0.4, 1.15, z], [0, Math.PI / 4, 0], 1, { vary: 0.08, noise: 0.04 });
      K.put('tent', cyl(0.05, 0.05, 2.6, 5), C.bark, [bx + s * 0.4, 1.3, z], [0, 0, 0], 1);
    }
    for (const z of [-6.2, 0, 6.2]) {
      const px = s * (hx + 2.4);
      K.put('tent', cyl(0.06, 0.07, 4.4, 6), C.bark, [px, 2.2, z], [0, 0, 0], 1, { vary: 0.1 });
      K.put('tent', box(0.06, 0.06, 1.3), C.bark, [px, 4.15, z], [0, 0, 0], 1);
      hangBanner(banners, t, [px + s * 0.05, 4.1, z], -s * Math.PI / 2, 1.0, 2.2);
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; K.put('stone', new THREE.IcosahedronGeometry(0.16, 0), C.stoneDark, [s * (hx + 6.6) + Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55], [r(), r(), r()], 1, { vary: 0.2 }); }
    for (let i = 0; i < 3; i++) K.put('bark', cyl(0.06, 0.06, 0.9, 5), C.bark, [s * (hx + 6.6), 0.12, 0], [Math.PI / 2, (i / 3) * Math.PI, 0], 1);
  }
  bannerMeshes(scene, banners);

  // ── 합치기 (재질마다 한 메쉬) ──
  const mats = {
    tent: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
    stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    rock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
    deck: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: ashlarTex(52131) }),
    rail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: ashlarTex(52133) }),
    earth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    bed: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    bark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
    reed: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
    hill: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
  };
  const cast = new Set(['rail', 'stone', 'deck']); // 그림자는 판 안 · 둘레 돌만 (해 그림자 상자는 내 몸 둘레 ±4 m — 판 밖 나무 · 바위 · 판 밖 축대는 그 상자에 들 일이 없어 드리우지 않음)
  for (const [name, mat] of Object.entries(mats)) {
    const mesh = K.mesh(name, mat, { cast: cast.has(name), receive: name !== 'hill' && name !== 'reed' });
    if (!mesh) { mat.dispose(); continue; }
    mesh.name = 'sg-' + name;
    scene.add(mesh);
    for (const g of K.bins[name]) g.dispose();
  }
  let t = 0;
  return {
    sunOffset: { x: 5.5, y: 13, z: 3.5 },
    fighterLight: { color: 0xfff2e2, rimColor: 0xd2e3ee, rim: 0.8, level: 0.35 },
    excite() {},
    update(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      t += Math.min(dt, 0.1);
      flow.offset.y = -(t * 0.045) % 1; // 물결이 +z 쪽으로 흐름
    },
  };
}

const CC = {
  sand: 0xb59a74, sandDark: 0x9c8260, flag: 0xa89474,
  wall: 0xa3927a, wallDark: 0x7d6f5d, cap: 0x8e7f6a, roof: 0x6b4a36, timber: 0x5a4130,
};

/**
 * ② 성벽 안뜰. 다져진 흙 안뜰 · 바깥 높은 성벽 · 가운데 성벽(문루 둘 — 지붕 있는 문길). 자리 · 높이 = 무대 표.
 *  가운데 성벽 · 문루는 카메라를 가리면 비친다(stage.see — main.js updateCamera 가 부름 · 2단계)
 */
export function buildSaengsaCourt(scene, { hemi, sun } = {}) {
  const m = SAENGSA_MAP_BY_ID.court, G = mapGeo(m);
  const r = rng(61031);
  const K = new Kit(61033);
  const hx = G.half.x, hz = G.half.z, eh = m.edge.show;
  scene.background = new THREE.Color(0xc9d6dc);
  scene.fog = new THREE.Fog(0xc6d2d6, 60, 360);
  if (hemi) { hemi.color.setHex(0xe6eef2); hemi.groundColor.setHex(0x7a6a54); hemi.intensity = 1.5; }
  if (sun) { sun.color.setHex(0xffeed8); sun.intensity = 2.25; }
  skyDome(scene, '#6b98c0', '#b4ccd8', '#d6dcd6');

  // ── 바닥: 다져진 흙 (판석 길 — 두 편 시작에서 문 둘로) ──
  const floorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 });
  const geo = new THREE.PlaneGeometry(150, 130, 75, 65).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color(CC.sand), c1 = new THREE.Color(CC.sandDark), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = Math.sin(x * 1.3 + z * 0.7) * 0.5 + Math.sin(z * 2.1 - x * 0.5) * 0.5;
    tmp.copy(c0).lerp(c1, 0.3 + 0.25 * n);
    const k = 0.93 + Math.sin(x * 6.1) * Math.cos(z * 5.7) * 0.05;
    col[i * 3] = tmp.r * k; col[i * 3 + 1] = tmp.g * k; col[i * 3 + 2] = tmp.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const floor = new THREE.Mesh(geo, floorMat);
  floor.receiveShadow = true;
  floor.name = 'sg-court-floor';
  scene.add(floor);
  // 안뜰 바닥 덧그림 (12/14): 다진 흙 결 · 얼룩 · 두 편 시작 자리 → 문 둘로 닳은 길 · 성벽 밑 그늘진 흙 · 잔돌
  {
    const k = 32, W = Math.round(2 * hx * k), H = Math.round(2 * hz * k), X = (x) => (x + hx) * k, Z = (z) => (z + hz) * k, rr = rng(61047);
    const map = canvasTex(W, H, (c) => {
      c.fillStyle = '#c1a37b'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 700; i++) {
        const x = rr() * W, z = rr() * H, rad = (0.4 + rr() * 2.2) * k, g = c.createRadialGradient(x, z, 0, x, z, rad);
        g.addColorStop(0, rr() < 0.5 ? 'rgba(150,118,82,.16)' : 'rgba(222,200,160,.14)'); g.addColorStop(1, 'rgba(150,118,82,0)');
        c.fillStyle = g; c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${rr() < 0.5 ? '96,74,52' : '236,220,190'},${0.08 + rr() * 0.14})`; c.fillRect(rr() * W, rr() * H, 1 + rr() * 2.5, 1 + rr() * 1.5); }
      for (const b of G.blocks) { // 성벽 밑 그늘진 흙 (안쪽 성벽 · 문루 둘레 0.6 m)
        c.fillStyle = 'rgba(92,74,54,.22)'; c.fillRect(X(b.x0 - 0.6), Z(b.z0 - 0.3), (b.x1 - b.x0 + 1.2) * k, (b.z1 - b.z0 + 0.6) * k);
      }
      c.strokeStyle = 'rgba(92,74,54,.22)'; c.lineWidth = 1.2 * k; c.strokeRect(0, 0, W, H); // 바깥 성벽 밑
      for (const s of [-1, 1]) for (const L of G.lanes) { // 닳은 길
        const zc = (L.z0 + L.z1) / 2, hx2 = s * (L.x1 + 0.6);
        wornPath(c, [[s * m.start.x, 0], [s * (m.start.x - 4.5), zc * 0.42], [s * (L.x1 + 3), zc * 0.94], [hx2, zc], [0, zc]], X, Z, k, 1.5, 'rgba(118,90,60,A)');
      }
      for (let i = 0; i < 420; i++) { // 잔돌
        const v = 112 + Math.floor(rr() * 60);
        c.fillStyle = `rgba(${v},${v - 6},${v - 14},.75)`;
        c.beginPath(); c.ellipse(rr() * W, rr() * H, 1.5 + rr() * 3, 1 + rr() * 2, rr() * 3, 0, Math.PI * 2); c.fill();
      }
    });
    groundDecal(scene, map, -hx, hx, -hz, hz, 'sg-court-decal', true);
  }
  // 문 앞뒤 판석 마당 (문길 안 · 양쪽 머리 앞 3 m) — 밟아 닳은 돌
  for (const L of G.lanes) {
    for (let x = -(L.x1 + 3); x < L.x1 + 3; x += 0.6) for (let z = L.z0 - 0.4; z < L.z1 + 0.4; z += 0.6) {
      if (Math.abs(x + 0.3) > L.x1 + 1.5 + r() * 1.5) continue;
      K.put('flag', box(0.57, 0.04, 0.57), r() < 0.3 ? CC.sandDark : CC.flag, [x + 0.3, 0.0, z + 0.3], [0, (r() - 0.5) * 0.06, 0], 1, { vary: 0.14, noise: 0.05 });
    }
  }
  // ── 성벽 (막이 상자 = 무대 표 colliders 와 같은 상자에 돌 쌓임 그림) ──
  const wallBox = (b, h, bin) => {
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    K.put(bin, box(w, h, d), CC.wall, [(b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2], [0, 0, 0], 1, { uv: 'box', uvScale: 0.5, vary: 0.06, noise: 0.07 });
    K.put(bin, box(w + 0.12, 0.18, d + 0.12), CC.cap, [(b.x0 + b.x1) / 2, h + 0.09, (b.z0 + b.z1) / 2], [0, 0, 0], 1, { vary: 0.05 });
    K.put(bin, box(w + 0.06, 0.35, d + 0.06), CC.wallDark, [(b.x0 + b.x1) / 2, 0.17, (b.z0 + b.z1) / 2], [0, 0, 0], 1, { vary: 0.06 });
  }; // 12/14: 0.9 m 마다 두른 돌 켜 줄은 걷음 — 돌쌓기 질감(ashlarTex)이 켜를 그림
  // 바깥 성벽 (두께 1 m · 높이 edge.show) + 위 성가퀴
  const et = 1.0;
  const outer = [
    { x0: -hx - et, x1: -hx, z0: -hz - et, z1: hz + et }, { x0: hx, x1: hx + et, z0: -hz - et, z1: hz + et },
    { x0: -hx, x1: hx, z0: -hz - et, z1: -hz }, { x0: -hx, x1: hx, z0: hz, z1: hz + et },
  ];
  for (const b of outer) {
    wallBox(b, eh, 'outer');
    const along = b.x1 - b.x0 > b.z1 - b.z0, L = along ? b.x1 - b.x0 : b.z1 - b.z0;
    for (let t = 0.4; t < L - 0.3; t += 1.1) {
      const x = along ? b.x0 + t : (b.x0 + b.x1) / 2, z = along ? (b.z0 + b.z1) / 2 : b.z0 + t;
      K.put('outer', box(along ? 0.55 : 0.9, 0.55, along ? 0.9 : 0.55), CC.wall, [x, eh + 0.45, z], [0, 0, 0], 1, { vary: 0.1 });
    }
  }
  // 네 귀 망루 (12/14 — 바깥 성벽 귀에서 밖으로 · 판 안으로 들어오지 않음): 바깥 성벽보다 1.8 m 높은 네모 탑 · 성가퀴
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * (hx + 1.3), cz = sz * (hz + 1.3), th = eh + 1.8, tw = 2.4;
    K.put('outer', box(tw, th, tw), CC.wall, [cx, th / 2, cz], [0, 0, 0], 1, { uv: 'box', uvScale: 0.5, vary: 0.06, noise: 0.06 });
    K.put('outer', box(tw + 0.16, 0.2, tw + 0.16), CC.cap, [cx, th + 0.1, cz], [0, 0, 0], 1, { vary: 0.05 });
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) K.put('outer', box(0.5, 0.55, 0.5), CC.wall, [cx + ox * (tw / 2 - 0.25), th + 0.47, cz + oz * (tw / 2 - 0.25)], [0, 0, 0], 1, { vary: 0.1 });
  }
  // 두 편 뒷벽 (12/14): 0 편(−x) 금색 · 1 편(+x) 핏빛 깃발 넷 — 어느 쪽이 내 편 뜰인지 · 문을 지나 건너가도 보임 / 가운데 뒷문(닫힌 나무문 · 돌 문틀 — 판에 든 자리)
  const banners = {};
  for (const t of [0, 1]) {
    const s = t ? 1 : -1, fx = s * (hx - 0.03);
    for (const z of [-8.6, -3.6, 3.6, 8.6]) {
      K.put('timber', box(0.08, 0.08, 1.4), CC.timber, [s * (hx - 0.06), eh - 0.3, z], [0, 0, 0], 1);
      hangBanner(banners, t, [fx, eh - 0.32, z], -s * Math.PI / 2, 1.15, 2.5);
    }
    K.put('timber', box(0.1, 2.5, 1.7), CC.timber, [s * (hx - 0.03), 1.25, 0], [0, 0, 0], 1, { vary: 0.12, noise: 0.08 });
    for (const zz of [-0.55, 0, 0.55]) K.put('timber', box(0.12, 2.5, 0.04), CC.wallDark, [s * (hx - 0.05), 1.25, zz], [0, 0, 0], 1);
    for (const y of [0.5, 1.9]) K.put('iron', box(0.13, 0.08, 1.6), 0x2e2b28, [s * (hx - 0.05), y, 0], [0, 0, 0], 1);
    K.put('outer', box(0.16, 0.35, 2.3), CC.cap, [s * (hx - 0.02), 2.68, 0], [0, 0, 0], 1, { vary: 0.08 });
    for (const zz of [-1.0, 1.0]) K.put('outer', box(0.14, 2.5, 0.3), CC.cap, [s * (hx - 0.02), 1.25, zz], [0, 0, 0], 1, { vary: 0.08 });
  }
  bannerMeshes(scene, banners);
  // 가운데 성벽 · 문루 탑 (보이는 꼴 = 막이) · 가운데 성벽 위 성가퀴 (바깥 성벽과 같은 꼴 — 12/13 · 문루 탑 위는 지붕이 덮음)
  const inner = [];
  for (const b of G.blocks) {
    const h = b.kind === 'tower' ? m.gate.height : m.wall.height;
    wallBox(b, h, 'inner');
    const merlon = b.kind === 'wall';
    if (merlon) for (let t = 0.4; t < b.z1 - b.z0 - 0.3; t += 1.1) K.put('inner', box(b.x1 - b.x0 - 0.3, 0.55, 0.55), CC.wall, [(b.x0 + b.x1) / 2, h + 0.45, b.z0 + t], [0, 0, 0], 1, { vary: 0.1 });
    inner.push({ ...b, y0: 0, y1: h + (merlon ? 0.75 : 1.0) }); // 문루 탑은 맞배지붕(12/14)까지
  }
  // 문루 (문길 위 — 지붕 밑 gate.roof · 위 gate.height): 문 위 돌 · 들보 / 12/14 — 판자 같던 평지붕 → 맞배 기와지붕(용마루는 문길 쪽 · 물매는 두 편 쪽) · 문길 두 머리 쇠창살 문(올린 채 — 머리 위 2.3 m 밑으로 안 내려옴) · 문길 안 횃불
  const torches = [];
  for (const R of G.roofs) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, zc = (R.z0 + R.z1) / 2, D = d / 2 + m.gate.tower, hw = w / 2, pk = 0.95, hs = hw + 0.35;
    K.put('inner', box(w, R.y1 - R.y0, d), CC.wallDark, [(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2, zc], [0, 0, 0], 1, { uv: 'box', uvScale: 0.5, vary: 0.06 });
    for (const s of [-1, 1]) K.put('timber', box(0.22, 0.26, d + 0.3), CC.timber, [s * (w / 2 - 0.05), R.y0 + 0.1, zc], [0, 0, 0], 1, { vary: 0.1 });
    const gable = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, pk)]), { depth: 2 * D, bevelEnabled: false });
    K.put('inner', gable, CC.wall, [0, R.y1, zc - D], [0, 0, 0], 1, { uv: 'box', uvScale: 0.5, vary: 0.05 });
    const ang = Math.atan2(pk, hw), len = hs / Math.cos(ang) + 0.06;
    for (const s of [-1, 1]) K.put('roof', box(len, 0.13, 2 * D + 0.6), CC.roof, [s * hs / 2, R.y1 + pk * (1 - hs / 2 / hw) + 0.07, zc], [0, 0, -s * ang], 1, { uv: 'box', uvScale: 0.5, vary: 0.06, noise: 0.05 });
    K.put('roof', box(0.26, 0.18, 2 * D + 0.7), CC.timber, [0, R.y1 + pk + 0.1, zc], [0, 0, 0], 1, { vary: 0.08 });
    for (const s of [-1, 1]) { // 쇠창살 문 (올린 채)
      const x = s * (hw - 0.3);
      for (let z = R.z0 + 0.12; z < R.z1 - 0.05; z += 0.2) {
        K.put('iron', box(0.05, 0.5, 0.05), 0x2e2b28, [x, R.y0 - 0.2, z], [0, 0, 0], 1);
        K.put('iron', new THREE.ConeGeometry(0.035, 0.1, 4), 0x2e2b28, [x, R.y0 - 0.5, z], [Math.PI, 0, 0], 1);
      }
      K.put('iron', box(0.06, 0.06, d), 0x2e2b28, [x, R.y0 - 0.32, zc], [0, 0, 0], 1);
    }
    for (const zz of [R.z0, R.z1]) { // 문길 안 횃불 (양쪽 벽 · 가운데)
      const s = zz === R.z0 ? 1 : -1, z = zz + s * 0.09;
      K.put('iron', box(0.06, 0.22, 0.14), 0x2e2b28, [0, 1.85, zz + s * 0.06], [0, 0, 0], 1);
      K.put('timber', cyl(0.045, 0.03, 0.3), CC.timber, [0, 2.0, z], [s * 0.25, 0, 0], 1);
      torches.push([0, 2.2, z + s * 0.03]);
    }
    inner.push({ ...R, y1: R.y1 + 1.0 }); // 맞배지붕 (12/14)
  }
  for (const [x, y, z] of torches) K.put('flame', new THREE.IcosahedronGeometry(0.075, 0), 0xffa040, [x, y, z], [0, 0, 0], [1, 1.7, 1], { vary: 0.05, noise: 0 });
  // ── 둘레: 성벽 밖 먼 언덕 · 지붕 몇 (바깥은 높은 성벽에 가려 거의 안 보임) ──
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r() * 0.2, d = 150 + r() * 80;
    K.put('hill', new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), r() < 0.5 ? C.hill : C.hillFar, [Math.cos(a) * d, -2, Math.sin(a) * d], [0, r() * 6, 0], [40 + r() * 50, 16 + r() * 26, 30 + r() * 40], { vary: 0.15 });
  }
  // 안뜰 소품: 바깥 성벽 밑 나무 상자 (12/13 — 자리 · 크기 = 무대 표 props · 충돌체와 같은 상자. 전엔 그림만 무작위 자리라 몸이 지나갔다) — 몸통 · 위아래 테 · 모서리 띠
  for (const P of G.props) {
    const w = P.x1 - P.x0, d = P.z1 - P.z0, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2;
    K.put('timber', box(w, P.h, d), CC.timber, [cx, P.h / 2, cz], [0, 0, 0], 1, { uv: 'box', uvScale: 0.6, vary: 0.15 });
    for (const y of [0.06, P.h - 0.06]) K.put('timber', box(w + 0.04, 0.08, d + 0.04), CC.wallDark, [cx, y, cz], [0, 0, 0], 1, { vary: 0.1 });
    for (const sx of [-1, 1]) K.put('timber', box(0.07, P.h - 0.02, d + 0.03), CC.wallDark, [cx + sx * (w / 2 - 0.02), P.h / 2, cz], [0, 0, 0], 1, { vary: 0.1 });
  }

  const mats = {
    flag: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    outer: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, map: ashlarTex(61061) }),
    inner: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, transparent: true, opacity: 1, map: ashlarTex(61063) }),
    roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, opacity: 1, map: tileTex() }),
    timber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    iron: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.6 }),
    flame: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    hill: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
  };
  const meshes = {};
  for (const [name, mat] of Object.entries(mats)) {
    const mesh = K.mesh(name, mat, { cast: name === 'inner' || name === 'roof' || name === 'timber' || name === 'iron', receive: name !== 'hill' && name !== 'flame' });
    if (!mesh) { mat.dispose(); continue; }
    mesh.name = 'sg-court-' + name;
    scene.add(mesh);
    meshes[name] = mesh;
    for (const g of K.bins[name]) g.dispose();
  }
  // 횃불 빛무리 (덧셈 섞기 스프라이트 — 빛을 더 켜지 않음 · 폰 몫)
  const glowMap = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,190,110,.9)'); g.addColorStop(0.35, 'rgba(255,150,60,.35)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const glow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(torches.flat(), 3)), new THREE.PointsMaterial({ map: glowMap, size: 0.9, sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  glow.name = 'sg-torch-glow'; // 한 그리기 호출
  scene.add(glow);
  return {
    sunOffset: { x: 4.5, y: 13, z: 5 },
    fighterLight: { color: 0xfff1e0, rimColor: 0xd6e0e6, rim: 0.8, level: 0.35 },
    seeThrough: { meshes: [meshes.inner, meshes.roof].filter(Boolean), boxes: inner },
    excite() {},
    update() {},
  };
}
