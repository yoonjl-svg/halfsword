// ─────────────────────────────────────────────────────────────
//  검투사 한 명 = "액티브 래그돌"
//
//  몸은 관절로 이어진 강체(rigid body) 13개다. 애니메이션을 틀어주는
//  대신, 매 물리 스텝마다 "근육" 역할을 하는 힘과 회전력을 걸어서
//  서 있게 하고 걷게 하고 칼을 휘두르게 한다. 그래서 맞으면 비틀거리고
//  힘이 빠지면 인형처럼 쓰러진다. 이것이 하프 소드 느낌의 핵심이다.
//
//  좌표 약속: 몸 기준(로컬)으로 +x가 앞, +y가 위, +z가 오른쪽이다.
//  heading(라디안)은 몸이 월드에서 바라보는 방향. 항상 상대 쪽으로 천천히 돈다.
// ─────────────────────────────────────────────────────────────
import { guarded, rethrowRapier } from './rapier_guard.js'; // 11/17 Rapier 콜백 예외 드러내기
import { installBodyReads } from './body_reads.js'; // 몸 값 읽기 한 스텝 한 번 (11/21 감사 N-010 (c) · (f))
import * as THREE from 'three';
import { flowRecoveryScale } from './nagashi_recovery.js';
import { runStep, runFace, runWant } from './run.js'; // 뛰기 (11/18 사장님 · config RUN — 사람 · 11/19 셋 이상 판 AI 같은 셈)
import { cnStepTick } from './cn_step.js'; // 동방 보법 회피 편섬 (11/15 · 11/16 사장님 결정 켬)
import { STAMINA, BODY, WEAPON, VITALS, DIG_PROTO, BALANCE, SKILL, SKILL_BODY, GRIP, STEEL, RECOIL, GAIT, LEGS, AID, ARMOR, ANATOMY, ARENA, COMBAT, CLOSE, ARM, JOINTS, SECRET, AI_REACT, IB_FLOW, IB_LINK, SCHOOL_PASSIVE, UNIQUE_ASSIST, RUN, realS } from './config.js';
import { COMBAT_HOOKS } from './combat.js';
import { teamOfIndex } from './team.js'; // 편 (2:2 동시 대전 10/29)
import { BIT, GROUND_GROUPS, BODY_GROUPS, FOOT_GROUPS, WEAPON_GROUPS, HELMET_GROUPS, SELF } from './self_contact.js'; // 충돌 부류 · 제 몸 닿음 (11/20 — 자리 수 제한 없음)
import { Skill, aiFingerHeld } from './skill.js';
import { GUN, gunFiring } from './gun.js'; // 쏘는 동안 발 묶음 (fireHold — AI 권총)
import { Stamina } from './stamina.js';
import { Gait, hybridJointDefs } from './gait.js';
import { LegDrive } from './legs_vmc.js'; // 다리로만 서기 · 걷기 · 돌기 (물리 2.0 에서 지어 11/26 본판에 듦 — 받침 힘 · 걷기 밀기 · 닻을 대신함)
import { guardAt, finishAt } from './guards.js';
import { resolveSwordArt, applySwordArt } from './sword_art.js'; // 검술 풀이: 자세표·동작 라이브러리·덧씌우기·쥠·HUD 이름을 한 곳에서 (10/8 ① 구조)
import { corrStep } from './corr.js';
import { newFinish, updateFinish, FINISH, plungeBoost } from './finish.js';
import { getWeapon, MATERIALS, weaponMatOpts, DEFAULT_WEAPON, BREAK } from './weapons.js';
import { breakWeaponLook } from './weapon_looks.js';
import { drawTick, guardWinTick } from './secret_instant.js'; // 11/16 뽑기 — 칼집에 든 채 다른 칼은 SECRET.gnsDraw 초 동안 뽑음 (사람 · AI 같은 스텝)
import { obiOn, obiGrip, pelvisToWorld, attachObiSaya, syncObiSaya, syncObiEdge, notoKoiW } from './iai_obi.js'; // 帯刀 — 鞘戻し 점 · 빈 칼집 그림 (11/14 사장님 '권고대로 둘 다 진행해' — SECRET.iaiObi · iaiObiSaya)
import { attachDruidWhip } from './druid_whip.js'; // 휘는 마디 무기(드루이드의 채찍 — spec.flexible, 샛별 저장소 69ef7dac8)
import { BLOOD_RED } from './blood_palette.js'; // 피 색 (10/27 — 칼에 묻는 피: 맞은 몸의 피 색, 광기의 병마용은 흰 피)
import { spawnDebris, scatterDebris, debrisEnabled } from './debris.js'; // 흩어지는 조각: 부러진 칼날 끝과 부서진 투구·판금을 한 모듈이 띄우고 치운다
// 방어구 겉모습(찌그러짐·금): 전투 쪽이 투구·판금 내구도가 바뀔 때마다 부른다
import { decorateOutfit, polishOutfit, setHelmetWear, setPlateWear } from './outfits.js';
import { reviveOf, tryRevive, reviveTick } from './revive.js';
import { pickupTick, pickupHand, humanPickup } from './pickup.js'; // 떨어진 칼 줍기 (11/05 — config PICKUP · 11/18 사람 저절로 줍기)
import { fingerCutK } from './finger_cut.js'; // 손가락 긋기 세기 (11/06 — config SKILL.fingerCut · 기본 1 = 끔 — 몸의 힘이 들어가는 세 자리에 긋는 동안만 × arm)
import { kitOff } from './skill_kit.js'; // 플레이어 스킬트리 몫 (10/21 — 이베리아 이어 긋기 흐름 B5)
import { SchoolPassive, schoolPassiveOn } from './school_passive.js'; // 유파 패시브 넷 (10/21 — 이탈리아 · 일본 · 독일 · 동방, config SCHOOL_PASSIVE)
import { fighterWetlandMoveScale } from './wetland_ground.js';
import { closeStartD, closeHoldT, bargeHeld, closeLog, holdPushBack } from './close_hold.js'; // 밀치기 시작 거리 1.0 m · 최소 유지 · 맞밀기 (11/14 사장님 — config CLOSE.startD · holdMin)
import { ringCheck, ringStep } from './de_dirty.js'; // 독일 칼 씨름 1] (11/14 — config DE_DIRTY · 기본 켬)
import { bwTick } from './burst_whiff.js'; // 뒤 박차기 헛침 경직 (11/19 — 굳음 시간 · config BURST_WHIFF)

const KNEEL_T = realS(1.1); // 넘어졌다 일어날 때 무릎 꿇은 채 기다림 (실제 초 — 표준 시간 10/25 · 곁눈 베기 꿇음은 UNIQUE_ASSIST.buckle.kneel)
// 롱소드의 칼날 축(비트는 축) 관성 실측값 (칼자루+폼멜+코등이+칼날 합, kg·m²). fighter.js
// 생성자의 twistScale 계산 기준 (weapons.js의 롱소드 spec과 같은 수치가 나와야 한다).
const TWIST_I_BASE = 0.0010137;
// 충돌 그룹 (11/20 — 한 판 넷 제한 걷음 · src/self_contact.js): 싸움꾼마다 비트를 두지 않고 부류 다섯(땅 · 몸 · 칼 · 발 · 날아간 투구)만.
//  자기 몸과 자기 칼끼리는 물리 걸이가 버린다(combat.js filterContactPair → pairAllowed) — 남는 것은 제 칼 ↔ 제 몸통 · 제 칼팔 ↔ 제 몸통 (colliderInfo.self).
//  같은 편도 적과 똑같이 부딪히고 벤다 (사장님 10/29 22:3x '같은 편도 공격할 수 있어야 해. 적과 아군 사이의 물리를 평등하게') — 1:1 · 2:2 의 접촉은 예전 비트와 같다 (관문 바이트 같음)
const TORSO_PARTS = new Set(['pelvis', 'abdomen', 'chest', 'thighF', 'thighB']);
const ARM_JOINT = new Set(['uarmS', 'farmS', 'uarmO', 'farmO']); // 두 팔 관절 (armsPlaced — 대본이 놓는 팔)
// ── 팔·다리 절단 (COMBAT.limbSever, 설계 docs/strike/limb_sever_design_2026-10-07.md §2) ──
//  베인 부위 → 뗄 수 있는 관절 후보. 'own' = 그 부위 자신의 관절(앵커2 가 부위 틀), 'child' = 아래 부위의 관절(앵커1 이 부위 틀).
//  팔꿈치 = farm*의 관절, 어깨 = uarm*의 관절, 무릎 = shin*의 관절, 엉덩이 = thigh*의 관절. 손목·발목은 안 한다(몸체가 손·발을 따로 안 가짐).
const LIMB_SEVER_JOINTS = {
  farmS: [['farmS', 'own', 'elbow']], farmO: [['farmO', 'own', 'elbow']],
  uarmS: [['farmS', 'child', 'elbow'], ['uarmS', 'own', 'shoulder']], uarmO: [['farmO', 'child', 'elbow'], ['uarmO', 'own', 'shoulder']],
  shinF: [['shinF', 'own', 'knee']], shinB: [['shinB', 'own', 'knee']],
  thighF: [['shinF', 'child', 'knee'], ['thighF', 'own', 'hip']], thighB: [['shinB', 'child', 'knee'], ['thighB', 'own', 'hip']],
};
/** count 모드의 수집함: 통과 베기가 팔다리 관절 근처에 닿을 때마다 한 줄 (자르지 않는다). 측정 도구 tools/sim/limb_sever_count.mjs 가 읽는다 */
export const LIMB_SEVER_COUNT = { events: [] };
// ── 몸 규칙 (병마용 — 샛별 저장소 901b1f39 와 같은 꼴, 사장님 결정 10/14 '샛별 그대로' · docs/import/chanda_terra_port_2026-10-14.md §3) ──
//  인물 시트 physiology 가 이 위에 덮인다. 없으면 이 값 그대로(사람) — 아래 갈래는 모두 이 값을 보고, 사람은 예전 길을 한 줄도 다르게 돌지 않는다.
//   body: 'human' | 'clay' — 겉모습·소리 갈래 표식(흙 알갱이·잔금·마른 타격음·흙 단면·부서지는 소리 — main.js · effects.js · decap_fx.js · limb_fx.js · sound.js)
//   bleeds: false 면 출혈 0 · 혈액 1 고정 · deathRequiresHeadDetachment: true 면 목 관절이 떨어지기 전에는 죽지 않는다(die 거부 — 부활보다 먼저 본다)
//   blood: 'white' 면 피 겉모습만 흰 피(blood_palette.js — 광기의 병마용, 사장님 10/27 23:2x). 없으면 붉은 피 — 몸 규칙(출혈 · 죽음)과는 상관없다
export const HUMAN_BODY = Object.freeze({ body: 'human', bleeds: true, deathRequiresHeadDetachment: false });
// 상처 부위 → 팔다리 기능 칸 · 심각도당 잃는 몫 (applyWound — 판 사이 이어받기 src/saengsa_match.js 도 같은 셈을 읽는다)
export const WOUND_LIMB = Object.freeze({ uarmS: 'armS', farmS: 'armS', uarmO: 'armO', farmO: 'armO', thighF: 'legF', shinF: 'legF', footF: 'legF', thighB: 'legB', shinB: 'legB', footB: 'legB' });
export const LIMB_LOSS = 0.7;
export { GROUND_GROUPS }; // 땅 · 벽 · 장애물 그룹 (src/self_contact.js — main.js · 시뮬 도구가 여기서 읽는다)

// ─────────────────────────────────────────────────────────────
//  몸 설계: 사람 인체 측정 자료(Winter, "Biomechanics and Motor Control of Human Movement")의
//  부위별 질량 비율·길이 비율로 키 1.75m, 몸무게 75kg인 사람을 만든다.
//  좌표: 앞(+x)을 보고 선 자세 기준. s = 칼 든 팔 쪽 z 부호(+1 = 오른손).
//   관절 높이: 발목 0.08, 무릎 0.50, 엉덩이 0.93, 허리 1.06, 등 1.20, 어깨 1.43, 목 1.50
// ─────────────────────────────────────────────────────────────
function partDefs(s) {
  return [
    // 몸통 (몸무게의 약 50%): 골반·배·가슴 세 덩어리로 나눠 허리가 휘고 비틀린다
    { name: 'pelvis', kind: 'pelvis', shape: ['box', 0.1, 0.085, 0.16], pos: [0, 0.97, 0], mass: 10.7 },
    { name: 'abdomen', kind: 'abdomen', shape: ['box', 0.1, 0.07, 0.15], pos: [0, 1.13, 0], mass: 10.4 },
    { name: 'chest', kind: 'chest', shape: ['box', 0.11, 0.13, 0.18], pos: [0, 1.33, 0], mass: 16.2 },
    { name: 'head', kind: 'head', shape: ['ball', 0.1], pos: [0, 1.62, 0], mass: 6.1 },
    // 팔: 위팔 2.8%, 아래팔+손 2.2%
    // 칼 든 팔은 "앞으로 뻗은 자세"를 관절의 기준(0°)으로 만든다. 칼을 쓰는 범위(겨누기~머리 위~아래)가
    // 기준에서 ±90° 안에 들어와야 물리 엔진의 관절 계산이 정확하다.
    // 몸체 좌표축은 가슴과 나란하게 두고(엔진의 0° = 이 자세), 뼈 모양만 앞(+x)으로 눕힌다(alongX).
    { name: 'uarmS', kind: 'arm', shape: ['capsule', 0.105, 0.045], pos: [0.15, 1.43, s * 0.2], alongX: true, mass: 2.1 },
    { name: 'farmS', kind: 'arm', shape: ['capsule', 0.095, 0.04], pos: [0.435, 1.43, s * 0.2], alongX: true, mass: 1.65 },
    { name: 'uarmO', kind: 'arm', shape: ['capsule', 0.105, 0.045], pos: [0, 1.28, -s * 0.2], mass: 2.1 },
    { name: 'farmO', kind: 'arm', shape: ['capsule', 0.095, 0.04], pos: [0, 0.99, -s * 0.2], mass: 1.65 },
    // 다리: 허벅지 10%, 정강이 4.65%, 발 1.45%
    { name: 'thighF', kind: 'leg', shape: ['capsule', 0.15, 0.065], pos: [0, 0.715, s * 0.095], mass: 7.5 },
    { name: 'shinF', kind: 'leg', shape: ['capsule', 0.16, 0.05], pos: [0, 0.29, s * 0.095], mass: 3.5 },
    { name: 'footF', kind: 'leg', shape: ['box', 0.12, 0.035, 0.05], pos: [0.05, 0.045, s * 0.095], mass: 1.1, foot: true },
    { name: 'thighB', kind: 'leg', shape: ['capsule', 0.15, 0.065], pos: [0, 0.715, -s * 0.095], mass: 7.5 },
    { name: 'shinB', kind: 'leg', shape: ['capsule', 0.16, 0.05], pos: [0, 0.29, -s * 0.095], mass: 3.5 },
    { name: 'footB', kind: 'leg', shape: ['box', 0.12, 0.035, 0.05], pos: [0.05, 0.045, -s * 0.095], mass: 1.1, foot: true },
  ];
}

// ─────────────────────────────────────────────────────────────
//  관절 = 뼈 연결 + 근육
//   ball  : 공 관절(엉덩이·어깨·척추·목) — 세 방향으로 돌지만 각도 제한이 있다
//   hinge : 경첩 관절(무릎·팔꿈치·발목) — 한 방향으로만 접힌다
//   k: 근육 강도(N·m/rad), d: 감쇠(N·m·s/rad), max: 낼 수 있는 최대 회전력(N·m)
//   (물리 엔진 모터가 실제로 내는 값 그대로다. 예전엔 엔진이 각도를 절반으로 잰다고 잘못 알고
//    코드에서 2배를 곱했는데, 실험해 보니 온각도로 잰다. 그래서 표의 숫자를 실제 작동값으로 바꿨다.)
//   lim: 각도 제한(라디안). 회전축 x = 옆으로 벌리기, y = 비틀기, z = 앞뒤로 굽히기(+ 앞)
//        (척추·목은 z가 + 일 때 뒤로 젖혀진다)
// ─────────────────────────────────────────────────────────────
function jointDefs(s) {
  return [
    { p: 'pelvis', c: 'abdomen', at: [0, 1.06, 0], type: 'ball', k: 1800, d: 180, max: 500, lim: { x: [-0.35, 0.35], y: [-0.5, 0.5], z: [-0.7, 0.3] } },
    { p: 'abdomen', c: 'chest', at: [0, 1.2, 0], type: 'ball', k: 1600, d: 160, max: 440, lim: { x: [-0.3, 0.3], y: [-0.6, 0.6], z: [-0.5, 0.25] } },
    { p: 'chest', c: 'head', at: [0, 1.5, 0], type: 'ball', k: 280, d: 16, max: 80, lim: { x: [-0.5, 0.5], y: [-1.0, 1.0], z: [-0.7, 0.5] } },
    // 칼 든 어깨: 뼈가 x축을 따라 누워 있어서 x = 팔 비틀기, y = 좌우로 휘두르기, z = 위아래
    //  (칼 든 어깨는 머리 위~등 뒤까지 크게 돌아서, 엔진 모터 대신 직접 계산한 근육 힘을 쓴다: manual)
    { p: 'chest', c: 'uarmS', at: [0, 1.43, s * 0.2], type: 'ball', manual: true, k: 320, d: 26, max: 80 }, // 사람 어깨 굽힘 힘 69~90N·m
    // 칼 든 팔꿈치: 팔이 앞으로 뻗은 자세 기준이라 어깨에서 위팔 길이(0.3m)만큼 앞. 칼 무게가 실려 감쇠를 넉넉히
    { p: 'uarmS', c: 'farmS', at: [0.3, 1.43, s * 0.2], type: 'hinge', k: 400, d: 38, max: 80, lim: [0, 2.5] }, // 사람 팔꿈치 굽힘 힘 50~75N·m
    { p: 'chest', c: 'uarmO', at: [0, 1.43, -s * 0.2], type: 'ball', k: 400, d: 36, max: 140, lim: { x: [-2.4, 2.4], y: [-1.5, 1.5], z: [-1.0, 2.9] } },
    { p: 'uarmO', c: 'farmO', at: [0, 1.13, -s * 0.2], type: 'hinge', k: 240, d: 20, max: 100, lim: [0, 2.5] },
    { p: 'pelvis', c: 'thighF', at: [0, 0.93, s * 0.095], type: 'ball', k: 1800, d: 160, max: 200, lim: { x: [-0.6, 0.6], y: [-0.6, 0.6], z: [-0.5, 2.0] } },
    { p: 'thighF', c: 'shinF', at: [0, 0.5, s * 0.095], type: 'hinge', k: 1600, d: 100, max: 250, lim: [-2.5, 0.02] },
    { p: 'shinF', c: 'footF', at: [0, 0.08, s * 0.095], type: 'hinge', k: 700, d: 24, max: 180, lim: [-0.6, 0.8] },
    { p: 'pelvis', c: 'thighB', at: [0, 0.93, -s * 0.095], type: 'ball', k: 1800, d: 160, max: 200, lim: { x: [-0.6, 0.6], y: [-0.6, 0.6], z: [-0.5, 2.0] } },
    { p: 'thighB', c: 'shinB', at: [0, 0.5, -s * 0.095], type: 'hinge', k: 1600, d: 100, max: 250, lim: [-2.5, 0.02] },
    { p: 'shinB', c: 'footB', at: [0, 0.08, -s * 0.095], type: 'hinge', k: 700, d: 24, max: 180, lim: [-0.6, 0.8] },
  ];
}

// ─────────────────────────────────────────────────────────────
//  사람 관절 범위 (사장님 9/30 23:40 "관절 한도·자기 몸 충돌 켬"). 튜닝 값이 아니라 물리 범위다
//  — 확인표 '사장님 확인 전 (해부학 범위)'. 출처: docs/motion/human_envelope_2026-09-30.md 표 1 (tools/motion/human_envelope.json
//  literature·bySize.large), 아래팔 돌림만 봉투에 칸이 없어 문헌: AAOS, "Joint Motion: Method of Measuring and Recording" (1965) —
//  엎침 80°·뒤침 80° (Norkin & White, "Measurement of Joint Motion" 도 같은 값).
//  엔진(Rapier) 공 관절 한도는 축마다 상대 회전 쿼터니언 성분(sin(θ/2))에 걸리고 기준(0)이 몸체 틀끼리 같은 자세라, 섞인 회전에선
//  근사다(탐침: 칼 어깨를 축 한도로 옮기면 억지로 민 표본의 27~34 % 가 면 범위 밖). 그래서 칼 어깨 면과 손목 원뿔은 밧줄(rope = 두 점
//  사이 최대 거리)로 각을 정확히 막는다: 관절 자리 W 에서 방향 u 로 L 인 점과 방향 n 으로 K 인 점 사이 거리 ≤ √(L²+K²−2LK·cosα)
//  ⟺ u 와 n 사이 각 ≤ α. K ≫ L 로 두면 거리가 한계 근처에서 가장 빨리 변해 엔진의 mm 위치 오차가 작은 각 오차가 된다(기하, 각은 L·K 와 무관).
// ─────────────────────────────────────────────────────────────
const HD = Math.PI / 180;
export const HUMAN = {
  // 척추 비틀림(어깨선 − 엉덩이선) °, + = 칼 든 어깨가 뒤로. 한쪽 45 대칭 (10/1 동작 PM 교정, docs/motion/corr_v2_shoulder_note_2026-10-01.md
  //  origin/…/pm-motion-research 922058d: 문헌 AAOS 가슴허리 돌림 한쪽 약 45, 왼쪽 벌 클립 −41°. 예전 −29~46 은 오른쪽 클립만 잰 값)
  spineTwist: [-45, 45],
  shoulderPlane: [-45, 130], // 칼 어깨 들림 면 °: 수평 벌림 약 45 · 수평 모음(몸 앞 가로지름) 약 130 (봉투 문헌 칸, AAOS)
  shoulderElev: 180, // 칼 어깨 들림 ° (굽힘·벌림 180, AAOS)
  shoulderExt: 60, // 칼 어깨 폄(뒤로) ° (AAOS)
  elbow: 150, // 칼 팔꿈치 굽힘 ° (AAOS 150, 봉투 문헌 칸)
  gripFlex: 163, // 아래팔-칼 각 ° 최대: 봉투 손목 칸 클립 크게 최대 163 (135~160 부터 무리), 설계 측정 줄 '> 163'
  forearmRoll: 80, // 아래팔 엎침·뒤침 ° (AAOS 80 · 80)
  ulnarDev: 30, // 손목 척측(새끼 쪽) 편위 ° (AAOS 30 — docs/motion/grip_rules_2026-10-02.md ③). JOINTS.elbowSwivel · JOINTS.wristGuard 가 읽는다 [사장님 확인 전]
  wristThumb: 135, // 손 면 안 엄지 쪽 끝 ° (칼이 아래팔 줄에서 엄지 쪽으로 — 봉투 손목 칸 '135 ~ 160 부터 무리'의 아래 끝 · 어깨 메기). JOINTS.wristGuard 만 읽는다 [사장님 확인 전]
};
/**
 * 관절 표를 사람 범위로 (몸이 만들어질 때 한 번)
 *  - 척추 비틀림(축 한도 y): HUMAN.spineTwist ±45° 를 오늘 복부 0.5 : 가슴 0.6 비율로 나눈다. 엔진 y 가 + 면 칼 든 어깨가 앞으로 → 봉투 + (뒤로) 는 엔진 −
 *  - 칼 팔꿈치(경첩): 0~150°
 *  - 칼 어깨 면은 밧줄 (Fighter.shoulderOn), 손목 원뿔은 밧줄 (Fighter.gripConeOn)
 */
export function humanJointDefs(defs, s) {
  const [tw0, tw1] = HUMAN.spineTwist;
  const share = { abdomen: 0.5 / 1.1, chest: 0.6 / 1.1 }; // 오늘 척추 한도 0.5 : 0.6 (jointDefs) 의 비율
  const sideLim = (a, b) => (s > 0 ? [a * HD, b * HD] : [-b * HD, -a * HD]);
  for (const jd of defs) {
    if (jd.c === 'abdomen' || jd.c === 'chest') jd.lim = { ...jd.lim, y: sideLim(-tw1 * share[jd.c], -tw0 * share[jd.c]) };
    if (jd.c === 'farmS') jd.lim = [0, HUMAN.elbow * HD];
  }
  return defs;
}
// ─────────────────────────────────────────────────────────────
//  칼 팔 관절 가동 범위 교정 (config JOINTS — 10/9 'anat' 묶음 늘 켬 · docs/motion/joint_range_2026-10-09.md): ⓑ 범위 끝 되돌림(anatSoft) · 플레이어 칼만 ⓒ 손 목표 자르기 · 위팔 비틀기 서보 JOINTS.twistK
// ─────────────────────────────────────────────────────────────
/** ⓒ 손 목표 자르기: armIK·armU 가 손 목표 거리를 자르는 위 끝 (m). 플레이어 칼만 playerReachFrac 로 (AI 는 원래 거의 안 뻗고, 걸면 레이피어 승률 −14 — 기록 §7·§8) · 아니면 위팔 + 아래팔 − 여유
 *  player: 사람 손가락이 모는 칼인가 (playerArm) */
function ikReach(a, b, player = false) {
  if (player) return Math.min(a + b - IK_MARGIN, (a + b) * JOINTS.playerReachFrac);
  return a + b - IK_MARGIN;
}
/** 사람 손가락이 모는 칼인가: skill.autoGuard 는 플레이어만 true (main.js newRound · 시뮬 입력 길 corr_lib inputPump). skill.corr 로 가르면
 *  corr_s0 (모든 파이터 corr old/v2 바꿔 끼움)의 '설정 0 동일'이 깨져서 쓰지 않는다 */
const playerArm = (f) => f.skill?.autoGuard === true;
/** 칼 팔의 몸 규칙을 받는 몸 (11/19 보정 v2 묶음 A4 · A5 · A6 — 사람 손가락 칼 · AI 같게): 손 목표 자르기 ikReach · 날 미리 돌리기 inputEdgeLead · 두손 칼 빈팔 닿는 곳 twoHandReach. 시뮬 대본 몸은 그대로 */
const bodyArm = (f) => playerArm(f) || !!f.aiControlled;
/** 칼 손을 쥐고 모는 중인가 (11/19 보정 v2 묶음 — 닿음 신호): 사람 = 손가락이 쥠(handHeld · inputActive) · AI = 공격 · 비기 · 막기 꼴(skill.js aiFingerHeld) · 시뮬 대본 몸 = 늘 (전 AI 도 늘) */
const armHeld = (f) => (playerArm(f) ? !!(f.handHeld || f.inputActive) : f.aiCtl ? aiFingerHeld(f) : true);
const _pe0 = new THREE.Vector3(), _pe1 = new THREE.Vector3(); // inputEdgeLead scratch
/**
 * armIK 의 위팔 방향 u (가슴 틀): 손 목표 T(가슴 틀)·어깨 S 에서 armIK 와 같은 식 (같은 IK_POLE·IK_DMIN·IK_MARGIN·ARM 길이). out 에 쓴다.
 *  보정 v2 순서 결합(Fighter.corrTrunkTurn)이 '이 가슴 yaw 면 칼 어깨가 어디를 향하나'를 몸을 움직이지 않고 묻는 데 쓴다
 */
function armU(T, S, side, out, player = false) {
  const a = ARM.upper;
  const b = ARM.fore;
  const D = _au1.copy(T).sub(S);
  const d = THREE.MathUtils.clamp(D.length(), IK_DMIN, ikReach(a, b, player));
  const Dn = D.normalize();
  return ikUpper(Dn, ikPoleDir(Dn, side, _au2), ikAlpha(a, b, d), out);
}
/** armIK 의 기본 팔꿈치 겨냥 (가슴 틀 단위): 극 IK_POLE 을 어깨 → 손 방향 Dn 에 수직으로 · 극 축 위면 아래. out 에 쓴다 — armIK · armU · drawFit 가 이 한 곳을 쓴다 */
function ikPoleDir(Dn, side, out) {
  out.set(IK_POLE[0], IK_POLE[1], side * IK_POLE[2]).normalize();
  out.addScaledVector(Dn, -out.dot(Dn));
  if (out.lengthSq() < 1e-6) out.set(0, -1, 0);
  return out.normalize();
}
/** 어깨 → 손 줄과 위팔 사이 각 (코사인 법칙 · 위팔 a · 아래팔 b · 거리 d) — armIK · armU · drawFit 한 곳 */
function ikAlpha(a, b, d) {
  return Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
}
/** 위팔 방향 = Dn 을 팔꿈치 겨냥 pDir 쪽으로 alpha 만큼 — armIK · armU · drawFit 한 곳 */
function ikUpper(Dn, pDir, alpha, out) {
  return out.copy(Dn).multiplyScalar(Math.cos(alpha)).addScaledVector(pDir, Math.sin(alpha));
}
/** 아래팔이 접히는 쪽 (위팔 u 에 수직 · 정규화 앞): 팔꿈치 → 손을 u 에 수직으로 — armIK(yA) · drawFit 한 곳. 0 에 가까울 때 처리는 부르는 쪽 */
function ikElbowY(u, Dn, d, a, out) {
  out.copy(Dn).multiplyScalar(d).addScaledVector(u, -a);
  return out.addScaledVector(u, -out.dot(u));
}
/** ① 날것의 매핑 (몸 틀, 가슴 원점): 패드 (x, y) → 손 (깊이, 0.1 + y, 0.1 + x), 가운데로 모을수록 앞으로 뻗는다. driveSword·corrScale·padHand 가 같은 식을 읽는다 */
function rawHand(x, y, out) {
  const R = WEAPON.reach;
  const depth = 0.12 + 0.5 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (R * R)));
  return out.set(depth, 0.1 + y, 0.1 + x);
}
// 밧줄 기하: 관절 자리에서 몸 쪽 방향으로 L = 1 m, 다른 쪽 방향으로 K = 10 m 인 가상의 두 점 (각은 L·K 와 무관, 위 머리말)
const ROPE_L = 1;
const ROPE_K = 10;
// armIK 의 팔꿈치 겨냥(pole, 가슴 틀 (뒤, 아래, 바깥 × side) 방향)과 거리 자르기 (m): armIK 와 보정 v2 순서 결합(corrTrunkTurn)이 같은 값을 읽는다
const IK_POLE = [-0.25, -1, 0.5];
const IK_DMIN = 0.08;
const DRAW_FIT_DX = 0.01; // drawFit 이 당김 길을 풀어 보는 간격 (m — 셈 촘촘함 · 몸 값 아님)
const IK_MARGIN = ARM.slack; // 펴짐 여유 0.005 m (config ARM.slack — finish.js 닿는 공·근접 밀치기 armFull 과 한 값)
// 보정 v2 순서 결합의 이분법 횟수: 괄호 [0, δ*] 를 2⁻¹⁶ 로 (δ* ≤ π 면 0.003° 아래). 풀이 해상도일 뿐 크기·빠르기를 정하지 않는다 (기하)
const TURN_BISECT = 16;
// 보정 v2 몸 돌림의 골반 몫 (updateBodyPose v2 가지의 s·0.5·turn = 옛 가지 620 의 골반 몫 0.5, 이름만 붙인 재사용)
const PELVIS_SHARE = 0.5;
// 손이 있는 쪽으로 몸을 트는 계수 (rad / 패드 m): applyPose 의 −aim.x·0.35, 보정 v2 updateBodyPose 의 −aimRaw.x·0.35 와 같은 수 (이름만 붙인 재사용)
const BODY_TURN = 0.35;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const HELD_MOVE = Object.freeze({ x: 0, y: 0 }); // 발이 묶인 동안 읽는 조종 입력 (feetHeld)
const HOLD_MOVE = { x: 0, y: 0 }; // 독일 간격 잡기 동안 읽는 조종 입력 — 옆 몫만(앞 몫 0, gait.js holdTick · driveBalance)
const Z_AXIS = new THREE.Vector3(0, 0, 1);

const toV = (v) => _v3.set(v.x, v.y, v.z);
const RIGHT_LOCAL = new THREE.Vector3(0, 0, 1);
const _cvFace = new THREE.Vector3(); // 막기 자리 몸꼴 칼 면 (driveSword — 10/12 왕관)
const rot = (b, out) => {
  const r = b.rotation();
  return out.set(r.x, r.y, r.z, r.w);
};
const angvel = (b, out) => {
  const v = b.angvel();
  return out.set(v.x, v.y, v.z);
};
const vecArg = (v) => ({ x: v.x, y: v.y, z: v.z });

/**
 * 근육의 힘-속도 관계 (Hill): 빨리 줄어들수록(당기는 방향으로 빨리 움직일수록) 낼 수 있는 힘이 준다.
 *  v = 힘을 내는 방향으로 움직이는 각속도 (음수 = 버티며 늘어남 → 오히려 조금 더 버틴다)
 *  vmax에서 힘은 0. a는 곡선의 휨 정도(사람 근육 약 0.25). ecc = 버틸 때 최대 배율
 */
function hill(v, vmax, a = 0.25, ecc = 1.4) {
  const r = v / vmax;
  if (r >= 1) return 0;
  if (r >= 0) return (1 - r) / (1 + r / a);
  const e = Math.min(1, -r / 0.3);
  return 1 + (ecc - 1) * (1 - (1 - e) * (1 - e));
}

/**
 * 손 목표(몸 앞 평면의 좌우 x, 위아래 y) → 칼끝 방향 (몸 기준: x 앞, y 위, z 칼 든 쪽)
 */
/**
 * 한손 칼끝 접기 (10/10 사장님 '칼끝 계속 이상하더라' — docs/motion/onehand_tip_2026-10-10.md, 확인표 523): 한손 칼은 손을 옆으로 뺄수록(|az| 26 → 46°)
 *  칼끝이 상대를 겨누지도, 분명히 위·아래도 아닌 '옆으로 누운' 자리(가슴 높이 옆 패드: 올림 −4° · 방위 46°)에 머문다 — 칼을 깃대처럼 옆으로 내민 꼴.
 *  그 자리에서 올림각을 위(JOINTS.oneTipUp) 또는 아래(oneTipDown)로 접는다: 가르는 선은 올림 oneTipFold (그 위면 위로, 아래면 아래로, 사이 ±5° 는 섞음).
 *  상대를 겨누는 가운데(|az| < 26°)와 이미 분명히 위·아래인 자리는 그대로다
 */
function oneTipLift(el, az) {
  const a = THREE.MathUtils.smoothstep(Math.abs(az), JOINTS.oneTipAz[0] * D2R_F, JOINTS.oneTipAz[1] * D2R_F);
  if (a <= 0) return el;
  const f = JOINTS.oneTipFold * D2R_F;
  const c = THREE.MathUtils.smoothstep(el, f - 5 * D2R_F, f + 5 * D2R_F);
  const up = Math.max(el, JOINTS.oneTipUp * D2R_F), dn = Math.min(el, JOINTS.oneTipDown * D2R_F);
  return el + a * (c * (up - el) + (1 - c) * (dn - el));
}
const D2R_F = Math.PI / 180;
function guardDir(x, y, oneHand = false) {
  // 들어 올릴수록 칼이 선다: 가슴 높이(0.1) 수평, 머리 위(0.6)에서 약 95°(살짝 뒤로)
  let el = y <= 0.1 ? Math.max(-0.6, (y - 0.1) * 1.1) : Math.min(1.75, ((y - 0.1) / 0.5) * 1.65);
  // 옆으로 뺄수록 칼이 그쪽으로 눕는다 (칼 든 쪽은 더 크게 뺄 수 있다)
  const az = THREE.MathUtils.clamp((x - 0.05) * 1.7, -1.1, 1.3);
  if (oneHand) el = oneTipLift(el, az);
  const c = Math.cos(el);
  return [c * Math.cos(az), Math.sin(el), c * Math.sin(az)];
}

/**
 * 보정 v2 날것 매핑 배수 (corrScale c — padHand · driveSword 의 한 식): 손 = S + k · (날것 − S).
 *  패드 끝 뻗음 (11/12 사장님 '셋 다 진행해.' · docs/strike/arm_reach_audit_2026-11-12.md): 한손 칼(guardPose.oneHand)만,
 *  쉼 자리 반지름(|SKILL.homeGuard|) → 패드 반지름(WEAPON.reach) 사이에서 배수를 '그 방향 날것 손이 팔 길이에 닿는 배수' 쪽으로 smoothstep 만큼 섞는다 —
 *  쉼 자리 안쪽(쉼 · 찌르기 가운데)은 그대로, 패드 끝은 팔이 다 펴짐(팔 IK 가 사람 칼 몫 0.975 로 자름). 배수가 이미 더 크면 그대로 (줄이지 않음)
 */
function corrMap(f, out, c, x, y) {
  let k = c.k;
  if (f.guardPose?.oneHand) {
    const R = WEAPON.reach;
    const w = THREE.MathUtils.smoothstep(Math.hypot(x, y), Math.hypot(SKILL.homeGuard[0], SKILL.homeGuard[1]), R);
    if (w > 0) {
      const kFull = (ARM.upper + ARM.fore) / Math.max(1e-6, out.distanceTo(c.S));
      if (kFull > k) k += (kFull - k) * w;
    }
  }
  return out.sub(c.S).multiplyScalar(k).add(c.S);
}
const _thq = new THREE.Quaternion(), _thy = new THREE.Quaternion(), _thS = new THREE.Vector3(), _thD = new THREE.Vector3(), _thP = new THREE.Vector3();
/**
 * 두손 칼 손 목표를 빈팔이 칼자루 끝을 쥘 수 있는 곳으로 (11/12 두손 칼 빈팔 닿는 곳 — driveSword 머리말). hand = 몸 틀(헤딩 yaw · 가슴 원점) 손 목표 · off = 패드.
 *  칼자루 끝 앞 바닥 (11/12 둘째 SKILL.armClear.front — 사장님 11/12 '남은 팔 엇갈림 고치고 ai에도 넣어' · docs/strike/arm_clear2_2026-11-12.md §2): 두 팔 엇갈림 막기를 켠 몸은
 *   칼자루 끝(빈손 쥠 자리)을 가슴 틀 앞 front m 밖으로도 — 빈팔 길이 공과 그 앞 반공간이 겹친 곳의 가장 가까운 점으로(빈손 아래팔이 가슴 · 칼 어깨 앞을 지나게).
 *   대검 오른쪽(칼자루 끝이 칼 어깨 바로 앞 — 빈 아래팔이 칼 위팔 뿌리를 뚫음) · 일본 두손 왼쪽(손 목표가 몸 쪽이라 칼자루 끝이 가슴 안 — 몸이 목표를 못 따라감)이 이 몫.
 *   사람 손가락 칼 · AI 같은 길 (11/19 보정 v2 묶음 A6 — 전 AI 는 aiOnly: 빈팔 닿는 곳 A 없이 앞 바닥만)
 */
function twoHandReach(f, hand, off) {
  const ch = f.bodies.chest;
  rot(ch, _thq);
  _thq.premultiply(_thy.copy(f.yaw).invert()); // 가슴 돌림을 헤딩 틀로
  const So = _thS.set(ARM.shoulder[0], ARM.shoulder[1], -f.side * ARM.shoulder[2]).applyQuaternion(_thq); // 빈 어깨 (offArmIK 의 S)
  const d = _thD.set(...guardDir(off.x, off.y, false));
  const P = _thP.copy(hand).addScaledVector(d, f.weaponCfg.gripAlong ?? GRIP.along).sub(So); // 빈 어깨 → 칼자루 끝
  const L = P.length();
  const R = 0.3 + 0.275 - 0.005; // offArmIK 의 a + b − 여유 (같은 수)
  // 앞 바닥은 두 팔 엇갈림 막기를 받는 동안만 (armClearOn — 비기 · 고유 공격 · 대본 손 동안은 전 판 A 그대로: 그 길은 전 판 팔 위에서 맞춘 값 · 메기 B4 칼 ↔ 머리 등).
  //  사람은 손가락이 손을 쥔 동안만 (① 과 같은 규칙 — 손을 뗀 쉼 자세는 전 판 그대로): 떼면 칼 팔꿈치 돌림 빠르기(JOINTS.swivelTau)로 풀어 쉼 자세로 (손 목표가 튀지 않게) · AI 는 늘.
  //  쥐면 armClear.frontIn 초로 들임 (11/13 — 사장님 11/13 '새로 생긴 이상한 모양 고쳐' · docs/strike/arm_odd_2026-11-13.md): 쉼 자세 칼자루 끝이 앞 바닥 안쪽인 칼(대검 · 일본 두손 · 참치)은 쥐는 순간 손 목표가 한 스텝에 3 ~ 14 cm 앞으로 튀었고,
  //   빠르게 긋기는 그 순간이 긋기 시작과 겹쳐 무거운 칼이 더 늦게 따라옴 — 뒤랑달 우하 거꾸로 쥠 · 츠바이핸더 · 티소나 우하 손목 범위 밖 · 플랑베르주 왼쪽 위팔 돌림 끝(기록 §1).
  //   0 = 곧장(11/12 둘째 판). 들이는 동안(쥔 뒤 0.1 ~ 0.3 s) 덜 켜진 몫으로 빠르게 대검 왼위 엇갈림 몫이 12 ~ 13 → 14 ~ 17 %(칸 수 7 그대로) · 0.15 s 넘게 들이면
  //   플랑베르주 왼쪽이 다시 걸리고 0.2 s 는 엇갈림 8 칸(둘째 기록 §2 · 이 기록 §2)
  const X0 = armClearOn(f) ? SKILL.armClear.front ?? 0 : 0;
  if (X0 > 0) {
    const tau = JOINTS.swivelTau;
    const dt = f.lastDt || 1 / 120;
    const held = armHeld(f);
    const tin = bodyArm(f) ? SKILL.armClear.frontIn ?? 0 : 0; // 쥐면 frontIn 초로 들임 (11/19 AI 도 — 닿음 신호로 켜고 끄니 · 시뮬 대본 몸은 늘 곧장)
    const w0 = f.frontW ?? 0;
    f.frontW = held ? (tin > 0 ? 1 - (1 - w0) * Math.exp(-dt / tin) : 1) : w0 * (tau > 0 ? Math.exp(-dt / tau) : 0);
  } else f.frontW = 0;
  if (X0 > 0 && f.frontW > 1e-4) {
    // 칼자루 끝 앞 바닥 (위 머리말): 가슴 틀에서 공(빈 어깨 · R) ∩ {앞 ≥ X0} 의 가장 가까운 점 · 섞음 frontW 로 공만의 점(아래 전 판 줄과 같은 점)과 섞음 (둘 다 공 안 — 섞어도 공 안)
    const pc = _thE.copy(P).add(So).applyQuaternion(_thy.copy(_thq).invert()); // 칼자루 끝 (가슴 틀 · 가슴 원점)
    const sc = _thF.set(ARM.shoulder[0], ARM.shoulder[1], -f.side * ARM.shoulder[2]);
    const q = projBallFront(pc, sc, R, X0, _thG);
    if (f.frontW < 1) {
      const qa = pc.distanceTo(sc) > R ? _thH.copy(pc).sub(sc).setLength(R).add(sc) : _thH.copy(pc); // A 만의 점
      q.sub(qa).multiplyScalar(f.frontW).add(qa);
    }
    f.thReach = q.distanceToSquared(pc) > 1e-10;
    if (f.thReach) hand.add(q.sub(pc).applyQuaternion(_thq));
    return;
  }
  f.thReach = L > R; // 넘쳐 옮긴 스텝: 팔꿈치 돌림도 한손 칼처럼 사람 팔 범위(swivelHuman)로 — 안 그러면 돌림이 칼 팔꿈치를 어깨 위로 세움 (armIK)
  if (L > R) hand.addScaledVector(P, -(L - R) / L);
}
const _thE = new THREE.Vector3(), _thF = new THREE.Vector3(), _thG = new THREE.Vector3(), _thH = new THREE.Vector3();
/** p 를 공(가운데 c · 반지름 R) ∩ 반공간 {x ≥ x0} 의 가장 가까운 점으로 (out — 볼록 둘의 겹침: p · 반공간 투영 · 공 투영 · 경계 원 차례) */
function projBallFront(p, c, R, x0, out) {
  const inBall = (v) => v.distanceToSquared(c) <= R * R + 1e-12;
  if (p.x >= x0 && inBall(p)) return out.copy(p);
  const h = _thH.copy(p);
  if (h.x < x0) h.x = x0;
  if (inBall(h)) return out.copy(h);
  out.copy(p).sub(c).setLength(R).add(c);
  if (out.x >= x0) return out;
  const dx = x0 - c.x;
  const r = Math.sqrt(Math.max(0, R * R - dx * dx));
  out.set(0, p.y - c.y, p.z - c.z);
  const l = Math.hypot(out.y, out.z);
  if (l < 1e-9) out.set(0, -1, 0);
  else out.multiplyScalar(1 / l);
  return out.multiplyScalar(r).add(_thH.set(x0, c.y, c.z));
}

/**
 * 두 팔 엇갈림 막기 (11/12 SKILL.armClear — 사장님 11/12 '덤도 고쳐.' · docs/strike/arm_real_2026-11-12.md §4 · 확인표 3603 ~): 사람 손가락 칼(playerArm)의 두 팔이 서로를 뚫지 않게.
 *  몸에서 두 팔은 서로 부딪히지 않는 몸이라(빈팔 ↔ 칼 팔) IK 가 고른 자세가 겹치면 그대로 뚫고 지나간다 — 두손 칼 위 · 왼위 · 왼쪽 · 오른쪽에서 칼 팔꿈치 돌림(elbowSwivel)이
 *  사람 팔 범위 밖으로 돌아 칼 팔꿈치를 가슴 앞 가운데로 보내 빈 아래팔과 엇갈림 · 이탈리아 한손 칼은 패드 끝 뻗음(corrMap)으로 왼쪽 끝 칼 손이 앞에 든 빈손 자리로 감.
 *  재는 꼴은 팔 뻗음 점검(arm_reach_audit.mjs)과 같음: 칼 팔 = 위팔 바깥 2/3 · 아래팔(손목 6 cm 앞까지) / 빈팔 = 위팔 · 아래팔(손목 6 cm 앞까지) · 겉끼리(팔 캡슐 반지름 위팔 0.045 · 아래팔 0.04 — partDefs).
 *  ① 두손 칼: 칼 팔꿈치 돌림을 사람 팔 범위 안(한손 칼 · 빈팔 닿는 곳 스텝과 같은 swivelHuman 규칙)에서, 빈팔(지금 몸)과 겉 틈 gap 밖인 돌림만 고른다(elbowSwivel cx) — 손 자리 · 두 손 쥠 그대로 · 안 되면 덜 겹치는 쪽
 *  ② 한손 칼(유파 빈팔 자리 — 쥔 칼 없음): 칼 팔(지난 스텝 IK 자세)이 빈팔 자리를 지나면 빈손을 비킨다(가장 짧게 — 아래 · 아래 뒤 · 뒤 · 위 · 바깥 차례로 찾음, yield m 까지) · 칼 팔은 그대로
 *  대본 · 덧씌우기가 손 · 칼을 쥔 동안(handScripted — 비기 · 고유 공격 · 운동학 칼 길 · 칼날 쥠 · 대본이 놓은 팔 · 탭 찌르기 · 발도 대기 손)은 안 함 —
 *  그 길은 전 판 팔 위에서 맞춘 값 (날것 매핑 잣대 corrScale 과 같은 규칙 · 두손 탭 찌르기 사람 팔 범위는 황소 찌름을 무너뜨림 — wrist_audit §10)
 */
const S2_F = Math.SQRT1_2;
const ARM_R = { u: 0.045, f: 0.04 }; // 팔 캡슐 반지름 (partDefs uarmS · farmS · uarmO · farmO — 그대로)
const WRIST_CUT = 0.06; // 손목 쪽 뺌 (두손 칼은 손끼리 칼자루에서 붙음 — 팔 뻗음 점검 PEN 재기와 같은 6 cm)
/** 비기 · 고유 공격 길게 누름 · 감기 · 강화 동작이 도는 중인가 (corrScale scripted 와 같은 규칙 — 그 길은 전 판 팔 위에서 맞춘 값) */
const scriptedMove = (f) => {
  const uq = f.skill?.uniq;
  return !!f.skill?.sec || (!!uq && (uq.hold?.st === 'press' || uq.hold?.st === 'wind' || !!uq.running));
};
/** 대본 · 덧씌우기가 손 · 칼을 쥔 중인가: 비기 · 고유 공격(scriptedMove) · 운동학 칼 길(iai — 발도 · 제비 베기 되돌림 · 겹치기 끌기) · 칼날 쥠(mordGrip — 죽음의 일격) · 대본이 놓은 팔(armsPlaced) · 탭 찌르기 · 발도 대기 손(thrustPose 덧씌우기) */
const handScripted = (f) => scriptedMove(f) || !!f.iai || !!f.iaiOneHold || !!f.armsPlaced?.() || f.skill?.thrustPose?.w > 0;
/** AI 의 비기 · 특수(고유) 공격이 도는 중인가 (사람 scriptedMove 와 같은 규칙 — AI 비기 secretRun 모든 단계 · 특수 공격 specRun 동작 동안) */
const aiScripted = (f) => !!f.aiCtl?.secretRun || (!!f.aiCtl?.specRun && f.aiCtl.specRun.motion == null);
/** 두 팔 엇갈림 막기를 받는 몸: 사람 손가락 칼 · AI 몸(사장님 11/12 '남은 팔 엇갈림 고치고 ai에도 넣어') — 대본 · 덧씌우기가 손을 쥔 동안은 빼고 */
const armClearOn = (f) => (playerArm(f) || (!!f.aiControlled && !aiScripted(f))) && f.armed && f.limbs.armO > 0.3 && !f.severedLimbs?.has?.('armO') && !handScripted(f);
/** 선분 ↔ 선분 가장 가까운 거리 (Ericson 5.1.9 — 스칼라만) */
function segSegDist(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= 1e-12 && e <= 1e-12) return Math.hypot(rx, ry, rz);
  if (a <= 1e-12) {
    s = 0;
    t = Math.min(1, Math.max(0, f / e));
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-12) {
      t = 0;
      s = Math.min(1, Math.max(0, -c / a));
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const den = a * e - b * b;
      s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
      t = (b * s + f) / e;
      if (t < 0) (t = 0), (s = Math.min(1, Math.max(0, -c / a)));
      else if (t > 1) (t = 1), (s = Math.min(1, Math.max(0, (b - c) / a)));
    }
  }
  return Math.hypot(p1.x + d1x * s - (p2.x + d2x * t), p1.y + d1y * s - (p2.y + d2y * t), p1.z + d1z * s - (p2.z + d2z * t));
}
const _acU = new THREE.Vector3(), _acO = new THREE.Vector3(), _acC = new THREE.Vector3();
/** 칼 팔(위팔 바깥 2/3 S + (E − S)/3 → E · 아래팔 E → W 손목 6 cm 앞) ↔ 빈팔(위팔 so → eo · 아래팔 eo → wc) 겉 틈 (m · 음수 = 겹침) */
function armGap(S, E, W, o) {
  const uo = _acO.copy(S).lerp(E, 1 / 3);
  const L = E.distanceTo(W);
  const wc = _acC.copy(W).lerp(E, Math.min(1, WRIST_CUT / Math.max(1e-6, L)));
  return Math.min(
    segSegDist(uo, E, o.so, o.eo) - ARM_R.u - ARM_R.u,
    segSegDist(uo, E, o.eo, o.wc) - ARM_R.u - ARM_R.f,
    segSegDist(E, wc, o.so, o.eo) - ARM_R.f - ARM_R.u,
    segSegDist(E, wc, o.eo, o.wc) - ARM_R.f - ARM_R.f,
  );
}
/**
 * armGap(S, E, W, o) ≥ gap 인가 (11/21 감사 N-010 (e) — 칼 팔꿈치 돌림 후보마다 부름): 같은 네 틈을 armGap 과 같은 식으로 재되, 하나라도 gap 밑이면
 *  나머지는 재지 않는다. min(네 틈) ≥ gap ⇔ 네 틈이 모두 ≥ gap (NaN 이 끼면 둘 다 거짓)이라 답이 armGap(…) ≥ gap 과 늘 같다.
 *  차례는 가장 자주 모자라는 틈 먼저 — 두손 칼은 두 손이 칼자루에서 붙어 아래팔 ↔ 아래팔이 모자라는 것이 84 % (fights12 잰 값)
 */
function armGapAtLeast(S, E, W, o, gap) {
  const uo = _acO.copy(S).lerp(E, 1 / 3);
  const L = E.distanceTo(W);
  const wc = _acC.copy(W).lerp(E, Math.min(1, WRIST_CUT / Math.max(1e-6, L)));
  return (
    segSegDist(E, wc, o.eo, o.wc) - ARM_R.f - ARM_R.f >= gap &&
    segSegDist(uo, E, o.eo, o.wc) - ARM_R.u - ARM_R.f >= gap &&
    segSegDist(uo, E, o.so, o.eo) - ARM_R.u - ARM_R.u >= gap &&
    segSegDist(E, wc, o.so, o.eo) - ARM_R.f - ARM_R.u >= gap
  );
}
/** 빈팔 몸(지금 자리) → 가슴 틀 선분 (팔 뻗음 점검 armPts 와 같은 끝점 — 빈팔 몸은 −y 를 따라 눕힘) */
const _aoQ = new THREE.Quaternion(), _aoA = new THREE.Vector3();
function offArmSegs(f, qInv, c, out) {
  const B = f.bodies;
  const put = (b, half, sgn, v) => {
    const t = b.translation();
    _aoA.set(0, -1, 0).applyQuaternion(rot(b, _aoQ));
    return v.set(t.x - c.x + _aoA.x * half * sgn, t.y - c.y + _aoA.y * half * sgn, t.z - c.z + _aoA.z * half * sgn).applyQuaternion(qInv);
  };
  put(B.uarmO, 0.15, -1, out.so);
  put(B.uarmO, 0.15, 1, out.eo);
  const ef = put(B.farmO, 0.135, -1, _acU);
  const wr = put(B.farmO, 0.135, 1, out.wc);
  out.eo.lerp(ef, 0.5); // 팔꿈치 = 위팔 끝 · 아래팔 시작 가운데
  const L = out.eo.distanceTo(wr);
  out.wc.lerp(out.eo, Math.min(1, WRIST_CUT / Math.max(1e-6, L)));
  return out;
}
const _acQ = new THREE.Quaternion(), _anQ = new THREE.Quaternion(), _anA = new THREE.Vector3(), _anS = new THREE.Vector3(), _anE = new THREE.Vector3(), _anW = new THREE.Vector3(), _anF = new THREE.Vector3();
/**
 * 두손 칼 두 팔이 붙었나 (① 켜는 때 — armIK): 손가락이 손을 쥔 동안 지금 몸의 칼 팔(위팔 · 아래팔 몸 — x 를 따라 눕힘)과 빈팔(_acX.o 에 남김) 겉 틈이 armClear.near 안이면 armClear.hold 초 동안 참.
 *  빈팔 선분은 그 스텝 칼 팔꿈치 돌림(elbowSwivel cx)이 그대로 읽는다
 */
function armClearNear(f, qInv, c) {
  const C = SKILL.armClear;
  const B = f.bodies;
  const o = offArmSegs(f, qInv, c, _acX.o);
  const put = (b, half, sgn, v) => {
    const t = b.translation();
    _anA.set(1, 0, 0).applyQuaternion(rot(b, _anQ));
    return v.set(t.x - c.x + _anA.x * half * sgn, t.y - c.y + _anA.y * half * sgn, t.z - c.z + _anA.z * half * sgn).applyQuaternion(qInv);
  };
  put(B.uarmS, 0.15, -1, _anS);
  put(B.uarmS, 0.15, 1, _anE);
  _anE.lerp(put(B.farmS, 0.135, -1, _anF), 0.5);
  put(B.farmS, 0.135, 1, _anW);
  _acX.wb = _acX.wbV.copy(_anW); // 칼 손목 지금 몸 (가슴 틀) — 돌림 고를 때 지금 몸에서도 틈 (11/12 둘째)
  const g = armGap(_anS, _anE, _anW, o);
  f.armClrGap = g; // 두 팔 겉 틈 지금 몸 (빈손 비킴 — offHand gripClear 가 읽음)
  const dt = f.lastDt || 1 / 120;
  // 손가락이 손을 쥔 동안(handHeld · inputActive)만 켬 — 손을 뗀 쉼 자세는 전 판 그대로(두손 롱소드 쉼은 두 팔이 0 ~ 1 cm 맞닿은 꼴). AI 는 늘 손을 모는 몸이라 늘
  f.armClrT = g < C.near && armHeld(f) ? C.hold : Math.max(0, (f.armClrT || 0) - dt); // 11/19: AI 는 닿음 신호(공격 · 비기 · 막기 꼴) 동안 (전 늘)
  return f.armClrT > 0;
}
/** 칼 팔(IK 자세 — armIK 가 남김 f._swGeo) ↔ 빈팔 후보(so · eo · w — 가슴 틀) 겉 틈 */
function offGap(g, so, eo, w) {
  const L = eo.distanceTo(w);
  const wc = _acC.copy(w).lerp(eo, Math.min(1, WRIST_CUT / Math.max(1e-6, L)));
  _ocO.so.copy(so);
  _ocO.eo.copy(eo);
  _ocO.wc.copy(wc);
  return armGap(g.S, g.E, g.W, _ocO);
}
const _ocO = { so: new THREE.Vector3(), eo: new THREE.Vector3(), wc: new THREE.Vector3() };
const _acX = { o: { so: new THREE.Vector3(), eo: new THREE.Vector3(), wc: new THREE.Vector3() }, gap: 0, wb: null, wbV: new THREE.Vector3() }; // armClearNear → elbowSwivel (① 빈팔 몸 선분 · 겉 틈 · 칼 손목 지금 몸)
const _oaT = new THREE.Vector3(); // offArmSchool 빈손 비킴 틈 셈 자리
const _oyS = new THREE.Vector3(), _oyD = new THREE.Vector3(), _oyP = new THREE.Vector3(), _oyE = new THREE.Vector3(), _oyW = new THREE.Vector3(), _oyT = new THREE.Vector3(), _oaY = new THREE.Vector3();
/** 빈팔 IK 자세 (offArmIK 와 같은 셈 — 빈 어깨 · 위팔 0.3 · 아래팔 0.275 · 기본 겨냥): 가슴 틀 손 목표 T → 칼 팔과 겉 틈 (m) */
function offPoseGap(g, T, side) {
  const S = _oyS.set(0, 0.1, -side * 0.2);
  const D = _oyD.copy(T).sub(S);
  const a = 0.3, b = 0.275;
  const d = THREE.MathUtils.clamp(D.length(), 0.08, a + b - 0.005);
  D.normalize();
  const p = _oyP.set(-0.25, -1, -side * 0.5).normalize();
  p.addScaledVector(D, -p.dot(D));
  if (p.lengthSq() < 1e-6) p.set(0, -1, 0);
  p.normalize();
  const al = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const E = _oyE.copy(S).addScaledVector(D, a * Math.cos(al)).addScaledVector(p, a * Math.sin(al));
  const W = _oyW.copy(S).addScaledVector(D, d);
  return offGap(g, S, E, W);
}
const YIELD_DIRS = [[0, -1, 0], [-S2_F, -S2_F, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]]; // 아래 · 아래 뒤 · 뒤 · 위 · 바깥(빈손 쪽 — side 곱) — 같은 거리면 이 차례
/**
 * 한손 칼 빈손 비킴 (② — offArmSchool): 빈손 자리 P(가슴 틀)의 빈팔이 칼 팔과 겉 틈 c.gap 이상이면 0. 아니면 2 cm 씩 c.yield 까지 YIELD_DIRS 쪽으로 옮겨
 *  틈이 생기는 가장 짧은 옮김 · 없으면 틈이 가장 큰 옮김. out 에 옮김(가슴 틀 m)을 넣어 돌려줌
 */
function offYieldWant(g, P, side, c, out) {
  out.set(0, 0, 0);
  let best = offPoseGap(g, P, side);
  if (best >= c.gap) return out;
  let bx = 0, by = 0, bz = 0;
  for (let r = 0.02; r <= c.yield + 1e-9; r += 0.02) {
    for (const [dx, dy, dz] of YIELD_DIRS) {
      const T = _oyT.set(P.x + dx * r, P.y + dy * r, P.z + dz * side * r);
      const v = offPoseGap(g, T, side);
      if (v >= c.gap) return out.set(dx * r, dy * r, dz * side * r);
      if (v > best) (best = v), (bx = dx * r), (by = dy * r), (bz = dz * side * r);
    }
  }
  return out.set(bx, by, bz);
}

const _gcA = new THREE.Vector3(), _gcB = new THREE.Vector3(), _gcQ = new THREE.Quaternion(), _gcX = new THREE.Vector3();
/**
 * 빈손 비킴 (11/12 둘째 SKILL.armClear.grip — docs/strike/arm_clear2_2026-11-12.md §2): 두손 칼 두 팔이 겉 틈 gap 안으로 닿은 동안(지금 몸) 빈손 목표(칼자루 끝 gripAim)를
 *  칼 아래팔(지금 몸 — 팔꿈치 → 손목 선분)에서 c m 밖으로 민다. 빠르게 긋는 동안 칼이 아래팔 줄에 눕으면(아래팔-칼 5 ~ 15°) 칼자루 끝이 칼 아래팔 위에 와
 *  빈 아래팔이 칼 아래팔을 뚫는다 — 빈손이 칼자루 끝을 아래팔 밖으로 밀어(쥠 용수철) 손목이 사람 쥠 꼴로 돌아옴. 아래팔 선분에 붙은 점이면 아래로
 */
function gripClear(f, P, c) {
  const fa = f.bodies.farmS;
  const t = fa.translation();
  const ax = _gcX.set(1, 0, 0).applyQuaternion(rot(fa, _gcQ));
  const A = _gcA.set(t.x, t.y, t.z).addScaledVector(ax, -0.135);
  const B = _gcB.set(t.x, t.y, t.z).addScaledVector(ax, 0.135);
  const u = B.sub(A);
  const L2 = u.lengthSq();
  const s = L2 > 1e-9 ? THREE.MathUtils.clamp(_gcX.copy(P).sub(A).dot(u) / L2, 0, 1) : 0;
  const C = A.addScaledVector(u, s); // 가장 가까운 점
  const n = _gcX.copy(P).sub(C);
  const dist = n.length();
  if (dist >= c) return;
  if (dist < 1e-6) n.set(0, -1, 0);
  else n.multiplyScalar(1 / dist);
  P.addScaledVector(n, c - dist);
}

/** 몸 하나의 스텝 전 상태 { p, q, com, v, w } 를 o 에 담는다 (cacheState · 휘는 마디 무기 flexWeapon.cache — 객체는 처음 한 번만 만든다) */
function putState(b, o = {}) {
  const t = b.translation();
  const r = b.rotation();
  const com = b.worldCom();
  const v = b.linvel();
  const w = b.angvel();
  o.p = (o.p || new THREE.Vector3()).set(t.x, t.y, t.z);
  o.q = (o.q || new THREE.Quaternion()).set(r.x, r.y, r.z, r.w);
  o.com = (o.com || new THREE.Vector3()).set(com.x, com.y, com.z);
  o.v = (o.v || new THREE.Vector3()).set(v.x, v.y, v.z);
  o.w = (o.w || new THREE.Vector3()).set(w.x, w.y, w.z);
  return o;
}

export class Fighter {
  /**
   * @param {object} o
   * @param {number} o.index  자리 0, 1, 2, … (1:1 은 0 = 플레이어, 1 = 상대 · 동시 대전은 src/team.js — 11/20 넷 제한 없음)
   * @param {number} [o.team]  편 0 · 1 (안 주면 자리의 홀짝 — 1:1 은 자리 번호 그대로)
   * @param {boolean} [o.human] 사람이 조종하는 몸 (안 주면 자리 0 — 예전 'index 0' 판정)
   * @param {number} o.x       시작 x 위치
   * @param {number} [o.z]     시작 z 위치 (기본 0 — 잠든 습지만 옆으로 비켜 선다, main.js)
   * @param {object} [o.terrain] 땅 계약 { heightAt(x, z), normalAt(x, z), … } (화산섬만 — 없으면 평평한 y 0)
   * @param {number} o.heading 처음 바라보는 방향(라디안). 0 = +x
   * @param {object} o.look    겉모습(색, 투구 등) — looks.js 참고
   * @param {boolean} [o.schoolFootwork] [o.schoolParry] false = 대기실 스킬트리 보법 I · 막기 I 을 안 익힌 플레이어(main.js newRound — 모든 판).
   *        걸음 값을 처음부터 기본으로 고르게 걸음(Gait)을 만들기 전에 적는다. 없으면 속성도 없다(시뮬·AI 그대로)
   * @param {object} [o.skillKit] 플레이어 스킬트리 몫(10/21 — skill_tree_data.js kitFromNodes · 읽는 곳 skill_kit.js kitOff · perkOff). 없으면 속성도 없다(AI · 시뮬 = 지금 규칙 그대로)
   * @param {boolean} [o.human] true = 사람 손(입력)이 모는 몸(main.js 플레이어) → humanInput. 안 주면 속성도 없다 — 시뮬 도구의 자리 0(AI 가 모는 몸 · 대본 몸)은 아님 (10/29 17:5x)
   */
  constructor(RAPIER, world, scene, colliderInfo, o) {
    installBodyReads(RAPIER); // 몸 값 읽기 한 스텝 한 번 (11/21 감사 N-010 — src/body_reads.js · 값은 엔진 읽기와 같음)
    // 다리로만 서는 몸이 서려면 필요한 엔진 풀이 값 (config LEGS — 세계마다 한 번 · 어느 판 · 도구가 세계를 만들든 같게): 안쪽 반복 · 접촉 고유 진동수
    if (world.integrationParameters.numInternalPgsIterations !== LEGS.pgsIters) world.integrationParameters.numInternalPgsIterations = LEGS.pgsIters;
    if (!world._legsContactHz) { world.integrationParameters.contact_natural_frequency = LEGS.contactHz; world._legsContactHz = LEGS.contactHz; }
    this.R = RAPIER;
    this.world = world;
    this.colliderInfo = colliderInfo; // 절단(sever) 이 떨어진 부위의 collider 에 detached 표시를 적는다 (combat.js 가 상처를 건너뜀)
    this.index = o.index;
    // 편 · 사람 (2:2 동시 대전 10/29 — src/team.js): 자리 0, 1, 2, … (11/20 — 넷 제한 없음), 0 편 = 짝수 자리 · 1 편 = 홀수 자리. 안 주면 자리의 홀짝(1:1 은 편 = 자리) ·
    //  human 은 사람이 조종하는 몸인가 (안 주면 자리 0 — 예전 'index 0 = 플레이어' 판정을 이 칸으로 읽는다. 시뮬의 AI 가 모는 자리 0 도 그대로 참)
    if (!(Number.isInteger(o.index) && o.index >= 0)) throw new Error(`Fighter index ${o.index}: 0 이상의 정수만`);
    this.team = o.team ?? teamOfIndex(o.index);
    if (this.team !== 0 && this.team !== 1) throw new Error(`Fighter team ${this.team}: 0 · 1 만`);
    this.human = o.human ?? (o.index === 0);
    // 유파 패시브 (10/21 — config SCHOOL_PASSIVE): 이베리아 손목 힘 · 이탈리아 · 일본 · 독일 · 동방(school_passive.js). 사람은 4급 책(o.schoolPassive — main.js), AI 는 ai.js 가 숙련도로 다시 둔다
    this.passiveBook = o.schoolPassive !== false;
    if (o.schoolFootwork === false) this.schoolFootwork = false; // schools.js footworkTradition — gait.js · stamina.js
    if (o.schoolParry === false) this.schoolParry = false; // parry_button.js
    if (o.skillKit) this.skillKit = o.skillKit; // 스킬트리 칸마다의 몫 (10/21 — 걸음 · 막기 · 흘림 · 이어 긋기 흐름 · 강화동작 이점을 칸 하나씩 켬, 사람만)
    if (Number.isFinite(o.bodyProficiency)) this.bodyProficiency = o.bodyProficiency; // 사람 몸의 숙련도 (11/19 — 몸 값과 같은 수 · main.js humanProficiency): 막기 단추 · 비기 대본 손 빠르기의 실력 이름 (prof_body.js scriptLevel) · 없으면 속성도 없다(AI · 시뮬 = 보통)
    if (o.human === true) this.humanInput = true; // 사람 입력이 모는 몸 (main.js — 기력 회복 사람 값 stamina.js recoverRate · 사장님 10/29 17:5x '인간 플레이어의 기력 회복 속도 25로') · 'index 0' 판정이 아님
    this.name = o.name;
    this.side = 1; // 오른손잡이
    this.heading = o.heading ?? 0;
    this.terrain = o.terrain ?? null; // 지형 무대(화산섬 — etna_ground.js 의 땅 계약)만. 없으면(평지 무대) 바닥은 늘 y 0 — 아래 '지형 있을 때만' 갈래를 하나도 타지 않는다
    this.faceTarget = null; // 바라볼 지점(보통 상대 골반). main이 매 스텝 넣어준다.

    // ── 몸 상태 (체력 게이지 대신) ──
    this.blood = 1; // 남은 피 (1 = 100%)
    this.bleed = 0; // 초당 출혈량 (전체 피 대비 비율)
    this.consciousness = 1; // 의식. 0이 되면 기절(패배)
    // 버티는 힘 (캐릭터 시트 vitality — 사장님 10/24 01:5x '롤랑과 베르나르도는 체력도 +10%' · 확인표 2338 '사장님 확인 전'): 1 = 사람 그대로(나머지 모두).
    //  초당 잃는 피 · 머리를 맞아 잃는 의식을 1/vitality 로 — 1.1 이면 피가 10 % 많은 것과 같다. 피 · 의식은 1(100 %)에서 시작 · 쓰러지는 문턱 · 즉사(참수 · 머리 · 내려찍기)는 그대로
    this.vitality = o.vitality > 0 ? o.vitality : 1;
    this.koK = 1; // 머리 부상 몫 (생사전 11/21 D — 들고 온 머리 부상: 1 + 심각도 × LIMB_LOSS · applySnapshot ← saengsa_match.js snapshotFromPerson koK): 머리를 맞아 잃는 의식 × 이 값. 1 이면 그대로
    this.pain = 0; // 통증: 크게 맞으면 잠깐 힘이 빠진다
    this.limbs = { armS: 1, armO: 1, legF: 1, legB: 1 }; // 팔다리 기능 (1 = 멀쩡)
    this.wounds = []; // { part, type, severity, bleed, local(몸 기준 위치) }
    this.causeOfDeath = null;
    this.revive = reviveOf(o.revive); // 처음 죽을 때 한 번 더 일어서기 (캐릭터 시트 revive, 없으면 null) — revive.js
    this.revival = null; // 부활하는 중이면 그 진행 상태 (revive.js)
    this.physiology = o.physiology ? Object.freeze({ ...HUMAN_BODY, ...o.physiology }) : HUMAN_BODY; // 몸 규칙 (캐릭터 시트 physiology — 병마용, 위 HUMAN_BODY). 없으면 사람
    this.daze = 0;
    this.downTime = BODY.fallDuration;
    this.kneelTime = KNEEL_T;
    this.riseTime = 0.9;
    // 투구: ARMOR.on 이면 look.helmet 에 무엇이든 적혀 있으면 막아 주는 투구다(종류별 값은 ARMOR.helmets).
    //  끄면 예전처럼 플레이어 케틀햇만 막는다
    const helmType = ARMOR.on ? o.look.helmet || null : o.look.helmet === 'kettle' ? 'kettle' : null;
    this.hasHelmet = !!helmType;
    this.helmetType = helmType;
    this.helmetSpec = helmType ? ARMOR.helmets[helmType] || ARMOR.helmets.kettle : null;
    this.helmetIntegrity = 1; // 투구 상태 (찌그러질수록 덜 막아준다)
    this.cloth = {}; // 부위별 옷(누비 상의) 상태 1 = 멀쩡, 0 = 넝마
    // 판금 (ARMOR.on 이고 look.armor === 'plate'): 판이 붙은 부위만 내구도 1 = 멀쩡 → 0 = 부서져 사라짐 (그 뒤로는 누비옷 판정)
    //  판이 붙은 부위는 outfits.js 가 판금 메쉬를 그 부위 그룹의 userData.armor 로 알려 준 곳 (아래 몸 만들기에서 모은다)
    this.plate = {};
    this.plateGroups = {}; // 부위 → userData.armor 가 달린 겉모습 그룹 (칼 든 팔은 그 안의 돌려 둔 그룹)
    // 부위 → { list: [{ box(그 부위 몸 좌표의 상자), mesh }], partial, shed } 아직 붙어 있는 판금 메쉬마다. 가슴판·배 판띠는 몸통을
    //  감싸서 그 부위 전체를, 나머지(견갑·손목 보호대·정강이받이·골반 아래 자락)는 판이 실제로 덮은 곳만 막는다(손목 보호대가
    //  아래팔 전체를, 허벅지께에 늘어진 자락이 골반 전체를 막지 않게). 흔적(데칼)은 맞은 곳에서 가장 가까운 판에 붙인다
    this.plateBoxes = {};
    this.plateGait = []; // 걷는 속도를 늦추는 판이 붙은 부위 (몸통·다리, ARMOR.moveMul)
    // 방어구가 부서진 기록 (측정 도구가 읽는다): 완전히 부서진 판금 부위 수, 파손(곁 조각이 떨어져 나감) 횟수
    this.platesBroken = 0;
    this.armorShed = 0;
    this._helmStage = 0; // 조각 투구의 파손 단계 (ARMOR.helmets[종류].shed 에서 몇 단계까지 떨어져 나갔나)
    this.armorBroke = false; // 이번 타격에 판금 부위나 투구가 완전히 부서졌다 (main.js onWound 가 깨지는 소리를 한 번 내고 되돌린다)
    this.scene = scene;
    this.armed = true;
    this.balance = 100; // 휘청임 게이지: 세게 맞으면 줄고, 바닥나면 넘어진다
    this.offBalance = 0; // 무게중심이 발 밖으로 벗어난 거리 (m)
    this.offBalanceTime = 0;
    this.state = 'stand'; // stand | down | getup | dead
    this.stateTime = 0;
    this.fightT = 0; // 판이 시작된 뒤 흐른 시간 (step 이 센다. 판마다 새로 만들어져 0부터)
    this.muscle = 1; // 근육 힘 비율 (넘어지면 0 근처로)
    this.legMuscle = 1; // 받치는 다리의 근육 힘 비율 — muscle 에서 아픔의 몫만 되돌린 것 (step · 12/17 사장님 '다리에서 빼')
    this.stamina = new Stamina(this);
    this.move = new THREE.Vector2(); // x: 옆걸음(+오른쪽), y: 앞(+)/뒤(-). 각각 -1 ~ 1
    // 근접 밀치기 (closeStep, config.js CLOSE). 기본은 끔: main.js 가 플레이어에, ai.js 가 persona.close 있는 AI 에 켠다
    this.canShove = false;
    this.stickX = 0; // 스틱 원값 (감정 배수·검술 층 덮어쓰기 전). 플레이어는 main.js, AI 는 moveFeet 가 쓴다
    this.stickY = 0;
    this.techCue = null; // 기술 알림 { text, kind:'passive'|'unique', school, schoolKo, t } — AI 가 유파 패시브·고유 동작을 낼 때 적고, main.js 가 상대 것만 화면 가운데에 보인다 (10/9)
    this.closeArmed = false; // 걸쇠: 안쪽에서 스틱을 안 밀면 켜지고, 밀면 발사
    this.barge = null; // 밀치는 중 { phase: 'step'|'press', L, stepOk, d0, req(걸음 요청), bent(누르기 중 팔이 굽어 있었나) } (발사 ~ 누르기 끝)
    this.bargeEnd = null; // 마지막 밀치기가 끝난 까닭 (refused·dropped·apart·release·armFull·state·swing·thrust)
    this.shoves = 0; // 발사 횟수
    this.closeStepKind = 'lunge'; // 딛기 걸음 종류: 앞발 lunge. 랴오(persona.close.kind 'kick')는 뒷발이 지나 딛는 pass (ai.js)
    this.lift = 0; // 접기 풀기 0~1 (0 = 오늘 접기 그대로)
    this.liftV = 0;
    this.closeW = 0; // 누르기 손 목표 무게 w 0~1
    this.closeWV = 0;
    this.armFull = false; // 칼 든 팔이 이번 IK 에서 다 펴졌나 (목표가 팔 길이 밖)
    this.strength = o.strength ?? 1;
    this.powerMul = 1; // 서보 힘 창 (유파 비기 — ai.js 가 비기 베기 동안만 SECRET.power 로 둔다). 1 = 그대로 (driveSword)
    this.mordAim = false; // 칼자루로 치는 동안 겨눔 뒤집기 (죽음의 일격 — driveSword)
    this.mordHold = null; // 그 준비 동안 칼자루 겨눔 [앞, 위, 옆] (몸 틀 — 시작 자세 패드의 칼끝 겨눔) · null = 패드 그대로
    this.techPlan = null; // 기술 길 덧칸 { tilt rad, reach m, turn rad } (10/25 곁눈 베기 다시 그린 길 — ai.js techPlanStep 이 적고 driveSword 가 읽음) · null = 없음
    this.secretHit = 1; // 결정타 판정 배율 (유파 비기 — 비기 베기 동안 SECRET.hitMul, combat.js 가 상처 에너지에 곱한다). 1 = 그대로
    this.gaitPhase = 0;
    this.gaitWeight = 0; // 0 = 서 있음, 1 = 걷는 중 (부드럽게 바뀜)
    this.stanceDrop = 0; // 딛는 다리가 기울어진 만큼 골반을 낮춰 발이 땅에 닿게 한다
    this.prevU = {};
    this.footLoad = { F: 1, B: 1 };
    this.crouch = 0; // 무릎 꿇기 등으로 낮춘 높이(m)
    this.hunch = 0; // 상처·자세로 일부러 앞으로 숙인 각도(라디안)
    this.footstep = 0; // 발을 디딘 순간의 세기 (main이 읽고 0으로 되돌린다)
    this.gaitDir = new THREE.Vector2(1, 0); // 몸 기준 이동 방향 (x 앞, y 오른쪽)
    this.localVel = new THREE.Vector2();
    this.hitCooldowns = new Map();
    this.onHurt = null;
    // 칼끼리 닿은 느낌 (combat.js가 매 스텝 채운다). 검술의 "느끼기(Fühlen)": 바인드에서 상대가 세게 미는지 약하게 미는지
    //  touching: 지금 칼끼리 닿아 있나, force: 상대 칼이 내 칼을 미는 힘(N), normal: 그 방향(월드), time: 맞댄 채 이어진 시간(초)
    //  impact: 마지막으로 새로 부딪힌 충격량(N·s), impactSpeed: 그때 부딪히는 속도(m/s)
    this.feel = { touching: false, force: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), time: 0, impact: 0, impactSpeed: 0 };
    // 칼이 세게 막히거나 딱딱한 곳을 친 충격 (0~1, RECOIL.joltTime 동안 사라진다). takeJolt 참고
    this.jolt = 0;

    // 손 목표: 몸 앞 평면에서 (좌우, 위아래) 오프셋(m). 입력/AI가 이 값을 바꾼다.
    // 앞뒤 깊이는 자동: 가운데로 모을수록 팔을 앞으로 뻗는다.
    this.handOffset = new THREE.Vector2(0.15, 0.0);
    this.skill = new Skill(this); // 검술 층: 손 목표·허리·발에 익힌 몸놀림을 보탠다
    this.guardPose = {}; // 손이 따라가는 자세 (걸러진 손 목표 기준)
    this.bodyGuard = {}; // 몸이 따라가는 자세 (거르기 전 입력 기준)
    this.finish = newFinish(); // 쓰러진 상대 마무리(내려찍기) 자세 (finish.js)
    // idle: 보정 v2 쉼 무게 (0 = 손길·휘두름 날것, 1 = 쉼 자세 지도). v2 가지만 쫓고 driveSword 가 읽는다 — 판은 쉼에서 시작
    this.bodyPose = { pelvisYaw: 0, chestYaw: 0, pitch: 0, drop: 0, idle: 1 };
    this.okoriBody = null; // 오코리 몸 덧씌우기 { pelvisYaw, chestYaw, pitch, drop } (11/17 — ai_measure.js okoriBody · AI 몸만 · 사람 몸은 늘 null) — 아래 updateBodyPose 가 자세표 덧씌우기와 같은 꼴로 더함
    this.bwBody = null; // 뒤 박차기 헛침 경직 끌려감의 몸 덧씌우기 { pelvisYaw, chestYaw, pitch, drop } (11/19 — burst_whiff.js bwTick · 사람 · AI 같음)
    this.okoriFront = 0; // 오코리 무게 옮김 — 선 몸의 무게 자리를 앞발 쪽으로 (gait.js · 사람 몸은 늘 0)
    this.okoriVis = 0; // 오코리 보이는 크기 0 ~ 1 (AI 눈이 늦게 봄 — ai_sense.js · 사람 몸은 늘 0)
    this.bodyPoseVel = { pelvisYaw: 0, chestYaw: 0, pitch: 0, drop: 0, idle: 0 };
    this.pelvisYawOffset = 0; // 골반을 트는 각도 (라디안, + = 왼쪽으로)
    this.pelvisDropOffset = 0; // 자세에 따라 골반을 더 낮추는 정도 (m)
    this.aimDirW = new THREE.Vector3(1, 0, 0); // 칼끝이 향해야 할 방향 (월드)
    this.debug = { aim: new THREE.Vector3(), wristTorque: new THREE.Vector3(), wristCap: 0 };

    this.bodies = {};
    this.groups = {}; // 부위 이름 → 화면용 그룹
    this.partMesh = {}; // 부위 이름 → 겉면 메쉬 (상처 자국을 붙인다)
    this.meshes = [];
    this.joints = [];
    this.totalMass = 0;

    const yaw = new THREE.Quaternion().setFromAxisAngle(UP, this.heading);
    this.yaw = yaw;
    const origin = this.terrain ? new THREE.Vector3(o.x, this.terrain.heightAt(o.x, o.z ?? 0), o.z ?? 0) : new THREE.Vector3(o.x, 0, o.z ?? 0); // 지형 무대: 시작 자리 땅 높이만큼 몸 전체를 올려 세운다
    const toWorld = (p) => new THREE.Vector3(...p).applyQuaternion(yaw).add(origin);

    // 충돌 그룹 (11/20 — src/self_contact.js): 몸 · 발 · 칼 부류만 (싸움꾼마다 비트 없음 — 자리 수 제한 없음).
    //  제 몸끼리는 물리 걸이가 버린다 — 남는 것은 제 칼 · 제 칼팔(위팔 · 아래팔) ↔ 제 몸통(골반 · 배 · 가슴 · 허벅지) (colliderInfo.self · 사람 관절 한도).
    //  제 몸 닿음은 combat.js 가 같은 싸움꾼 쌍을 버려 상처·부딪힘·불꽃·소리·멈칫이 되지 않는다(pairOf·접촉힘 사건)
    // 이 몸의 비트 (읽기만 — revive.js 유령이 '남의 칼' 비트를 여기서 읽는다 · 모두 같은 부류 비트라 '남의 칼' = 칼 부류 전체 — 제 칼은 걸이가 버림)
    this.bits = Object.freeze({ body: BIT.body, weapon: BIT.weapon, foot: BIT.foot, foeBody: BIT.body, foeWeapon: BIT.weapon, foeFoot: BIT.foot });

    const defs = partDefs(this.side);
    this.headR = defs.find((d) => d.name === 'head').shape[1]; // 머리 공 반지름 (skill.js 찍기 겨눔이 머리 꼭대기 높이를 잰다)
    this.localPos = {};
    this.localRot = {};
    for (const d of defs) {
      const wp = toWorld(d.pos);
      const lq = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, d.rz || 0);
      this.localRot[d.name] = lq;
      const rb = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(wp.x, wp.y, wp.z)
          .setRotation(vecQ(yaw.clone().multiply(lq)))
          .setLinearDamping(0.05)
          // 칼 든 팔은 엔진 쪽 회전 감쇠를 조금 더 준다 (엔진이 안정적으로 처리하는 감쇠)
          .setAngularDamping(d.alongX ? 1.5 : 0.4),
      );
      const cd = shapeDesc(RAPIER, d.shape)
        .setRotation(vecQ(d.alongX ? ALONG_X : IDENTITY_Q))
        .setMass(d.mass)
        // 옷·살끼리는 잘 미끄러진다 (마찰이 크면 팔이 상대 몸에 걸려 같이 끌려간다)
        .setFriction(d.foot ? 0.9 : 0.25)
        .setCollisionGroups(d.foot ? FOOT_GROUPS : BODY_GROUPS)
        .setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS); // 제 몸 쌍은 걸이가 버린다 (11/20 — combat.js filterContactPair · self_contact.js)
      const col = world.createCollider(cd, rb);
      if (d.name === 'abdomen') {
        // 배는 가볍고(10kg) 무거운 골반과 상체(30kg) 사이에 끼어 있어서, 엔진의 반복 계산(6회)으로는
        // 허리 근육 힘이 15%밖에 전달되지 않는다(허리가 흐물흐물). 회전 관성을 더해 계산이 수렴하게 한다.
        rb.setAdditionalMassProperties(0, { x: 0, y: 0, z: 0 }, { x: 0.4, y: 0.4, z: 0.4 }, vecQ(IDENTITY_Q), true);
      }
      if (d.alongX) {
        // 팔을 길이 방향으로 비트는 관성: 가느다란 캡슐만으로는 실제 팔(근육·뼈·손)보다 훨씬 작아서
        // 조금만 비틀어도 팽이처럼 돈다. 실제 팔 수준(약 0.004 kg·m²)을 더해 준다.
        rb.setAdditionalMassProperties(0, { x: 0, y: 0, z: 0 }, { x: 0.004, y: 0, z: 0 }, vecQ(IDENTITY_Q), true);
      }
      colliderInfo.set(col.handle, { fighter: this, kind: d.kind, part: d.name, body: rb, self: TORSO_PARTS.has(d.name) ? SELF.torso : d.name === 'uarmS' || d.name === 'farmS' ? SELF.arm : SELF.none });

      const group = new THREE.Group();
      this.groups[d.name] = group;
      // 뼈가 앞으로 누운 부위는 겉모습도 같이 눕힌다 (DRESS_ALONG_X: 겉모습의 +y(어깨 쪽)가 몸 −x(어깨), −y(손목 쪽)가 +x(손목))
      const dressTo = d.alongX ? new THREE.Group() : group;
      if (d.alongX) {
        dressTo.quaternion.copy(DRESS_ALONG_X);
        group.add(dressTo);
      }
      const mesh = dressPart(dressTo, d, o.look);
      // 장식 레이어(outfits.js): 갑옷판·머리모양 등을 얹는다. 무기 겉모습과 같은 이유로 전용 난수를
      // 써서(isolatedVisual) 기존 시드 기준 시뮬(fights12 등)의 결과를 건드리지 않는다.
      isolatedVisual(() => decorateOutfit(dressTo, d, o.look, this.groups), 0); // this.groups: 궁정 예복 허리끈이 골반을 따라 그림만 휜다 (outfits.js — 다른 옷은 안 읽음)
      this.partMesh[d.name] = mesh; // 흔적(데칼)을 붙일 겉면
      if (group.userData.helmet) this.helmetGroup = group.userData.helmet;
      if (dressTo.userData.armor?.length) {
        this.plateGroups[d.name] = dressTo;
        this.plateBoxes[d.name] = armorBoxes(group, dressTo, d.kind !== 'chest' && d.kind !== 'abdomen');
        if (d.kind !== 'arm') this.plateGait.push(d.name);
      }
      // 표면만 다듬기 (샛별 저장소에서 가져옴 fe29ce4): 판금 경계를 잡은 뒤 — look.stockEyes·tailoring 표시가 있는 인물만(새 인물 넷). 몸·관절·충돌체는 안 건드린다
      isolatedVisual(() => polishOutfit(dressTo, d, o.look), 0);
      if (d.kind === 'head') {
        this.faceMat = mesh.material;
        this.skinColor = mesh.material.color.clone();
      }

      scene.add(group);
      this.meshes.push({ rb, group, kind: d.kind, mesh });
      this.bodies[d.name] = rb;
      this.localPos[d.name] = new THREE.Vector3(...d.pos);
      this.totalMass += d.mass;
    }
    if (ARMOR.on && o.look.armor === 'plate') for (const name in this.plateGroups) this.plate[name] = 1;

    // 관절 생성 + 근육(관절 모터) + 각도 제한
    const jdefs = jointDefs(this.side);
    hybridJointDefs(jdefs);
    humanJointDefs(jdefs, this.side);
    for (const jd of jdefs) {
      const P = new THREE.Vector3(...jd.at);
      const rp = this.localRot[jd.p];
      const rc = this.localRot[jd.c];
      const a1 = P.clone().sub(this.localPos[jd.p]).applyQuaternion(rp.clone().invert());
      const a2 = P.clone().sub(this.localPos[jd.c]).applyQuaternion(rc.clone().invert());
      // 만들 때의 상대 회전 = 관절의 기준(0°) 자세
      const rest = rp.clone().invert().multiply(rc);
      const data =
        jd.type === 'hinge'
          ? RAPIER.JointData.revolute(vecArg(a1), vecArg(a2), { x: 0, y: 0, z: 1 })
          : RAPIER.JointData.spherical(vecArg(a1), vecArg(a2));
      const joint = world.createImpulseJoint(data, this.bodies[jd.p], this.bodies[jd.c], true);
      const raw = joint.rawSet;
      if (jd.manual) {
        // 엔진 모터·각도 제한 없음 (driveJoints에서 직접 회전력을 건다)
      } else if (jd.type === 'hinge') {
        joint.setLimits(jd.lim[0], jd.lim[1]);
        raw.jointConfigureMotorModel(joint.handle, HINGE_AXIS, 1); // 1 = 힘(N·m) 기준
      } else {
        ['x', 'y', 'z'].forEach((ax, i) => {
          raw.jointSetLimits(joint.handle, MOTOR_AXES[i], jd.lim[ax][0], jd.lim[ax][1]);
          raw.jointConfigureMotorModel(joint.handle, MOTOR_AXES[i], 1);
        });
      }
      this.joints.push({ joint, name: jd.c, parent: this.bodies[jd.p], child: this.bodies[jd.c], type: jd.type, manual: !!jd.manual, restInv: rest.clone().invert(), k: jd.k, d: jd.d, max: jd.max, target: new THREE.Quaternion() });
    }
    this.jointByName = Object.fromEntries(this.joints.map((j) => [j.name, j]));
    // 자기 몸 충돌: 어깨에서 이어진 가슴 ↔ 위팔은 원래 겹쳐 있어 닿음을 끈다 (관절로 이어진 쌍)
    this.jointByName.uarmS.joint.setContactsEnabled(false);
    this.shoulderOn();

    // ── 똑바로 서기 · 걷기 · 돌기: 딛은 다리의 관절 토크 쌍으로만 (src/legs_vmc.js). 보이지 않는 기준 막대(운동학 몸체)와 그 회전 모터는 없다 ──
    this.legDrive = new LegDrive(this);

    // ── 무기: 데이터 중심 무기고(weapons.js)에서 무기 하나를 골라 만든다 ──
    //  기본값(o.weapon 없음)은 그대로 롱소드라서 기존 시뮬 결과가 바뀌지 않는다.
    const spec = getWeapon(o.weapon || DEFAULT_WEAPON);
    this.weapon = spec;
    // 이 무기를 쥔 이 싸움꾼만의 손목·팔 힘 한계 (config.js WEAPON 기본값 + 무기별 보정).
    // 칼 길이도 여기 담아서, 서로 다른 무기를 쥔 두 싸움꾼이 동시에 존재할 수 있게 한다.
    this.weaponCfg = {
      ...WEAPON,
      ...spec.controlOverrides,
      bladeLength: spec.bladeLength,
      hiltLength: spec.hiltLength,
      gripAlong: spec.gripAlong,
      edged: spec.edged,
      mCut: spec.mCut,
      mThrust: spec.mThrust,
      mBlunt: spec.mBlunt,
      power: spec.power, // 등급 공격력 배율 (롱소드=1)
      ignoreArmor: spec.ignoreArmor,
      ignoreArmorDamage: !!spec.ignoreArmorDamage, // 판정만 갑옷 무시 (모르겐슈테른, 사장님 10/8 00:10): combat.analyze — 물리 되튐은 그대로
      twoHand: spec.twoHand,
      thrustStyle: spec.thrustStyle ?? null, // 찌르기 무기의 찌르기 장점 (weapons.js THRUST_STYLE)
      spike: !!spec.spike, // 가시 무기(모르겐슈테른): 날 없는 머리 끝의 약한 찌르기 (combat.js analyze, 확인표 줄 135). 없는 무기는 거짓
    };
    this.weaponSpecId = spec.id; // 기록용(절단 발생률 표의 무기 열)
    this.weaponBroken = false;
    this.guardPose.oneHand = this.bodyGuard.oneHand = !!spec.oneHandStance; // 한손 무기는 한손 자세표 (guards.js: 칼 든 어깨를 앞으로, 손을 더 뻗는다. weapons.js oneHandStance)
    // 검술 풀이 (sword_art.js resolveSwordArt — 10/8 ① 구조: 전엔 이 자리에서 표를 고르고 applyMotionLibrary 를 불렀다. 값은 그대로):
    //  자세표 = 무기 종류별 표(동작 PM 10/1, 사장님 10/1 21:45 승인 — 한손 → 찌르기/세이버 표, 두손 찌르기 칼 → 두손 찌르기 표, 그 밖 → 교본 표)
    //  위에 동작 라이브러리 몸 틀 표(무기 PM, 사장님 10/8 18:50 본판 기본 — 확인표 34: 앞무게 상단·팔상·중단·협, 한손 3번·2번 자세)를 덮은 것.
    //  찌르기 무기 런지·앞무게 흐름도 덧씌운다. 롱소드류(두손 두루)·총은 바뀌는 것 없음.
    //  AI 기술 목록·간격은 ai.js 생성자가 같은 함수(인물을 넘겨)로 읽는다. 손 모양(hands.js)·HUD 이름(main.js)은 this.swordArt 를 읽는다
    const art = resolveSwordArt(spec, null, o.guardTables ? { guardTables: o.guardTables } : undefined); // guardTables: 이 몸만 다른 유파 자세표 (10/22 이베리아 자세표 v2 '사람만' 시험 — main.js · 기본 없음)
    this.swordArt = art;
    this.wristK = schoolPassiveOn('iberian') && this.passiveBook && art.tradition === 'iberian' ? SCHOOL_PASSIVE.iberian.wrist : 1; // 유파 패시브 손목 힘 (10/21 — AI 는 ai.js 가 숙련도로 다시 둔다)
    this.schoolPassive = new SchoolPassive(this); // 나머지 넷 (school_passive.js — 받은 유파가 없으면 아무 일 없음 · AI 는 ai.js 가 숙련도로 다시 둔다)
    this.schoolPassive.set(this.passiveBook ? art.tradition : null);
    this.guardPose.table = this.bodyGuard.table = art.table;
    applySwordArt(this, art, { cover: false });
    // 파손 굴림용 전용 난수 (Math.random 과 분리: 부러지지 않는 한 기존 시뮬의 난수 순서가 바뀌지 않는다).
    //  씨앗은 판 시드(o.breakSeed, 시뮬 하니스가 넘긴다) — 몇 번째로 돌리든 같은 시드면 같은 굴림이 나온다.
    //  시드가 없으면(실제 게임) "이 프로세스에서 몇 번째로 만들어진 파이터인가"로 — 판마다 다른 굴림.
    //  (자리 번호만으로 씨앗을 잡으면 매 판 같은 굴림이 나와 한쪽 자리만 계속 부러지거나 안 부러지는 편향이 생겼다)
    const breakSeed = o.breakSeed ?? (Fighter._breakCount = (Fighter._breakCount ?? 0) + 1);
    this._breakSeed = (Math.imul(0x9e3779b9, breakSeed) ^ ((o.index + 1) * 0x85ebca6b)) >>> 0;
    this._buckleSeed = (this._breakSeed ^ 0x27d4eb2d) >>> 0; // 곁눈 베기 무릎 꺾기 굴림 전용 (10/21 — combat.js buckleCheck · Math.random 순서는 그대로)
    // 방어구 연출(벗겨진 케틀햇이 도는 힘, 부서진 투구·판금 조각이 흩어지는 방향·시간)용 전용 난수도 같은 까닭으로 따로 두고,
    //  씨앗도 같은 것(판 시드, 없으면 몇 번째 파이터인가)에서 다른 수로 섞어 잡는다 — 파손 굴림과 겹치지 않고,
    //  시뮬에서는 한 프로세스에서 다른 판을 먼저 몇 판 돌렸든 같은 판은 같은 굴림이 나온다
    const armorKey = (Math.imul(breakSeed | 0, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
    this._armorSeed = (Math.imul(0x85ebca6b, armorKey) ^ ((o.index + 1) * 0x27d4eb2f)) >>> 0;
    const L = spec.bladeLength;
    const wristLocal = new THREE.Vector3(0.565, 1.43, this.side * 0.2); // 앞으로 뻗은 팔 끝
    const wp = toWorld(wristLocal.toArray());
    // 처음부터 준비 자세(칼끝이 앞을 향함)로 만든다. 세워서 만들면 시작하자마자 칼이 앞으로 쓰러지며 내리친다.
    const swordRot = yaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, -1.45));
    const sword = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(wp.x, wp.y, wp.z)
        .setRotation(vecQ(swordRot))
        .setAngularDamping(0.3)
        // 부드러운 충돌 예측(soft CCD): 빠른 칼이 몸을 뚫고 지나가지 않게 하면서도, "베고 지나가기" 판정(combat.js의
        // 충돌 훅)을 거친다. 딱딱한 CCD는 이 판정을 무시하고 칼을 한 순간에 멈춰 세웠다 (칼끝 18 → 0.1 m/s)
        .setSoftCcdPrediction(0.2),
    );
    const parts = spec.buildParts(o.look); // [모양, 위치y, [질량, 무게중심y, 휘두르는 축 관성, 칼날 축 관성], 색, 칼날인가]
    const restitution = MATERIALS[spec.material]?.restitution ?? STEEL.restitution;
    this.restitution = restitution; // combat.js armSteel()이 바인드 풀린 뒤 되돌릴 때 이 무기 재질 값을 쓴다
    const group = new THREE.Group();
    this.bladeColliders = [];
    this.swordColliders = []; // 칼 전체(칼날+칼자루). 칼끼리 붙어 있는 동안 반발을 끄고 켠다 (combat.js)
    let partIdx = 0;
    for (const [shape, y, [pm, pc, pIe, pIt], color, isBlade, pose] of parts) {
      // pose(선택): 칼 축에서 비켜 놓거나 기울인 부품 — { x: 옆으로(m), rotZ: z 축 회전(rad), I: {x,y,z} 부품 기준 관성 }.
      //  권총 손잡이처럼 총신에서 꺾여 내려오는 부품만 쓴다 (없으면 예전 그대로 칼 축 위, 기울임 없음)
      const cd = (spec.partCollider?.(RAPIER, partIdx, isBlade, shape) ?? shapeDesc(RAPIER, shape))
        .setTranslation(pose?.x ?? 0, y, 0)
        .setMassProperties(pm, { x: 0, y: pc, z: 0 }, pose?.I ?? { x: pIe, y: pIt, z: pIe }, { x: 0, y: 0, z: 0, w: 1 })
        .setFriction(0.4)
        // 재질별 반발 계수. 곱하기 규칙이라 반발이 0인 몸·땅과는 그대로 0 (칼이 살에 튕기지 않는다)
        .setRestitution(restitution)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Multiply)
        .setCollisionGroups(WEAPON_GROUPS)
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(1)
        // 걸이는 모든 부품에 (11/20 — 제 몸 쌍 버리기). 칼날만(cutHook): 충돌 직전에 combat.js가 "가르고 지나갈지"를 정한다
        .setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);
      if (pose?.rotZ) cd.setRotation(vecQ(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, pose.rotZ)));
      const col = world.createCollider(cd, sword);
      this.swordColliders.push(col);
      colliderInfo.set(col.handle, { fighter: this, kind: 'weapon', part: isBlade ? 'blade' : 'hilt', body: sword, self: SELF.weapon, ...(isBlade ? { cutHook: true } : {}) });
      // 부품 콜라이더는 기본 상자·공, partCollider가 있으면 전용 볼록 모양(적소검). 보이는 모양은 두 가지 방식으로 바꿀 수 있다:
      //  · spec.partMesh(idx, ...)가 있으면 그 부품만 곡도·외날 단면·휘어진 몸통 등으로 그린다 (없으면 상자·공 그대로)
      //  · 색이 null 이면 물리 파트만 두고 아예 그리지 않는다 — decorate 가 진짜 모양(곡도·반달칼)을 그리고
      //    group.userData.bladeMesh 로 알려 준다 (연구 세션 세이버·팔쉬온 방식)
      //  어느 쪽이든 콜라이더 치수와 겉보기 치수는 ~1cm 안 (약속: docs/weapon_shots 참고).
      // 등급 마감(finishTier): 겉면이 등급대로 읽히게 한다. 엑스칼리버 복제품만 finishTier를 따로 정해
      // 진품(레전드)과 똑같은 마감을 받는다 — 눈으로 구분이 안 돼야 해서.
      const finish = spec.finishTier ?? spec.tier;
      const pi = partIdx;
      const mesh = isolatedVisual(
        () => spec.partMesh?.(pi, isBlade, shape, color ?? 0x888888, weaponMatOpts(spec.material, isBlade, finish), o.look, finish) ?? shapeMesh(shape, color ?? 0x888888, weaponMatOpts(spec.material, isBlade, finish)),
        VISUAL_DRAWS_PER_PART,
      );
      mesh.position.set(pose?.x ?? 0, y, 0);
      if (pose?.rotZ) mesh.rotation.z = pose.rotZ;
      mesh.visible = color != null; // 색이 null 이면 물리 파트만 두고 그리지 않는다 (decorate 가 곡도·반달칼 같은 진짜 모양을 그린다)
      group.add(mesh);
      partIdx++;
      if (isBlade) {
        this.bladeColliders.push(col);
        this.bladeMesh = mesh; // 벨수록 피가 묻는다
        // 무기마다 다른 밑색 — bloodyBlade가 여기서부터 피 색으로 섞는다. partMesh 가 안 그리는 무기(hiddenParts 인 'blade' 부품 — 모르겐슈테른 철구)는
        //  재질이 없어 null 로 두고, 아래 decorate 가 group.userData.bladeMesh 로 진짜 메쉬와 밑색을 준다
        this.bladeBaseColor = mesh.material?.color.clone() ?? null;
      }
    }
    isolatedVisual(() => spec.decorate?.(group, o.look), 0);
    // 무기에 딸린 옷 · 차림 그림(환도 빈 칼집 — weapons.js dressWeapon): 질량 · 싸움 충돌 없음, 그림만 (샛별 저장소 10/21)
    if (spec.dressWeapon) isolatedVisual(() => spec.dressWeapon(this.groups.pelvis), 0);
    if (group.userData.bladeMesh) {
      this.bladeMesh = group.userData.bladeMesh; // decorate 가 칼날을 따로 그렸으면 피는 거기에 묻는다
      this.bladeBaseColor = this.bladeMesh.material.color.clone();
    }
    // 일본 칼 넷의 빈 칼집 (11/14 帯刀 ② — SECRET.iaiObiSaya · iai_obi.js): 골반 그림에 그림만 (질량 · 충돌 · 난수 없음). 칼날 그림을 재서 지으므로 칼 그림 뒤
    this.swordGroup = group;
    isolatedVisual(() => attachObiSaya(this, o.look), 0);
    scene.add(group);
    this.meshes.push({ rb: sword, group, kind: 'weapon' });
    this.sword = sword;
    this.gripJoint = world.createImpulseJoint(
      RAPIER.JointData.spherical({ x: 0.13, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), // 아래팔 앞끝(손목)
      this.bodies.farmS,
      sword,
      true,
    );
    this.gripConeOn();
    this.swordGroup = group;
    // 휘는 마디 무기(spec.flexible — 드루이드의 채찍): 덩굴 콜라이더를 마디 강체 8 개로 옮겨 단다(druid_whip.js). 칼 몸체에는 손잡이만 남는다 —
    //  기력 셈의 무기 질량은 옮기기 전 전체(0.77 kg), 아래 타격용 swordProps · 관성은 남은 손잡이 몸체 그대로(마디를 친 몫은 마디 자기 질량 — combat.js)
    const fullWeaponMass = sword.mass();
    if (spec.flexible) this.flexWeapon = attachDruidWhip(this, BIT.weapon);
    this.swordMass = spec.flexible ? fullWeaponMass : sword.mass();
    this.stamina.captureMass(this.swordMass); // 파손 전 질량 고정
    // 타격 계산용: 칼의 질량·주관성 모멘트(몸체 기준)와 손 기준 회전 관성
    const pI = sword.principalInertia();
    const pF = sword.principalInertiaLocalFrame();
    const lc = sword.localCom();
    this.swordProps = { m: sword.mass(), I: { x: pI.x, y: pI.y, z: pI.z }, frame: new THREE.Quaternion(pF.x, pF.y, pF.z, pF.w) };
    this.swordIhand = Math.max(pI.x, pI.z) + sword.mass() * lc.y * lc.y;
    this.swordCom = lc.y; // 손(칼 원점)에서 무게중심까지 (m)
    // 칼날 축(길이 방향, 비트는 축) 관성. driveSword()의 "날 세우기" 힘 세기는 롱소드
    // (코등이가 넓어 이 축 관성이 크다)를 기준으로 맞춰져 있어서, 코등이가 좁거나 칼날이
    // 얇은 무기(세이버·라이트세이버 등)는 그대로 쓰면 축이 팽이처럼 돈다. 실제 관성 비율만큼
    // 그 힘도 줄이거나 늘려 안정성을 맞춘다. 기본 롱소드는 그대로 1(원래 동작과 완전히 같음) —
    // TWIST_I_BASE는 반올림한 참고값이라 부동소수점이 완전히 같지 않을 수 있어 예외로 둔다.
    // 비율 그대로 쓰면 롱소드와 똑같은 반응(고유진동수·감쇠비)이 나와 안정적이다. 다만 무기에
    // 따라 이 비율이 너무 작으면(예: 카타나) 날을 세우는 힘이 약해져 짧은 휘두르기 동안 날이
    // 미처 정렬되지 못하는 경우가 있어, 그런 무기는 weapons.js의 controlOverrides.twistScale로
    // 개별 조정할 수 있게 한다 (없으면 실제 관성 비율 그대로).
    this.twistScale = spec.id === 'longsword' ? 1 : (this.weaponCfg.twistScale ?? pI.y / TWIST_I_BASE);
    // 무기별 날 세우기 힘 배율 (weapons.js twistK — 10/22 청강검 1.25, 사람 · AI 같음). 없으면 1 (지금 그대로)
    if (spec.twistK) this.twistScale *= spec.twistK;
    this.handTarget = new THREE.Vector3();
    this.tipPrev = null;
    this.tipVel = new THREE.Vector3();
    this.hitPointPrev = null;
    this.hitPointVel = new THREE.Vector3();

    // 다리가 체중을 싣는 걸음 (gait.js)
    this.gait = new Gait(this);

    this.applyPose(0);
  }

  get alive() {
    return this.state !== 'dead';
  }

  /** 다리 기능 (두 다리 평균) */
  get legHealth() {
    return (this.limbs.legF + this.limbs.legB) / 2;
  }

  /**
   * 다리가 몸을 못 받친다: 두 다리 평균(legHealth)이 0.25 아래 — 그리고 화산섬 용암에 탄 다리가 하나라도 같은 문턱(0.25) 아래면
   *  (멀쩡한 다리와 평균을 내서 탄 다리가 다시 서는 것만 막는다 — 샛별 37c8857b 그대로, 확인표 1460~). 용암에 덴 적 없으면(lavaBurn 없음) legHealth < 0.25 와 같다
   */
  get legsCannotSupport() {
    return this.legHealth < 0.25 || (!!this.lavaBurn && this.lavaBurn.legs.some((limb) => this.limbs[limb] < 0.25));
  }

  /**
   * 균형 흔들림 배율 (1 = 그대로) — 이 몸이 받는 '균형이 흔들리는 양'에 곱하는 오직 한 자리 (docs/strike/japanese_steady_2026-10-15.md · 확인표 1520~).
   *  지금은 유파 보법 '버티기'(사장님 10/15 '휘청·넘어짐 저항') 하나: 지금 걸음 값(gait.P — 손에 든 무기 유파의 걸음 칸)의 steady → 1 − steady (일본 0.25 → 0.75).
   *  곱하는 곳 둘: ① 무게중심이 발 밖으로 벗어난 몫 offBalance(updateFooting) — 휘청 걸음·서두름(GAIT.hurryFrom)·붙잡기 반사(gait levC)·
   *  발 디딤 잃음(offBalanceTime)·기준 막대 풀림이 모두 이 값을 읽는다 ② 맞아서 깎이는 휘청임 게이지(applyWound — balance ≤ 0 넘어짐).
   *  머리 맞아 주저앉음(타격 에너지 문턱)·다리가 못 버팀(legsCannotSupport)은 부상이라 곱하지 않는다.
   *  곁눈 베기 무릎 꺾기(combat.js buckleCheck — 부상이 아니라 균형의 일)는 그 확률에 곱한다 (10/21).
   *  steady 칸이 없는 유파(독일·무유파 …)(걸음 값이 GAIT 그 자체)은 1 → 두 곳 모두 곱하는 줄을 건너뛴다(지금 길 그대로).
   *  나중에 스태미너가 들어오면 여기에 곱한다 — 두 곳에 한꺼번에 걸린다.
   */
  get swayScale() {
    const s = BALANCE.schoolSteady ? this.gait?.P.steady : 0;
    return s > 0 ? 1 - s : 1;
  }

  /** 달아남 제동을 켤 만큼 몸이 발 밖으로 벗어났나: 유파 걸음에 fleeFrom 칸이 있으면(지금 일본 · 이탈리아 0.1 m) 버티기로 줄이기 앞의 거리로 그 값부터, 없으면 GAIT.hurryFrom 부터 (driveAid ⓔ) */
  fleeLeaving() {
    const from = this.gait.P.fleeFrom;
    return from > 0 ? this.offBalance / this.swayScale > from : this.offBalance > GAIT.hurryFrom;
  }

  /** 칼 든 팔 기능 */
  get armHealth() {
    return this.limbs.armS;
  }

  /** 피가 모자라거나 아프면 힘이 빠진다 (0~1) */
  get vigor() {
    const b = THREE.MathUtils.clamp((this.blood - VITALS.collapseBlood) / (VITALS.weakBlood - VITALS.collapseBlood), 0, 1);
    return Math.min(1, 0.35 + 0.65 * b) * this.painK;
  }

  /** 아픔이 근육 힘에서 빼는 몫 (vigor 의 뒤 곱 — 팔 · 칼 · 몸통). 받치는 다리의 근육 몫(legMuscle — step)은 이 몫만 되돌린다: 두 곳이 같은 식을 읽게 한 자리에 둠 */
  get painK() {
    return 1 - 0.4 * Math.min(1, this.pain);
  }

  get pelvisPos() {
    return toV(this.bodies.pelvis.translation()).clone();
  }

  /** 칼날 위의 한 지점(0=손잡이, 1=칼끝)의 월드 좌표 */
  bladePoint(t, out = new THREE.Vector3()) {
    if (this.flexWeapon) return this.flexWeapon.point(t, out); // 휘는 마디 무기: 덩굴 마디를 따라 (0 = 덩굴 시작, 1 = 끝)
    const p = this.sword.translation();
    rot(this.sword, _q1);
    return out.set(0, this.weaponCfg.hiltLength + this.weaponCfg.bladeLength * t, 0).applyQuaternion(_q1).add(_v1.set(p.x, p.y, p.z));
  }

  /** 몸 기준 앞 방향(수평) */
  forward(out = new THREE.Vector3()) {
    return out.set(Math.cos(this.heading), 0, -Math.sin(this.heading));
  }

  /** 몸 기준 오른쪽 방향(수평) */
  right(out = new THREE.Vector3()) {
    return out.set(Math.sin(this.heading), 0, Math.cos(this.heading));
  }

  /** AI 반응 시간 (10/21 AI_REACT): 바라볼 지점(faceTarget)을 매 스텝 적어 두고 AI_REACT.face s 전 것을 돌려준다(기록이 그보다 짧으면 가장 오래된 것) */
  reactTarget(dt) {
    if (this.foes?.includes(this.foe)) return this.reactTargetFoes(dt); // 2:2 (10/29): 상대마다 기록 — 1:1 은 this.foes 가 없어 아래 예전 길
    const h = (this._react ??= { t: 0, buf: [] });
    h.t += dt;
    h.buf.push({ t: h.t, x: this.faceTarget.x, z: this.faceTarget.z });
    const want = h.t - AI_REACT.face;
    while (h.buf.length > 1 && h.buf[1].t <= want) h.buf.shift();
    return h.buf[0];
  }

  /** 2:2 (10/29 — 상대를 알고 보는 반응 시간): 상대 편 모두의 골반 자리를 매 스텝 상대마다 적고, 지금 상대의 face s 전 자리를 돌려준다.
   *  상대를 바꿔도 옛 상대 자리 쪽으로 face s 동안 돌지 않는다 — 새 상대의 face s 전 자리부터 본다(그 상대도 늘 적어 두었으므로) */
  reactTargetFoes(dt) {
    const h = (this._reactFoes ??= { t: 0, bufs: new Map() });
    h.t += dt;
    const want = h.t - AI_REACT.face;
    for (const g of this.foes) {
      let buf = h.bufs.get(g);
      if (!buf) h.bufs.set(g, (buf = []));
      const p = g.bodies.pelvis.translation();
      buf.push({ t: h.t, x: p.x, z: p.z });
      while (buf.length > 1 && buf[1].t <= want) buf.shift();
    }
    return h.bufs.get(this.foe)[0];
  }

  // 상대 쪽으로 몸을 천천히 돌린다 (한 번에 휙 돌지 못하게 회전 속도 제한)
  updateHeading(dt) {
    if (this.state === 'stand' || this.state === 'getup' || this.state === 'kneel') {
      if (this.faceTarget) {
        const p = this.bodies.pelvis.translation();
        // AI 반응 시간(AI_REACT): face s 전의 상대 자리를 본다. 길목 점을 보는 동안(faceField — 생사전 전용 맵에서 막이 너머 상대를 두고 길목으로 감)은 그 점을 곧장 —
        //  12/13 전엔 셋 이상 판(reactTargetFoes — 상대 골반 기록)이 이 점을 버려 벽 너머 상대를 쳐다보며 옆걸음질했다 (사장님 12/13 'ai들이 실제 벽으로 인식 못 하는 듯'). 기록은 늘 이어 적음
        const rt = this.aiControlled && AI_REACT.on ? this.reactTarget(dt) : null;
        const tg0 = rt && !this.faceField ? rt : this.faceTarget;
        const tg = this.pickup?.face ?? tg0; // 떨어진 칼을 줍는 동안(웅크려 손을 뻗는 동안만)은 칼 쪽으로 (src/pickup.js)
        const rf = this.run?.back ? runFace(this) : null; // 뛰는 동안은 뛰는 쪽을 봄 (11/18 — src/run.js · 빠르기는 아래 그대로) · 뛰다 멈춰 줄어드는 동안은 가는 쪽 (11/20)
        const want = rf ?? Math.atan2(-(tg.z - p.z), tg.x - p.x);
        let diff = want - this.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const maxTurn = BODY.turnSpeed * this.muscle * dt;
        let turn = THREE.MathUtils.clamp(diff, -maxTurn, maxTurn);
        // 다리가 체중을 싣는 걸음: 딛은 발은 땅에 붙어 있어서, 엉덩이가 비틀 수 있는 만큼만 몸을 돌린다 (그 다음은 발을 돌려 딛는다)
        if (this.gait?.active && this.state === 'stand') turn = this.gait.limitTurn(turn);
        this.heading += turn;
      }
    } else {
      // 쓰러져 있는 동안에는 골반이 실제로 향한 방향을 따라간다 (일어날 때 몸이 비틀리지 않게)
      rot(this.bodies.pelvis, _q1);
      const f = _v1.set(1, 0, 0).applyQuaternion(_q1);
      if (Math.hypot(f.x, f.z) > 0.3) this.heading = Math.atan2(-f.z, f.x);
    }
    this.yaw.setFromAxisAngle(UP, this.heading);
  }

  /**
   * 칼의 한 지점(칼날 길이 비율 t)을 쳤을 때 손이 받는 충격의 비율 (0 = 타격 중심, 손이 울리지 않음).
   * 손(칼자루)을 축으로 도는 강체: 1 − a·b/k² (a = 손~무게중심, b = 무게중심~맞은 점, k = 무게중심 기준 회전 반경)
   */
  swordSting(t) {
    const p = this.swordProps;
    if (!p) return 0.5;
    const a = this.swordCom;
    const b = this.weaponCfg.hiltLength + t * this.weaponCfg.bladeLength - a;
    const k2 = Math.max(p.I.x, p.I.z) / p.m;
    return Math.min(1.3, Math.abs(1 - (a * b) / k2));
  }

  /** 검술 자세 지도를 얼마나 따를지 (검술 보정 0 → 0, 약 0.4 → 0.64, 보통 이상 → 1) */
  guardWeight(s = this.skill.level) {
    return Math.min(1, s * 1.6);
  }

  /**
   * 보정 v2 날것 매핑 반지름 (fix2 B): 패드 → 손 매핑을 칼 어깨 S 둘레로 한 배수 k(s) 로 줄인다 (모양 그대로, 구에 자르기 없음).
   *  옛 보정은 쉼 자세(SKILL.homeGuard)에서 자세 지도 손으로 팔꿈치를 굽혀 두는데, 날것 매핑은 그 자리를 팔 길이(ARM 0.57 m) 너머에 둬서
   *  armIK 가 팔을 곧게 편다(10/1 탐침: 쉼 팔꿈치 16° 대 46°). 그래서 쉼 손 목표가 어깨에서 옛 보정 쉼과 같은 거리에 오게 한다:
   *   k(s) = |옛 쉼 손 목표(s) − 옛 쉼 어깨(s)| / |날것 쉼 손 목표 − v2 쉼 어깨|
   *   옛 쉼 손 목표 = 날것.lerp(guardAt(homeGuard).hand, gw(s))           (driveSword 옛 줄, gw = guardWeight(s) 그대로 부름)
   *   옛 쉼 어깨 = armIK 의 S 를 옛 길이 명령하는 가슴 자세로 돌린 자리: yaw −G.chestYaw·gw·holdAmount + (1 − gw)·몸 돌림, 숙임 G.pitch·gw
   *               (updateBodyPose 옛 가지 + applyPose, 쉼 = 휘두르지 않음 → amp = SKILL_BODY.holdAmount)
   *   v2 쉼 어깨 = S 를 v2 쉼 몸 돌림 −homeGuard.x·BODY_TURN 으로 돌린 자리 (v2 가지는 숙임 0) = 배수의 가운데(고정점)
   *  s → 0 이면 gw → 0 이라 두 거리가 같아져 k → 1 (v2 0 은 맨 팔 그대로). 자세표(guardPose.table·oneHand)가 바뀌면 다시 잰다.
   *  돌려주는 c = { k, S (가운데, 몸 틀 m), r (반지름 m) }
   */
  corrScale(s) {
    const gp = this.guardPose;
    const c = (this._corrK ||= { s: NaN, S: new THREE.Vector3() });
    // 배수의 잣대 표 (10/31 — 사장님 11/01 결정): 앞무게 틀(대검)은 유파 자세표가 쉼 자리 칸을 덮기 전 무기 틀 표(guards.js applySchoolGuardTable frameTable)로 잰다.
    //  비기가 도는 동안(skill.sec — 싱지르 등 대본이 손 길을 쥠)은 덮은 표 그대로 (11/01 — 비기 길은 10/10 ~ 10/31 배수 위에서 맞춘 값: 대검 배수로 재면 싱지르 손목 교정 · 어깨 범위 밖이 늘었음)
    //  고유 공격 길게 누름 · 감기 · 강화 동작이 도는 동안(skill.uniq — 정수리 가르기 B4 누름 'press' · 메기 'wind' · running)도 그대로 (11/01 — 같은 까닭: B4 내려침 첫 상처 자리가 바뀜)
    const scripted = scriptedMove(this);
    const useFrame = this.swordArt?.frame === 'heavy' && !scripted;
    // 한손 찌르기 칼(이탈리아 무기 — 레이피어 · 달타냥 · 발리사르다 · 파펜하이머)의 잣대 (11/12 — 사장님 11/12 '이탈리아 무기들 여전히 팔이 잘 안펴져 … 오른쪽으로 안 펴지는'
    //  · docs/strike/arm_reach_audit_2026-11-12.md): 무기별 바탕 표(한손 찌르기 표 — 싸움 방식 one:thrust 표 · 이탈리아 자세표가 쉼 자리 칸을 옆으로 60° 선 3번 자세로 덮기 전)로 잰다.
    //  덮은 표로 재면 날것 매핑이 가슴 돌림 57.5° 로 돌고(다른 한손 칼 24.5°) 배수가 0.60(0.71) — 패드 오른쪽 끝이 앞 가운데(손이 칼 어깨보다 안쪽)로 · 가운데가 가슴 왼쪽으로 · 왼쪽 끝이 가슴 뒤로 가고 ·
    //  어느 쪽으로 끌어도 팔꿈치가 89 ~ 103° 굽은 채(뻗음 0.62 ~ 0.71). 비기 · 고유 공격이 도는 동안은 덮은 표 그대로(위 대검과 같은 규칙)
    const useBase = this.swordArt?.frame === 'one' && this.swordArt?.style === 'thrust' && !!this.swordArt?.baseTable && !scripted;
    // 동방 한손 칼(중국 무기 일곱)의 잣대 (11/12 — 사장님 11/12 '셋 다 진행해.' · docs/strike/arm_real_2026-11-12.md): 10/10 동방 자세표가 쉼 자리 칸을 덮기 전 무기 틀 표(한손 틀)로 잰다 —
    //  덮은 표로 재면 배수 0.666(다른 한손 칼 0.712)이라 어느 쪽으로 끌어도 한손 칼 가운데 가장 덜 뻗음(0.69 ~ 0.82). 일본 두손은 그대로 · 비기 · 고유 공격 동안은 덮은 표 그대로 (위 규칙)
    const useEast = this.swordArt?.frame === 'one' && this.swordArt?.tradition === 'chinese' && !scripted;
    if (c.s === s && c.table === gp.table && c.oneHand === gp.oneHand && c.useFrame === useFrame && c.useBase === useBase && c.useEast === useEast) return c;
    const [hx, hy] = SKILL.homeGuard;
    const raw = rawHand(hx, hy, _cs1);
    _csG.table = (useBase && this.swordArt.baseTable) || ((useFrame || useEast) && gp.table?.frameTable) || gp.table;
    _csG.oneHand = gp.oneHand;
    const G = guardAt(hx, hy, _csG);
    const gw = this.guardWeight(s);
    const turn = -hx * BODY_TURN;
    const old = _cs2.copy(raw).lerp(_v6.set(G.hand[0], G.hand[1], G.hand[2]), gw);
    const sh = _cs3.set(ARM.shoulder[0], ARM.shoulder[1], this.side * ARM.shoulder[2]);
    const shOld = _cs4.copy(sh).applyAxisAngle(Z_AXIS, -G.pitch * gw).applyAxisAngle(UP, -G.chestYaw * gw * SKILL_BODY.holdAmount + (1 - gw) * turn);
    // 한손 무기 (guardPose.oneHand, 사장님 탐색판 3·4차 '나뭇가지 기본 자세가 몸통 오른쪽으로 쭉 편 것처럼'): 옆으로 선 한손 자세를 날것 매핑의 바탕으로.
    //  선 자세 = 옛 보정 쉼(homeGuard)의 한손 자세표 몸 돌림 그대로 (updateBodyPose 옛 가지: 가슴 −G.chestYaw·gw·holdAmount, 골반 그 0.5 몫). 새 수 없음.
    //  날것 매핑을 그 가슴 yaw 로 돌려(가슴 틀에서 읽어) 칼 든 어깨가 앞으로 나온 몸 앞에 손이 오고, 배수 k 의 가운데도 그 어깨다. 두손은 0 (예전 그대로)
    c.stC = gp.oneHand ? -G.chestYaw * gw * SKILL_BODY.holdAmount : 0;
    c.stP = gp.oneHand ? -G.pelvisYaw * PELVIS_SHARE * gw * SKILL_BODY.holdAmount : 0;
    if (c.stC) raw.applyAxisAngle(UP, c.stC);
    c.S.copy(sh).applyAxisAngle(UP, c.stC ? turn + c.stC : turn);
    c.r = old.distanceTo(shOld);
    c.k = c.r / raw.distanceTo(c.S);
    c.s = s;
    c.table = gp.table;
    c.oneHand = gp.oneHand;
    c.useFrame = useFrame;
    c.useBase = useBase;
    c.useEast = useEast;
    return c;
  }

  /**
   * 보정 v2 순서 결합 (fix2 A): 패드 (x, y) 가 명령하는 손 목표 T (padHand, x 는 closeReach 로 자름 — driveSword 와 같음) 에 대해, 가슴 yaw 가
   *  psi0 (v2 가지의 총 가슴 명령 = 몸 돌림 −x·BODY_TURN) 일 때 칼 어깨가 T 에 닿지 못하면 그 넘침 각 δ (rad, 몸 틀 yaw 와 같은 부호)를 돌려준다. 0 = 닿음.
   *  가슴 yaw ψ 에서 armIK 는 T 를 가슴 틀 Ry(−ψ)·T 로 보고 어깨 S(ARM.shoulder) 에서 푼다 → 위팔 u 는 armIK 식 그대로 (armU, 같은 IK_POLE·IK_DMIN·IK_MARGIN).
   *   (1) 들림 면 (밧줄): 밧줄 두 개가 거는 반공간 u·n ≥ 0 (n = 면 끝 − 90 · 시작 + 90 쪽 수평, shoulderOn 과 같은 식).
   *       끝(몸 앞 가로지름) 쪽을 넘으면 칼 든 어깨를 앞으로(+side), 시작 쪽을 넘으면 뒤로(−side) 튼다
   *   (2) 팔 길이 (옆으로만): 어깨–T 수평 거리가 그 높이의 수평 팔 길이 √(L² − Dy²) (L = ARM.upper + ARM.fore, |Dy| ≥ L 이면 0) 를 넘으면 T 쪽으로
   *  δ = 조건이 막 풀리는 가장 작은 각: 괄호 [0, δₑ] 를 TURN_BISECT 번 이분. δₑ = 그 방향으로 돌 때 조건이 가장 덜 걸리는 각 (기하 괄호, 자르기 아님):
   *   - 팔 길이·바깥 목표(|T 수평| ≥ |S 수평|)의 들림 면: δ* = 어깨가 T 의 수평 방향을 바로 보는 각. 거기서 수평 거리가 가장 짧고, 어깨 → T 방향은
   *     0° 쪽으로 한 방향으로 돈다(T 가 어깨를 품은 원 위를 돈다)
   *   - 안쪽 목표(|T 수평| < |S 수평|, 맞붙어 closeReach 로 당긴 손)의 들림 면: δ* 에서는 T 가 어깨와 가슴 가운데 사이라 팔이 몸 안쪽(180°)을 향해
   *     다시 나쁘다. 어깨 → T 방향이 가장 바깥으로 오는 곳은 T 의 원에 닿는 접선: δₜ = δ* − acos(|T 수평| / |S 수평|) (0 이하면 그쪽으로 트는 것이 돕지 못함 → 0)
   *  δₑ 에서도 안 풀리면(트는 것으로 다 닿지 못함) δₑ 를 돌려준다: 가장 덜 넘치는 데까지 튼다 (0 으로 끄면 풀리는 이웃 패드와 수십 도 뜀).
   *  두 조건이 다 걸리면 큰 쪽. 크기·빠르기는 부르는 쪽 follow(SKILL_BODY 빠르기·holdSpeed 몫)·관절·근육이 정한다
   */

  corrTrunkTurn(x, y, s, psi0) {
    const T = this.padHand(x, y, s, _ct1);
    T.x = Math.min(T.x, this.closeReach());
    const side = this.side;
    const sh = _ct2.set(ARM.shoulder[0], ARM.shoulder[1], side * ARM.shoulder[2]);
    const L = ARM.upper + ARM.fore;
    // 어깨가 T 의 수평 방향을 보는 가슴 yaw (몸 틀 yaw: 방향 h = atan2(−z, x) 가 h + ψ 로 돈다). 어깨 방향 = atan2(−sh.z, sh.x)
    const face = Math.atan2(-T.z, T.x) - Math.atan2(-sh.z, sh.x);
    const towards = (dir) => {
      let a = (face - psi0) * dir;
      a -= 2 * Math.PI * Math.floor(a / (2 * Math.PI)); // [0, 2π): dir 쪽으로 도는 양
      return a;
    };
    const tc = (psi) => _ct3.copy(T).applyAxisAngle(UP, -psi); // 가슴 틀 T
    const rS = Math.hypot(sh.x, sh.z);
    const rT = Math.hypot(T.x, T.z);
    const solve = (dir, bad, hi0) => {
      if (!bad(psi0) || hi0 <= 0) return 0;
      if (bad(psi0 + dir * hi0)) return dir * hi0;
      let lo = 0;
      let hi = hi0;
      for (let i = 0; i < TURN_BISECT; i++) {
        const mid = 0.5 * (lo + hi);
        if (bad(psi0 + dir * mid)) lo = mid;
        else hi = mid;
      }
      return dir * hi;
    };
    let best = 0;
    if (this.shoulderRopes?.length) {
      const [p0, p1] = HUMAN.shoulderPlane;
      // 밧줄 밖 = 두 반공간 중 하나라도 u·n < 0 (n 은 shoulderOn 의 rope(c) 방향) = 면 각 φ 가 [p0, p1] 밖 (밖이 아니면 null)
      const phiOut = (psi) => {
        const u = armU(tc(psi), sh, side, _ct4, bodyArm(this));
        const outside = [p1 - 90, p0 + 90].some((c) => Math.sin(c * HD) * u.x + side * Math.cos(c * HD) * u.z < 0);
        return outside ? Math.atan2(u.x, side * u.z) / HD : null;
      };
      const up = (phi) => phi - p1 - 360 * Math.floor((phi - p1) / 360); // p1 에서 위로 φ 까지 [0, 360)
      const down = (phi) => p0 - phi - 360 * Math.floor((p0 - phi) / 360); // φ 에서 위로 p0 까지 [0, 360)
      const phi0 = phiOut(psi0);
      if (phi0 !== null) {
        // 두 방향 다 푼다. +side(칼 든 어깨 앞으로): φ 가 줄어 p1 로 들어온다 → 아직 = 밖이고 p1 에서 위로 잰 각이 쐐기 밖 호의 가운데(half) 또는
        //  φ0 중 먼 쪽 안 (들어왔다 p0 로 다시 나간 φ 는 '아직' 이 아님). −side(뒤로): φ 가 늘어 p0 로 들어온다 → 거울. 넘침 = 들어올 끝까지의 각.
        //  φ0 가 그 쪽 반이면 예전 판정(가운데로 나눔) 그대로. 풀리는 쪽 중 작은 각, 둘 다 못 풀면 δₑ 에서 덜 넘치는 쪽
        //  (안쪽 목표는 φ 가 가운데 너머여도 실제로 풀리는 쪽을 고른다)
        const half = (360 - (p1 - p0)) / 2;
        // δₑ: 바깥 목표 δ*, 안쪽 목표 접선 δₜ. 반 바퀴(π) 너머는 다른 방향으로 덜 돌아 닿는 같은 가슴 방향이라 괄호를 π 에서 끊는다 (기하)
        const end = (dir) => Math.min(Math.PI, towards(dir) - (rT < rS ? Math.acos(rT / rS) : 0));
        const ways = [
          { dir: side, gap: up },
          { dir: -side, gap: down },
        ];
        let pick = null;
        for (const w of ways) {
          const g0 = w.gap(phi0);
          const left = (psi) => {
            const phi = phiOut(psi);
            return phi === null || w.gap(phi) > Math.max(g0, half) ? 0 : w.gap(phi);
          };
          const e = end(w.dir);
          const turn = solve(w.dir, (psi) => left(psi) > 0, e);
          const v = e > 0 ? left(psi0 + turn) : g0;
          if (!pick || v < pick.v || (v === pick.v && Math.abs(turn) < Math.abs(pick.turn))) pick = { turn, v };
        }
        best = pick.turn;
      }
    }
    const Dy = T.y - sh.y;
    const Lh = Math.sqrt(Math.max(0, L * L - Dy * Dy));
    const far = (psi) => {
      const t = tc(psi);
      return Math.hypot(t.x - sh.x, t.z - sh.z) > Lh;
    };
    const dir = Math.sin(face - psi0) >= 0 ? 1 : -1; // T 쪽으로 짧게 도는 방향
    const d3 = solve(dir, far, towards(dir));
    if (Math.abs(d3) > Math.abs(best)) best = d3;
    return best;
  }

  /** 보정 v2 패드 → 손 목표 (몸 틀, 가슴 원점): 날것 매핑을 corrScale 배수로 (driveSword 의 v2 줄과 같은 식). skill.js pad*·updateBodyPose 순서가 쓴다 */
  padHand(x, y, s, out) {
    rawHand(x, y, out);
    const c = this.corrScale(s);
    if (c.stC) out.applyAxisAngle(UP, c.stC); // 한손: 옆으로 선 가슴 틀 (corrScale)
    return corrMap(this, out, c, x, y);
  }

  /** 패드 (x, y) 가 휘두르는 동안 명령하는 손 목표·칼끝 방향 (몸 틀, 가슴 원점 — driveSword 의 날것 줄과 같은 식: 보정 v2 면 padHand, 칼끝 = guardDir).
   *  쉼 무게·자세 지도 섞기·덧씌우기는 넣지 않는다. 중국 빠른 연환(secret_instant.js requestCombo)이 기술 길의 패드를 운동학 길로 옮길 때 읽는다 */
  padPose(x, y, outH, outD) {
    const sv = this.skill.level;
    if (this.skill.corr === 'v2' && sv > 0) this.padHand(x, y, sv, outH);
    else rawHand(x, y, outH);
    return outD.set(...guardDir(x, y, !!this.guardPose?.oneHand)).normalize();
  }

  /** 패드 (x, y) 가 명령하는 손 목표·칼끝 방향 — driveSword 의 쉼 무게·덧씌우기 앞 줄과 같은 식 (보정 v2 = padPose, 옛 보정 = 날것.lerp(자세 지도, gw)).
   *  죽음의 일격(mordschlag.js)이 시작 자세 패드의 칼끝 겨눔을 잴 때 읽는다. 자세 지도는 제 scratch 로 부른다 (guardPose 를 건드리지 않는다) */
  strokeCommand(x, y, outH, outD) {
    if (this.skill.corr === 'v2' && this.skill.level > 0) return this.padPose(x, y, outH, outD);
    rawHand(x, y, outH);
    outD.set(...guardDir(x, y, !!this.guardPose?.oneHand));
    const gw = this.guardWeight();
    if (gw > 0) {
      const S = (this._strokeG ||= {});
      S.table = this.guardPose.table;
      S.oneHand = this.guardPose.oneHand;
      const G = guardAt(x, y, S, null);
      outH.lerp(_v6.set(G.hand[0], G.hand[1], G.hand[2]), gw);
      outD.lerp(_v6.set(G.dir[0], G.dir[1], G.dir[2]), gw);
      if (outD.lengthSq() < 0.04) outD.set(G.dir[0], G.dir[1], G.dir[2]);
    }
    return outD.normalize();
  }

  /** 막기 가로막기 (11/17 — config AI_INTERCEPT · ai_intercept.js): 패드 (x, y) 가 지금 명령할 손 목표 · 칼끝 방향 (몸 틀 · 가슴 원점). 보정 v2 면 driveSword 의 쉼 무게(bodyPose.idle) 섞기까지 —
   *  padPose 를 옛 보정의 명령(날것.lerp(자세 지도, gw))쪽으로 wi 만큼 (driveSword 와 같은 식). 덧씌우기 · 마무리 · 칼 기울기 덧칸은 넣지 않는다. 읽기만 */
  padCommand(x, y, outH, outD) {
    const sv = this.skill.level;
    if (!(this.skill.corr === 'v2' && sv > 0)) return this.strokeCommand(x, y, outH, outD);
    this.padPose(x, y, outH, outD);
    const wi = THREE.MathUtils.clamp(this.bodyPose.idle, 0, 1);
    if (wi > 0) {
      const S = (this._strokeG ||= {});
      S.table = this.guardPose.table;
      S.oneHand = this.guardPose.oneHand;
      const G = guardAt(x, y, S, null);
      const gw = this.guardWeight();
      const oh = rawHand(x, y, _pcH).lerp(_v6.set(G.hand[0], G.hand[1], G.hand[2]), gw);
      const od = _pcD.set(...guardDir(x, y, !!this.guardPose?.oneHand)).lerp(_v6.set(G.dir[0], G.dir[1], G.dir[2]), gw);
      if (od.lengthSq() < 0.04) od.set(G.dir[0], G.dir[1], G.dir[2]);
      outH.lerp(oh, wi);
      outD.lerp(od.normalize(), wi);
    }
    return outD.normalize();
  }

  /**
   * 몸의 자세 목표 (골반·가슴 틀기, 숙이기, 낮추기). 손가락 입력을 "거르기 전" 값으로 곧바로 따라가서
   * 손(걸러진 값)보다 먼저 움직인다 → 골반 → 가슴 → 팔 → 칼 순서로 힘이 이어진다 (실제 베기의 순서).
   */
  updateBodyPose(dt) {
    if (this.stamina.retimeBody) dt *= this.stamina.attackSpeed;
    const sk = this.skill;
    const aimCommand = this.stamina.retimeBody ? sk.aim : sk.aimRaw;
    const gw = this.guardWeight();
    const G = guardAt(aimCommand.x, aimCommand.y, this.bodyGuard, this.finish, sk.thrustPose);
    const bp = this.bodyPose;
    const bv = this.bodyPoseVel;
    // 딱 멈추는(임계 감쇠) 2차 필터: 출발도 멈춤도 매끄럽다 (1차 필터는 출발 순간 속도가 튄다)
    const follow = (key, target, w) => {
      bv[key] += (w * w * (target - bp[key]) - 2 * w * bv[key]) * dt;
      bp[key] += bv[key] * dt;
    };
    // 벨 때는 온몸을 크게, 자세만 고칠 때는 팔 위주로 (몸통을 조금만, 느리게 튼다) → 자세를 옮길 때마다 몸이 춤추지 않게
    const act = sk.activity;
    const amp = SKILL_BODY.holdAmount + (1 - SKILL_BODY.holdAmount) * act;
    const spd = SKILL_BODY.holdSpeed + (1 - SKILL_BODY.holdSpeed) * act;
    const s = sk.level;
    let arc = 0; // 몸의 호 몫(rad): 순서 결합 ex 가 보는 turn 에는 넣지 않는다 — ex 는 '손이 닿는 데 필요한 만큼' 으로 되돌리는 보정이라 호를 상쇄한다(10/8 03:55 dbg)
    if (BODY.trunkArc > 0 || BODY.trunkFollow > 0) {
      // 획 방향 = 손 목표 속도의 가로 성분(부드러운 부호: |vx| 0.5 m/s 에서 ±1, 세로 획은 0 근처). 가로로 움직이는 동안만 갱신 — 손가락이 끝 자리에 서면(follow-through 가 필요한 바로 그때) 마지막 방향을 지킨다
      const vx = sk.vel.x;
      if (sk.swinging && Math.abs(vx) > 0.3) this.swingDir = THREE.MathUtils.clamp(vx / 0.5, -1, 1);
      else if (!sk.swinging && act < 0.05) this.swingDir = 0;
      this.swingAct = act;
      // WA2 몸의 호 v2(10/8 13:30, WA5 에서 고침): 휘두르는 동안 자세 지도의 몸 돌림 기울기(−x·0.35)를 (1 + trunkArc·activity) 배로 — 호는 손가락 자리 x 그 자체에 비례하고(획 시작점 x0 와 무관)
      //  획의 가운데(x = 0)에서 0 이다: 오른쪽에서 감았으면 몸이 오른쪽으로 코일됐다가 베며 풀려 왼쪽으로 넘어간다 → 칼이 지나가는 호가 지도와 같은 자리를 가운데로 넓어져 **베는 자리가 그대로**다.
      //  전 판(x0 기준 변위, 10/8 03:40~13:00)은 호 전부가 베는 쪽에 쌓여 칼이 지도보다 0.6~1 rad 앞서 돌았다 — AI 첫 베기 25/30 → 6/30, 옆으로 0.17 m 빗나감(설계 §2j).
      //  획 구분(x0 재포착·arcHold 이월·가로→세로 전환·감아 올리기 예외)은 전부 필요 없어졌다. 숙련도 s 를 곱하지 않는다: 보정이 아니라 몸의 휘두름(ex 와 같은 뜻)
      if (BODY.trunkArc > 0) arc += -sk.aim.x * BODY.trunkArc * act * BODY_TURN;
      // WA2-2 follow-through(BODY.trunkFollow): 칼(머리)이 겨눔보다 획 방향으로 **뒤처진** 각(aimLagBehind, driveSword 가 부호 있게 잰다 — 앞서 넘어간 칼엔 0)만큼 획 방향으로 몸을 더 돌려 둔다 —
      //  손이 끝 자리에 닿아도 무거운 머리가 따라올 때까지 몸이 멈추지 않는다. 머리가 따라오면 저절로 사라진다. 전 판은 부호 없는 각이라 호가 칼을 지도보다 앞세운 것까지 '뒤처짐' 으로 읽어
      //  몸을 더 돌렸다(되먹임: AI 사선 베기 가슴 1.5 rad, 10/8 13:20 추적). activity 를 곱해 쉼 자세의 뒤처짐은 안 센다
      if (BODY.trunkFollow > 0 && this.aimLagBehind > 0) arc += -(this.swingDir || 0) * BODY.trunkFollow * this.aimLagBehind * act * BODY_TURN;
      this.arcLast = arc;
    }
    if (sk.corr === 'v2' && s > 0) {
      // 보정 v2 (설계 '순서와 정렬'): 자세표 몸 목표 없음. 오늘 끔의 몸 돌림(−x·0.35, applyPose 1510 의 수)을 거르기 전 aimRaw 로
      //  골반 s·0.5(620 의 골반 몫)·가슴 s 만큼 먼저 따라간다 → 골반 → 가슴 → 손(걸러진 aim) → 칼끝 순. 숙이기·낮추기 0
      // WA2 몸의 호(BODY.trunkArc, 10/8): 획 시작 때의 손가락 가로 자리 x0 를 잡아 두고, 휘두르는 동안 (x − x0)·trunkArc·activity 만큼 몸 돌림 명령을 더 튼다 —
      //  쉼·자세 고치기(activity 0)와 trunkArc 0 은 오늘 그대로. 골반(0.5 몫)·가슴(1)·순서 결합 ex 모두 같은 turn 을 보므로 비율은 그대로, 크기만 커진다.
      const turn = -aimCommand.x * BODY_TURN;
      // 순서 결합 (fix2 A, 엉덩이가 손보다 먼저): 거르기 전 패드가 명령하는 손 목표에 칼 어깨가 닿지 못하면(들림 면 밖·팔 길이 밖) 그 넘침 각만큼
      //  가슴을 더 틀고 골반이 같은 몫(PELVIS_SHARE)을 받는다. 손이 필요로 하는 만큼 통째로(s 를 곱하지 않음: 어느 단계든 손은 손가락이 간 곳으로).
      //  자르기 없음 — 척추 ±45°(HUMAN.spineTwist)·applyPose 비틀림 ±0.8·근육이 막는다. 빠르기는 아래 follow 의 SKILL_BODY.pelvis·chest × spd 재사용
      //  (휘두르지 않을 때 spd = SKILL_BODY.holdSpeed 0.3 → 가슴 26·0.3 = 7.8 rad/s 로 손 거르기 SKILL.aimFilter 14 rad/s 보다 느려, 느린 끌기에선 몸이 손 목표 뒤에 온다: 10/1 검토 F2, 사장님 확인 거리)
      // 한손 무기: 옆으로 선 자세(corrScale stC·stP = 옛 쉼의 한손 자세표 몸 돌림)를 바탕으로 더한다. 가슴 총 명령도 그만큼 (순서 결합의 ψ0)
      const cs = this.corrScale(s);
      const ex = this.corrTrunkTurn(aimCommand.x, aimCommand.y, s, cs.stC ? turn + cs.stC : turn);
      let pT = s * PELVIS_SHARE * turn + PELVIS_SHARE * ex + PELVIS_SHARE * arc;
      let cT = s * turn + ex + arc;
      if (cs.stC) {
        pT += cs.stP;
        cT += cs.stC;
      }
      let piT = 0;
      let dT = 0;
      // 찌르기 몸 돌림은 명령(손·칼끝과 같다): thrustPose 몸 값을 th.w·s 로 덧씌운다 (오늘은 bodyGuard × gw)
      const th = sk.thrustPose;
      const kt = th.w * s;
      if (kt > 0) {
        pT += (-th.pelvisYaw * 0.5 * amp - pT) * kt;
        cT += (-th.chestYaw * amp - cT) * kt;
        piT += (th.pitch - piT) * kt;
        dT += (th.drop - 0.06 - dT) * kt;
      }
      // 고유 동작 강화의 몸 (10/14 — unique_assist.js skill.uniqBody · 11/19 A7 부터 AI 도 ai.js uniqBodyTick · 없으면 null 이라 그대로): 덧씌우기 칸 몸 값과 같은 꼴로 더한다(골반은 절반).
      //  손 목표·칼끝 방향은 건드리지 않는다 — 궤적은 손가락
      const ub = sk.uniqBody;
      if (ub) {
        pT += -ub.pelvisYaw * 0.5;
        cT += -ub.chestYaw;
        piT += ub.pitch;
        dT += ub.drop;
      }
      const ob = this.okoriBody; // 오코리 (11/17 — AI 몸 · 사람 몸은 null): 같은 꼴로 더함
      if (ob) {
        pT += -ob.pelvisYaw * 0.5;
        cT += -ob.chestYaw;
        piT += ob.pitch;
        dT += ob.drop;
      }
      const wb = this.bwBody; // 뒤 박차기 헛침 경직 끌려감 (11/19 — burst_whiff.js bwTick · 사람 · AI 같음 · 굳지 않았으면 null): 같은 꼴로 더함
      if (wb) {
        pT += -wb.pelvisYaw * 0.5;
        cT += -wb.chestYaw;
        piT += wb.pitch;
        dT += wb.drop;
      }
      // 마무리(쓰러진 상대 내려찍기)만 자세 당김 예외 (사장님 9/30 23:40): FINISH_GUARDS 몫만(finishAt, 보통 자세표·찌르기 덧씌우기 없음)을
      //  s·(마무리 무게 몫, fin.amt 포함) 로 명령
      if (this.finish.amt > 0) {
        const F = finishAt(aimCommand.x, aimCommand.y, _finB, this.finish, this.bodyGuard);
        const kf = s * F.share;
        if (kf > 0) {
          pT += (-F.pelvisYaw * 0.5 * amp - pT) * kf;
          cT += (-F.chestYaw * amp - cT) * kf;
          piT += (F.pitch - piT) * kf;
          dT += (F.drop - 0.06 - dT) * kf;
        }
      }
      // 쉼 무게 (사장님 탐색판 2차 10/1 14:30): skill.idleGoal(손길·휘두름 0, 되돌아옴 recoverP, 쉼 1)을 가슴과 같은 따라가기로 쫓는다
      //  → 다시 닿으면 쉼 자세에서 날것으로, 되돌아오면 날것에서 쉼 자세로 몸처럼 매끄럽게 옮긴다 (튐 없음, 새 수·시계 없음).
      //  몸 목표도 그만큼 옛 가지(아래 else, 같은 G·gw·amp)쪽으로 섞는다: 쉼 손·칼끝(driveSword)만 섞으면 어깨 자리가 달라 팔꿈치·손목이 옛 쉼과 어긋난다
      follow('idle', sk.idleGoal ?? 1, SKILL_BODY.chest * spd);
      const wi = THREE.MathUtils.clamp(bp.idle, 0, 1);
      if (wi > 0) {
        pT += (-G.pelvisYaw * 0.5 * gw * amp - pT) * wi;
        cT += (-G.chestYaw * gw * amp - cT) * wi;
        piT += (G.pitch * gw - piT) * wi;
        dT += ((G.drop - 0.06) * gw - dT) * wi;
      }
      const arcSpd = BODY.trunkArc > 0 ? 1 + (BODY.trunkArcSpeed - 1) * act : 1; // WA2 보조(trunkArcSpeed): 휘두르는 동안만 몸이 더 빨리 따라간다 (기본 1 = 오늘)
      follow('pelvisYaw', pT, SKILL_BODY.pelvis * spd * arcSpd);
      follow('chestYaw', cT, SKILL_BODY.chest * spd * arcSpd);
      follow('pitch', piT, SKILL_BODY.chest * spd);
      follow('drop', dT, SKILL_BODY.pelvis * spd);
    } else {
      // 골반은 아직 발 위치를 바꾸지 못해서(발 딛기 방향 전환 전) 교본 값의 절반만 튼다
      //  WA4(10/8): 옛 보정 가지(AI)에도 몸의 호·follow-through(arc)를 더한다 — arc 가 0 이면 식 그대로(바이트 동일)
      const pT0 = -G.pelvisYaw * 0.5 * gw * amp;
      const cT0 = -G.chestYaw * gw * amp;
      const arcSpd0 = BODY.trunkArc > 0 ? 1 + (BODY.trunkArcSpeed - 1) * act : 1;
      const arcO = arc !== 0 ? arc * (1 - sk.thrustPose.w) : 0; // 찌르기 자세 동안은 v2 가지처럼 호를 줄인다 (검토 2-7)
      const ob = this.okoriBody; // 오코리 (11/17 — AI 몸 · 없으면 null 이라 옛 식 그대로): 자세표 덧씌우기와 같은 꼴로 더함 (골반 ½)
      let pT1 = arcO !== 0 ? pT0 + PELVIS_SHARE * arcO : pT0;
      let cT1 = arcO !== 0 ? cT0 + arcO : cT0;
      let piT1 = G.pitch * gw;
      let dT1 = (G.drop - 0.06) * gw;
      if (ob) {
        pT1 += -ob.pelvisYaw * 0.5;
        cT1 += -ob.chestYaw;
        piT1 += ob.pitch;
        dT1 += ob.drop;
      }
      const wb = this.bwBody; // 뒤 박차기 헛침 경직 끌려감 (11/19 — 위 가지와 같은 꼴)
      if (wb) {
        pT1 += -wb.pelvisYaw * 0.5;
        cT1 += -wb.chestYaw;
        piT1 += wb.pitch;
        dT1 += wb.drop;
      }
      follow('pelvisYaw', pT1, SKILL_BODY.pelvis * spd * arcSpd0);
      follow('chestYaw', cT1, SKILL_BODY.chest * spd * arcSpd0);
      follow('pitch', piT1, SKILL_BODY.chest * spd);
      follow('drop', dT1, SKILL_BODY.pelvis * spd);
    }
    this.pelvisYawOffset = bp.pelvisYaw;
    this.pelvisDropOffset = bp.drop;
  }

  /** 상대 가슴까지의 수평 거리 (상대가 없으면 Infinity) */
  foeDistance() {
    const f = this.foe;
    if (!f) return Infinity;
    const a = this.bodies.chest.translation();
    const b = f.bodies.chest.translation();
    return Math.hypot(b.x - a.x, b.z - a.z);
  }

  /** 바짝 붙었을 때 손을 상대 몸 속으로 뻗지 않는다 (팔을 접어 칼자루를 몸 가까이 당긴다) */
  closeReach() {
    const r = Math.max(0.12, (this.foes ? Math.min(this.foeDistance(), this.blockDistance()) : this.foeDistance()) - 0.3); // 2:2: 앞을 막은 다른 상대 몸 속으로도 뻗지 않는다
    // 쓰러진 상대는 발밑에 누워 있어 가슴끼리 가까워도 손을 앞으로 뻗어 내려찍을 수 있다 (finish.js)
    const fa = this.finish.amt;
    return fa > 0 ? r + Math.max(0, 0.6 - r) * fa : r;
  }

  /** 2:2 (10/29): 지금 상대가 아닌 산 상대 가운데 가슴 앞(±60°)에 선 가장 가까운 가슴 수평 거리 (없으면 Infinity) — 붙는 판정은 지금 상대, 이 몸은 막힘으로만 */
  blockDistance() {
    const a = this.bodies.chest.translation();
    const F = this.forward(_vBlk);
    let best = Infinity;
    for (const g of this.foes) {
      if (g === this.foe || !g.alive) continue;
      const b = g.bodies.chest.translation();
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d < best && dx * F.x + dz * F.z > 0.5 * d) best = d;
    }
    return best;
  }

  /**
   * 밀쳐내기: 바짝 붙은 채 뒤로 물러나려 하면 빈손(과 칼자루)으로 상대 가슴을 민다.
   * 같은 크기, 반대 방향의 힘을 내 가슴에도 건다 (작용·반작용) → 둘 다 밀려 떨어진다.
   * 아주 가까우면(몸이 닿으면) 물러날 생각이 없어도 조금은 밀어낸다.
   */
  shove() {
    //  짝 힘 (12/15 흠 고침 — 도움 아님): 몸은 제 스텝 머리에서 제 몸에 쌓인 힘을 지운다(step 의 resetForces). 그래서 먼저 밟는 몸이 '상대 가슴'에 건 힘은
    //   상대의 스텝 머리에서 지워지고 제 가슴의 반작용만 남았다(짝 없는 밖 힘 — 저장소 첫 판부터). 고침: 상대가 이 틱에 아직 안 밟았으면 그 힘을 상대에게도 맡겨 두고(_owedF),
    //   상대가 제 힘을 지운 뒤 제 shove() 머리(여기)에서 다시 건다 → 한 몸이 한 틱에 한 번 밟는 고리(main.js · match.js · 재는 틀 — 지금의 모든 고리)에서는 스텝 차례와 무관하게 두 가슴에 같은 크기 · 반대 방향.
    //   이 shove() 부름 하나로 보면 상대가 이미 밟았거나 이 틱에 안 밟는 몸일 때 거는 힘은 전과 같다(판 전체로는, 먼저 밟는 몸이 민 틱이 있으면 그 판은 전과 달라진다 — 그것이 이 고침).
    //   전제가 깨지는 길(12/15 반박 검토 — 지금 게임에는 없음): 한 몸이 한 틱에 두 번 밟으면 상대 쪽 힘이 두 배가 될 수 있고(전에는 차례에 따라 0 이거나 한 배 — 그런 고리를 넣게 되면 이 자리를 다시 볼 것), world.step 없이 두 몸이 거듭 밟으면 둘째부터는 전처럼 상대 쪽 힘이 사라진다.
    //   world._stepN 이 세어지지 않으면(다른 RAPIER 의 World) 소리 없이 전의 흠으로 돌아간다 — 낡은 힘이 걸리거나 두 배가 되지는 않는다.
    //   틱 = 이 세계의 물리 스텝 수(world._stepN — body_reads.js 가 world.step 마다 올림) · 몸이 밟은 틱은 step 머리에서 _tickN 에 적는다. 지난 틱에 맡겨진 힘은 버린다(스텝을 건너뛴 몸).
    const tick = this.world._stepN | 0;
    if (this._owedF) {
      if (this._owedN === tick) for (const o of this._owedF) this.bodies.chest.addForce(o, true);
      this._owedF = null;
    }
    const f = this.foe;
    if (!f || !f.alive || this.revival || f.revival || this.muscle < 0.5) return; // 부활하는 동안엔 밀지도 밀리지도 않는다
    if (this.state !== 'stand' && this.state !== 'kneel') return;
    const d = this.foeDistance();
    if (d > 0.75) return;
    const back = Math.max(0, -this.move.y); // 조이스틱을 뒤로 당긴 정도
    const touch = THREE.MathUtils.clamp((0.55 - d) / 0.2, 0, 1); // 몸이 닿을수록
    const amt = Math.max(back, 0.35 * touch);
    if (amt <= 0) return;
    const a = this.bodies.chest.translation();
    const b = f.bodies.chest.translation();
    const dir = _v1.set(b.x - a.x, 0, b.z - a.z);
    if (dir.lengthSq() < 1e-6) return;
    dir.normalize();
    const F = BODY.shoveForce * amt * this.muscle * this.strength * (0.4 + 0.6 * this.limbs.armO);
    const Ff = { x: dir.x * F, y: 0, z: dir.z * F };
    f.bodies.chest.addForce(Ff, true); // 전과 같이 바로 건다 — 상대가 이 틱에 이미 밟았거나 이 틱에 안 밟는 몸이면 이것이 그대로 물리 스텝에 들어간다
    if (!(f._tickN === tick && f.world === this.world)) {
      // 상대가 이 틱에 아직 안 밟음: 곧 밟으면 제 스텝 머리에서 위 힘을 지우므로, 지운 뒤 다시 걸 수 있게 맡겨 둔다 (지난 틱 것은 여기서 버림 — 안 밟는 몸에 쌓이지 않게)
      if (f._owedN !== tick) (f._owedN = tick), (f._owedF = []);
      f._owedF.push(Ff);
    }
    this.bodies.chest.addForce({ x: -dir.x * F, y: 0, z: -dir.z * F }, true);
  }

  /**
   * 근접 밀치기 (docs/strike/shove_design_2026-09-30.md, config.js CLOSE). 발은 gait 걸음 요청, 몸은 스틱 걷기의 다리 힘에
   *  누르기 동안 다리 밀기(CLOSE.legDrive) 하나를 더하고, 팔은 접기를 풀어 코등이·팔뚝이 상대 몸통에 버팀으로 닿는다 (driveSword).
   *  넘어짐은 상대 균형이 정한다.
   *  발사 = 걸쇠 && 밂 && 준비. 1단계(step) 딛기 → req 다리 착지 → 2단계(press) 누르기 → 물리 사건으로 끝 → lift·closeW 되돌림.
   *  10/25 23:3x 사장님 '밀치기는 붙은 거리 안에서 스틱을 한 번 놓았다가 다시 밀어야 시작됩니다 -> 이 걸쇠 없애. 밀치기의 도입 취지와도 맞지 않아.':
   *   발사 = 닿는 거리 안 && 밂 && 준비 — 놓았다 밀 것 없음. 밀치는 동안은 새로 안 붙음(barge 가 있으면 이 칸을 안 탐) · 끝나면 그대로 밀고 있으면 곧장 다음 밀치기 ·
   *   다른 걸음 요청(gait.req)이 걸려 있는 동안은 기다림(새 수 없음 — 찌르기 · 베기 걸음 위에 밀치기 걸음을 덮어 거듭 내지 않게). AI 도 같다
   */
  closeStep() {
    const dt = this.lastDt;
    if (this.holdCool > 0) this.holdCool -= dt; // 묶임 쿨타임 (11/14 — CLOSE.holdCool · 다 줄면 새 밀치기에 묶임)
    const f = this.foe;
    const g = this.gait;
    const sk = this.skill;
    const d = this.foeDistance();
    const reach = CLOSE.reach(this.armed ? this.weapon : null); // 빈손은 맨몸 (칼자루 0)
    // 11/14 사장님 '밀치기 기준 1m로 하자' (CLOSE.startD — 사람 · AI 는 startAI 견줌만): 시작 거리 · 누르기 떨어짐 거리. 끄면(null) 둘 다 reach (같은 수)
    const startD = closeStartD(this, reach);
    const apartD = Math.max(reach, startD);
    const push = this.stickY > Math.abs(this.stickX); // 밂 = 상대 쪽 90° 부채꼴 (기하, 감정 배수와 무관)
    const idle = this.stickY <= 0; // 안 밂. 그 사이(대각선 앞)는 걸쇠를 그대로 둔다 (숫자 없는 히스테리시스)
    const foeUp = !!f && f.alive && f.state === 'stand' && !f.revival; // 상대 kneel·getup 은 아님
    let b = this.barge;
    if (b) {
      // 끝 = 물리 사건 (시간값 없음). 먼저: 나·상대 stand 아님, 베기·찌르기 시작
      let end = null;
      // 묶임 (11/14 사장님 '최소 n초 무조건 유지' → '1.2초로 해' · '묶인 1.2초 동안은 아무 공격도 못하고' — CLOSE.holdMin · holdLock · close_hold.js): 누르기에 든 뒤 hold 초 동안은
      //  몸 상태(나 · 상대 넘어짐 · 쓰러짐 · 걸음 꺼짐)만 끝냄 — 떨어짐 · 스틱 놓음 · 팔 다 펴짐 · 긋기 · 찌르기는 안 끝냄(묶인 동안 공격 입력은 안 나감 — 남은 휘두름이 있어도 그대로)
      const held = bargeHeld(b);
      const keepAtk = held;
      if (this.state !== 'stand' || !foeUp || !g?.active) end = 'state';
      else if (sk.swinging && !keepAtk) end = 'swing';
      else if (sk.tap && !keepAtk) end = 'thrust';
      else if (b.phase === 'step' && g.req !== b.req) {
        // req 다리 착지는 touchdown 이 req 를 지운다 (gait.js touchdown). 오래돼 버려진 요청(기존 req.age > 1 s)이나
        //  다른 요청이 덮어쓴 것이면 밀치기 끝 (발 없는 팔 밀기는 없다)
        if (g.req || b.req.age > 1) end = 'dropped';
        else b.phase = 'press';
      }
      if (!end && b.phase === 'press') {
        if (d > apartD) end = 'apart'; // 떨어짐: 팔·칼자루가 더는 닿지 않는다 (11/14 사람은 시작 거리 1.0 m 밖 — 무기 reach 가 더 길면 reach)
        else if (idle) end = 'release'; // 밂이 풀림
        else if (this.armFull && b.bent && !this.closeTouch()) end = 'armFull'; // 팔이 다 펴졌는데 닿은 것 없음 (밂을 다 씀)
        // 다 펴짐은 누르기 중의 사건: 누르기 중 굽어 있던 팔이 다 펴진 때만. 처음부터 팔 길이 끝인 자세(지붕 등)는 밂을 쓴 게 아니다
        if (!this.armFull) b.bent = true;
        if (held && end) {
          if (!this.aiControlled) closeLog(this).trap[end] += dt; // 묶여서 안 끝남 = 입력(스틱 놓음 등)이 먹지 않은 시간 (재기만)
          end = null;
        }
      }
      if (!end && keepAtk && (sk.swinging || sk.tap)) closeLog(this).trap.atk += dt;
      if (!end && held && ringCheck(this, f)) end = 'ring'; // 칼 씨름 1] (11/14 — DE_DIRTY.ring · 기본 켬): 묶인 동안 상대가 지침이면 세게 밀쳐 묶임을 끝냄 (de_dirty.js)
      if (end && !this.aiControlled && b.hold > 0) closeLog(this).ends[end] = (closeLog(this).ends[end] ?? 0) + 1;
      if (end) {
        if (held && CLOSE.holdCool > 0) this.holdCool = CLOSE.holdCool; // 묶인 채 끝남(몸 상태) — 쿨타임 (11/14 '풀린 후 2초간 다시 강제로 묶이지 않아')
        this.barge = b = null;
        this.bargeEnd = end;
      }
    }
    if (!b) {
      // 걸쇠: 밀치는 중엔 건드리지 않는다 (1단계 중 엄지가 가운데를 지나도 재발사 없음) · closeArmed 는 늘 같은 셈(AI moveFeet 이 읽는다)
      // 탈진으로 풀린 누르기(stamina.js stepClinch — '누르기 해제')는 걸쇠 판처럼 스틱을 한 번 놓아야 다시 — 걸쇠 없는 판이 같은 스텝에 곧장 다시 눌러 풀림이 사라지지 않게 (새 수 없음)
      const latch = this.bargeEnd === 'exhausted';
      if (!(d <= startD)) this.closeArmed = false;
      else if (idle) this.closeArmed = true;
      else if (push && (this.closeArmed || (!latch && !g?.req))) {
        // 밀면 걸쇠를 쓴다 (준비가 안 된 밂 — 베는 중·찌르는 중·발 묶임 등 — 이 나중에 저절로 밀치기가 되지 않게) · 걸쇠 없는 판은 준비가 되는 스텝에 곧장
        this.closeArmed = false;
        const ready =
          this.state === 'stand' && g?.active && !this.feetHeld && !(this.armed && this.weapon?.gun) && foeUp && !this.revival && !sk.swinging && !sk.tap;
        if (ready) {
          // 걸음 길이 L: 몸통 닿는 선(shove() 의 0.55)까지 남은 거리, 발 한 번(GAIT.maxReach). 0 이면 몸통이 이미 닿아 걸음 없음
          const L = THREE.MathUtils.clamp(d - 0.55, 0, GAIT.maxReach);
          this.shoves++;
          b = this.barge = { phase: L > 0 ? 'step' : 'press', L, stepOk: null, d0: d, req: null, bent: false, hold: closeHoldT(this), holdT: 0 }; // hold: 묶임(게임 초 — 누르기에 든 뒤 셈 · 0 = 없음 · 쿨타임 안이면 0)
          if (!b.hold && this.holdCool > 0 && !this.aiControlled) closeLog(this).cooled++;
          if (L > 0) {
            // 찌르기 걸음과 같은 요청 (skill.js thrust: lunge, 0.3 s. 랴오만 pass). 거절되면 밀치기 끝
            b.stepOk = g.requestStep({ kind: this.closeStepKind, fwd: L, duration: 0.3 });
            if (b.stepOk) b.req = g.req;
            else {
              this.barge = b = null;
              this.bargeEnd = 'refused';
            }
          }
        }
      }
    }
    // 다리 밀기 (config.js CLOSE.legDrive, 사장님 10/1 02:05): 누르기 동안만, 내 발 하나라도 땅을 딛고 있으면 (gait.footLoads 가 이 스텝에
    //  잰 발의 땅 접촉 힘 l.N, 걸음·발 떼기 판단과 같은 값) 골반을 상대 가슴 쪽으로 수평으로 민다. 땅 반작용이라 반대 힘은 땅이 받는다.
    //  상대는 닿은 몸·칼로 받고, 넘어짐은 상대 균형이 정한다. 가슴 숙이기는 새 자세 값 없이 기존 걷는 방향 숙이기(driveBalance lean,
    //  골반 앞 속도)가 맡는다
    if (b?.phase === 'press' && ((g.legs.F.N || 0) > 0 || (g.legs.B.N || 0) > 0)) {
      const a = this.bodies.chest.translation();
      const c = f.bodies.chest.translation();
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const n = Math.hypot(dx, dz);
      if (n > 1e-6) {
        const k = (CLOSE.legDrive * this.muscle * this.strength) / n;
        this.legDrive.push.x += dx * k; // 다리가 땅을 밀어 내는 힘 (src/legs_vmc.js — 딛은 다리의 관절 토크 → 발 마찰. 골반에 바로 거는 힘이 아님)
        this.legDrive.push.z += dz * k;
      }
    }
    if (b?.phase === 'press') {
      // 최소 유지 시계 (누르기에 든 뒤 · 이 스텝까지) · 재기 셈(사람만 — 읽기만)
      if (b.hold > 0) {
        if (!b.holdT && !this.aiControlled) closeLog(this).holds++;
        if (b.holdT < b.hold && !this.aiControlled) closeLog(this).holdT += dt;
        b.holdT += dt;
        if (b.holdT >= b.hold && b.holdT - dt < b.hold && CLOSE.holdCool > 0) this.holdCool = CLOSE.holdCool; // 묶임이 풀림 → 쿨타임 (11/14 사장님 '2초간 다시 강제로 묶이지 않아')
      }
      // 밀치기가 상대 몸에 듦 (사람만 — 누르기 중 내 팔 · 칼이 상대 몸(발 · 칼 빼고)에 처음 닿음 · 한 밀치기에 한 번): 재기 셈만
      if (!this.aiControlled && !b.landed && b.hold > 0 && this.closeTouch(true)) {
        b.landed = true;
        closeLog(this).landed++;
      }
    }
    // 되돌림 섞기: lift(접기 풀기)·closeW(누르기 무게)는 기존 몸 자세 따라가기 SKILL_BODY.chest(26/s, updateBodyPose 의
    //  임계 감쇠 2차 필터)로 목표를 따라간다. 밀치는 동안 lift → 1, 누르기에서 closeW → 1, 끝나면 둘 다 0 으로 (잠그지 않는다)
    const w = SKILL_BODY.chest;
    const lt = b ? 1 : 0;
    const wt = b?.phase === 'press' ? 1 : 0;
    this.liftV += (w * w * (lt - this.lift) - 2 * w * this.liftV) * dt;
    this.lift += this.liftV * dt;
    this.closeWV += (w * w * (wt - this.closeW) - 2 * w * this.closeWV) * dt;
    this.closeW += this.closeWV * dt;
  }

  /** 누르기: 내 팔·칼이 상대 몸(발 빼고)이나 칼에 닿아 있나 (Rapier 접촉을 읽기만 한다) · bodyOnly = 상대 칼은 빼고 몸만 (11/14 — 밀치기가 몸에 듦) */
  closeTouch(bodyOnly = false) {
    const f = this.foe;
    if (!f) return false;
    const mine = [this.bodies.uarmS, this.bodies.farmS, this.bodies.uarmO, this.bodies.farmO].map((rb) => rb.collider(0)).concat(this.armed ? this.swordColliders : []);
    const theirs = [];
    for (const [k, rb] of Object.entries(f.bodies)) if (!k.startsWith('foot')) theirs.push(rb.collider(0));
    if (!bodyOnly) theirs.push(...f.swordColliders);
    let hit = false;
    for (const a of mine) {
      for (const c of theirs) {
        this.world.contactPair(a, c, guarded(this, (m) => {
          if (m.numContacts() > 0) hit = true;
        }));
        rethrowRapier(this); // 11/17 콜백 예외 드러내기 (rapier_guard.js)
        if (hit) return true;
      }
    }
    return false;
  }

  // ── 매 물리 스텝마다 호출: 근육을 움직인다 ──
  step(dt) {
    this.lastDt = dt;
    this._armTick = (this._armTick ?? 0) + 1; // 칼 팔 셈 바탕(armDyn)을 스텝마다 한 번만 세게
    this.stateTime += dt;
    bwTick(this, dt); // 뒤 박차기 헛침 경직 (11/19 — burst_whiff.js): 굳음 시간
    this.updateState(dt);
    if (this.humanInput && !this.aiControlled) humanPickup(this); // 사람 저절로 줍기 (11/18 사장님 — 칼 곁(PICKUP.near)이면 입력과 무관히 걸어가 줍기 · 칼 팔을 다쳐 놓친 때 한 줄 걸이 — src/pickup.js)
    if (this.pickup || !this.armed) pickupTick(this, dt); // 떨어진 칼 줍기 (11/05 — src/pickup.js)

    // 상태에 따른 근육 힘 목표치
    let targetMuscle = 1;
    if (this.state === 'down') targetMuscle = this.missingLeg ? 0.35 : 0.1; // 다리를 잃고 누운 몸: 팔·손목은 산다(절단 설계 §3-6 '누운 채 벤다' — driveSword 문턱 BODY.wristMuscle 0.12 위, 10/8 검토 2)
    else if (this.state === 'dead') targetMuscle = 0.02;
    else if (this.state === 'getup') targetMuscle = Math.min(1, 0.35 + this.stateTime / this.kneelTime);
    if (this.state !== 'dead') targetMuscle *= this.vigor;
    const follow = (to, now) => now + (to - now) * Math.min(1, dt * (to > now ? 4 : 12)); // 근육 몫이 목표를 따라가는 빠르기(오를 때 4 · 내릴 때 12 /s) — muscle · legMuscle 이 같이 씀
    this.muscle = follow(targetMuscle, this.muscle);
    // 받치는 다리의 근육 몫 (12/17 사장님 '다리에서 빼' — 감사가 여쭌 "아픔이 받치는 다리 힘을 깎는 것을 뺄까요?"의 답): 아픔은 팔 · 칼 · 밀치기 · 몸통의 힘을 빼지만(vigor 의 painK) 받치는 다리의 힘은 빼지 않는다.
    //  legMuscle = muscle 의 목표에서 아픔의 몫만 되돌린 것. 읽는 곳 셋: 다리 관절 힘 한도(legs_vmc.js strengthOf) · 다리 관절 모터(driveJoints 의 legsMus) · 걷는 한도(gait.js legV).
    //  그대로 두는 것: 피 잃음 · 쓰러짐 · 일어서기 · 죽음의 몫과 다친 다리(legHealth · limbs)의 몫 / 아픔을 그대로 타는 것: 밀치기의 다리 힘(CLOSE.legDrive — 여기와 close_hold.js) · 몸 돌기 빠르기 · 일어서는 시간 · 누워 있는 시간 · AI 의 자세 여유(모두 '받치는 힘'이 아님).
    //  까닭: 아픔은 맞을 때 오르고(위 끝 2) 1 초에 0.6 씩 내려, 맞은 몸은 1 ~ 2 s 넘게 무릎 힘이 0.6 배였다 — 그 사이 뒤로 물러서거나 칼을 맞대 밀리면 굽은 무릎이 못 버텨 내려앉았다
    //  (넘어짐 자취 docs/strike/physics2_proto/r98/mech_values.txt: 내려앉은 넘어짐 82 건 가운데 성한 몸 6 건 · 표준 싸움 1152 판 넘어짐 777 → 617).
    this.legMuscle = follow(this.state !== 'dead' ? targetMuscle / this.painK : targetMuscle, this.legMuscle);

    for (const { rb } of this.meshes) rb.resetForces(true), rb.resetTorques(true);
    this._tickN = this.world._stepN | 0; // 이 틱에 밟았다는 표 (밀쳐내기 짝 힘 — shove 머리말)
    this.jolt = Math.max(0, this.jolt - dt / RECOIL.joltTime);

    if ((this.humanInput && !this.aiControlled) || this.run || this.runReach > 0) runStep(this, dt); // 뛰기 (11/18 — src/run.js: 들어감 · 나감 · 뛰는 쪽 · 조종 입력을 몸 틀로) — 사람 몸은 늘(예전 그대로) · 다른 몸은 스틱 길 몫(runReach)을 둔 때부터(11/19 셋 이상 판 AI — ai_run.js) · 1:1 AI · 시뮬 대본 몸은 두지 않아 안 부름
    if (this.ringHit) ringStep(this, dt); // 칼 씨름에 무너진 몸 (11/14 — de_dirty.js · 0.6 s 뒤로 물러남 · 칼 손 옆 지킴 · 없으면 안 부름)
    else this.updateHeading(dt);
    if (this.stamina.exhausted) {
      this.move.set(0, 0); this.stickX = this.stickY = 0;
      this.barge = null;
      if (this.gait) this.gait.req = null;
    }
    updateFinish(this, dt); // 상대가 쓰러져 있으면 아래쪽 자세를 내려찍기로 (finish.js)
    if (this.secretGuard) guardWinTick(this, dt); // 11/16 비기 뒤 무방비 창 셈 (죽음의 일격 · 리솔루토 겨눔 되돌림 — 재기만)
    if (this.iaiDraw) drawTick(this, dt); // 11/16 뽑기 (SECRET.gnsDraw — 덧씌우기 칸을 검술 층 앞에 둠 · 없으면 안 부름)
    this.skill.update(dt);
    this.stamina.step(dt);
    this.schoolPassive?.update(dt); // 유파 패시브: 켄타이 쌓임 · 인데스 창 시계 · 휘두르는 중 (기력 장부의 공격 중을 읽는다)
    this.flowArmScale = flowRecoveryScale(this); // 흘림당한 뒤 팔 늦춤 (nagashi_recovery.js — 사장님 10/18 22:1x 0.36 s → 10/21 시간 통일 0.4 s · 11/15 '0.4초' · 없으면 1)
    this.updateBodyPose(dt);
    this.driveBalance(dt);
    if (this.gait?.active) this.gait.footLoads(); // 딛은 발이 땅에서 받는 수직 힘 읽기 · 미끄러진 발의 딛은 자리 따라 옮기기 (힘은 걸지 않는다)
    this.applyPose(dt);
    if (this.canShove) this.closeStep(); // 근접 밀치기: 누르기 동안 다리 밀기만 더한다 (shove() 의 힘 순서 그대로)
    holdPushBack(this); // 맞밀기 (11/14 — 상대가 나를 밀치는 최소 유지 안이면 내 골반도 상대 쪽으로 · close_hold.js — 아니면 아무것도 안 함)
    this.shove();
    this.updateIbFlow(dt); // 이베리아 이어 긋기 흐름 (시험 IB_FLOW — 끄면 아무것도 안 함)
    this.driveSword(); // 팔 목표(IK)를 정한 뒤
    this.offHand(); // 빈손으로 칼자루 끝을 잡는다
    this.driveJoints(); // 모든 관절 근육을 움직인다
    this.driveAid(dt); // 선언된 밖 도움 (config AID): 일어서는 동안의 들기 · 세우기 + 서 있는 동안 발이 못 낸 나머지 (driveJoints 의 다리 구동이 이 스텝에 적은 값 — 반드시 그 뒤에)
    this.elbowGravity();
    this.anatSoft(); // 관절 가동 범위 교정 ⓑ 범위 끝 되돌림 (JOINTS)
    this.flexWeapon?.step(dt); // 휘는 마디 무기의 굽힘 복원 (druid_whip.js — 없으면 아무 일 없음)
    this.trackBlade(dt);

    for (const [k, t] of this.hitCooldowns) {
      if (t - dt <= 0) this.hitCooldowns.delete(k);
      else this.hitCooldowns.set(k, t - dt);
    }
    this.fightT += dt;
  }

  // 인데스 창 (독일 패시브 10/21 — school_passive.js · 읽기만): indesOpen = 열림(간격 잡기로 시계가 멈춘 동안 포함) · indesLeft = 남은 초(멈춘 동안 · 닫힘 = null) — 상대 머리 위 표시가 읽는다
  get indesOpen() { return !!this.schoolPassive?.indesOpen; }
  get indesLeft() { return this.schoolPassive?.indesLeft ?? null; }

  /** 판 시작 뒤 ARENA.startHold 초 동안 발이 묶였나 (사장님 9/30: 시작 2초 뒤 움직여). 걷기·기술 걸음·자세 고쳐 딛기만 막고 팔·칼·균형 걸음(stumble·닿지 않는 발)은 그대로 */
  get feetHeld() {
    return this.stamina.exhausted || this.openHold;
  }

  /** 판 시작 정지 동안인가 (ARENA.startHold — 브라우저는 판 시작 카메라 길이 · feetHeld 의 판 시작 몫): 아직 실제로 싸움이 시작되지 않음(AI 는 서 있는 모습만 · 발 묶임).
   *  10/27 23:0x 사장님 '고노센과 싱지르는 전투 시작 후, 실제 공격이 가능해진 때부터 시간을 카운트 해' — 비기 무장 시계(고노센 준비 · 싱지르 · 길목)는 이 동안 0 (secret.js gnsArmTick · spinTick · ai.js) */
  get openHold() {
    return this.fightT < ARENA.startHold - 1e-6;
  }

  /** 쏘는 동안 발 묶음 (사장님 10/29 22:3x '발사 중엔 이동하지 못하게' — GUN.aiFireStill · AI 가 모는 권총 몸만): gun.js gunFiring(쏘기 전 0.2 s 멈춤 ~ 방아쇠 ~ 쏜 뒤 0.2 s — 10/30 00:1x '쏘기 전과 후에 모두 0.2초') 동안
   *  gait 가 기술 걸음 · 자세 고쳐 딛기를 판 시작 정지처럼 받지 않는다(걷기 입력은 gunAI 가 0). feetHeld 와 달리 쏘기는 막지 않는다 · 균형 걸음(stumble · 닿지 않는 발)은 그대로 */
  get fireHold() {
    return !!(this.aiControlled && GUN.aiFireStill && this.weapon?.gun) && gunFiring(this);
  }

  // 상태: stand(서 있음) → down(완전히 쓰러짐) → getup(무릎 꿇고 → 일어섬) → stand
  //       kneel: 다리를 크게 다쳐 무릎 꿇은 채로 버팀(칼은 쓸 수 있다)
  updateState(dt) {
    this.updateVitals(dt);
    if (this.state === 'dead') return;
    const tilt = this.tiltDeg();
    const leg = Math.max(0.3, this.legHealth);
    // 일어나는 데 걸리는 시간: 다리가 다칠수록, 피를 흘릴수록 오래
    this.kneelTime = ((this.buckleKneel ?? KNEEL_T) / leg) / Math.max(0.5, this.vigor); // 무릎 꿇은 채 기다림 = 실제 초 (KNEEL_T · buckleKneel 은 config 에서 실제 초) · 일어서는 몸놀림 riseTime 0.9 은 그대로 // buckleKneel: 곁눈 베기 무릎 꺾기는 꿇는 시간만 그 값 꼴(10/21 — 0.4 s)
    this.riseTime = (0.9 / leg) / Math.max(0.5, this.vigor);
    if (this.revival) reviveTick(this, dt); // 부활: 쓰러져 누웠다가 정한 때에 일어난다 (revive.js)
    if (this.state === 'stand') {
      this.balance = Math.min(100, this.balance + VITALS.balanceRegen * dt);
      const lostFooting = this.offBalanceTime > BALANCE.fallDelay;
      // 기울기는 일부러 숙인 만큼(배를 다쳐 웅크림·자세)을 빼고 잰다: 웅크린 채 일어서자마자 넘어졌다고 다시 쓰러지기를 되풀이하지 않게
      const fallTilt = tilt - THREE.MathUtils.radToDeg(this.hunch);
      // 주저앉음 (물리 2.0 넷째 판 · 선임 결정 §4-7): 상태는 서 있음인데 골반이 BALANCE.sitHeight 밑으로 내려앉은 시간. 일부러 낮춘 자세(자세표 낮춤 pelvisDropOffset · 비기 자세 · 줍기 웅크림 secretStance.drop)는 그만큼 문턱을 낮춘다.
      //  BALANCE.sitDelay 를 넘으면 다리가 못 버틴 것과 같은 길(무릎 꿇기부터 다시 일어서기)로 넘긴다 — 주저앉은 몸이 '서 있음'으로 남아 서 있는 몸의 도움을 받는 빈틈을 막는다(driveAid 는 이 시계가 도는 동안 ⓑ 를 걸지 않는다)
      {
        const pp = this.bodies.pelvis.translation();
        const low = pp.y - this.groundHeightAt(pp.x, pp.z) < BALANCE.sitHeight - Math.max(0, this.pelvisDropOffset || 0) - (this.secretStance?.drop ?? 0);
        this.sitTime = low ? (this.sitTime || 0) + dt : 0;
      }
      if (fallTilt > BODY.fallTiltDeg || this.balance <= 0 || lostFooting) this.knockDown(fallTilt > BODY.fallTiltDeg + 15);
      else if (this.legsCannotSupport || this.sitTime > BALANCE.sitDelay) this.knockDown(false); // 다리가 버티지 못해 주저앉는다 (용암에 탄 다리 하나도 — legsCannotSupport · 골반이 내려앉은 몸 — sitTime)
    } else if (this.state === 'down') {
      if (this.stateTime > this.downTime && this.consciousness > 0.3 && !this.missingLeg) this.setState('getup'); // 다리를 잃었으면 서지 않는다 (절단 설계 §3-6)
    } else if (this.state === 'getup') {
      if (this.stateTime > this.kneelTime) {
        // 무릎 꿇은 자세에서 일어서기. 다리가 못 버티면 무릎 꿇은 채로 남는다
        if (this.legsCannotSupport) this.setState('kneel');
        else if (this.stateTime > this.kneelTime + this.riseTime) {
          this.setState('stand');
          this.balance = 60;
          this.offBalanceTime = 0;
        }
      }
    }
  }

  /** 일어나는 중 무릎 꿇은 정도 (1 = 완전히 무릎 꿇음, 0 = 서 있음) */
  get kneelAmount() {
    if (this.state === 'kneel') return 1;
    if (this.state !== 'getup') return 0;
    if (this.stateTime < this.kneelTime) return 1;
    return THREE.MathUtils.clamp(1 - (this.stateTime - this.kneelTime) / this.riseTime, 0, 1);
  }

  /**
   * 뒷다리(무릎 꿇은 다리 B)의 무릎 꿇은 정도 (10/8, 확인표 194): 앞다리(딛은 다리 F)가 먼저 펴고, 뒷다리는 riseTime 의 getupLag 몫만큼 접힌 채
   * 기다렸다가 남은 시간에 편다 — 사람이 한쪽 무릎에서 일어설 때 앞발로 밀어 서고 뒷발은 뒤따라 딛는 차례.
   */
  get kneelAmountB() {
    if (this.state !== 'getup' || this.stateTime < this.kneelTime) return this.kneelAmount;
    const lag = THREE.MathUtils.clamp(BODY.getupLag, 0, 0.95);
    const u = (this.stateTime - this.kneelTime) / this.riseTime;
    return THREE.MathUtils.clamp(1 - (u - lag) / (1 - lag), 0, 1);
  }

  setState(s) {
    if (s === 'dead' && !this.canDie) return; // 흙 몸(병마용): 머리가 떨어지기 전에는 죽은 상태로 가지 않는다 (사람은 늘 canDie)
    this.state = s;
    if (s !== 'getup') this.buckleKneel = null; // 무릎 꺾기 꿇는 시간은 그 한 번의 일어나기에만
    this.stateTime = 0;
    this.sitTime = 0; // 주저앉음 시계 (updateState — 서 있는 동안만 센다)
  }

  /**
   * 넘어지기. heavy = 크게 맞거나 완전히 균형을 잃음 → 인형처럼 쓰러짐.
   * 아니면 무릎이 꺾여 주저앉았다가(무릎 꿇기) 다시 일어난다.
   */
  knockDown(heavy = true) {
    if (this.state === 'dead' || this.state === 'down') return;
    if (!heavy && (this.state === 'getup' || this.state === 'kneel')) return;
    this.balance = 0;
    if (heavy) {
      this.downTime = BODY.fallDuration * (1 + (1 - this.legHealth) + (1 - this.vigor));
      this.setState('down');
    } else {
      this.setState('getup'); // 무릎 꿇은 자세부터
    }
  }

  die(cause, noRevive = false) { // noRevive: 즉사 대신 힘으로 들어간 찍기(finishPower)가 낸 치명상 — 되살아나지 않는다
    if (this.state === 'dead') return;
    if (!this.canDie) return; // 흙 몸(병마용): 몸통 찌르기·내려찍기·기절로는 죽지 않는다 — 부활(tryRevive)보다 먼저 보므로 남은 부활 횟수도 쓰지 않는다 (샛별 901b1f39 순서)
    if (!noRevive && tryRevive(this, cause)) return; // 처음 죽음이면 투지로 다시 일어선다 (revive.js) — 참수된 몸은 tryRevive 가 거절하니 흙 몸의 '머리 잘림 = 끝'도 여기서 그대로
    this.causeOfDeath = cause;
    this.setState('dead');
  }

  /** 죽을 수 있나: 사람은 늘 true. 목 관절이 떨어져야만 죽는 몸(병마용)은 참수되어 목 관절이 없을 때만 (샛별 901b1f39 canDie 그대로) */
  get canDie() {
    return !this.physiology.deathRequiresHeadDetachment || (this.decapitated && !this.jointByName.head?.joint);
  }

  // ── 판 사이 이어받기 (동시 대전 6단계 — 10/29 · 생사전: src/saengsa_match.js) ──
  /** 몸 상태 사본 (셈 칸만 · 그림 · 물리 · 난수 없음): 피 · 출혈 · 의식 · 아픔 · 팔다리 기능 · 상처 목록. applySnapshot → snapshot 은 같은 꼴을 돌려준다 */
  snapshot() {
    return {
      v: 1,
      blood: this.blood,
      bleed: this.bleed,
      consciousness: this.consciousness,
      pain: this.pain,
      limbs: { ...this.limbs },
      wounds: this.wounds.map((w) => ({
        part: w.part, type: w.type, severity: w.severity, bleed: w.bleed, local: [w.local.x, w.local.y, w.local.z],
        ...(w.stump ? { stump: true } : {}), ...(w.limb ? { limb: w.limb } : {}), ...(w.carried ? { carried: true } : {}),
      })),
      weaponBroken: this.weaponBroken, // 부러진 무기는 그 대회 끝까지 부러진 채 (사장님 10/29 20:1x — 생사전)
      ...(this.severedLimbs?.size ? { lost: [...this.severedLimbs] } : {}), // 잘린 팔다리 (11/21 C — 생사전 대회 끝까지 · 없으면 칸 없음)
      ...(this.stamina && this.stamina.scarK !== 1 ? { stamK: this.stamina.scarK } : {}), ...(this.koK !== 1 ? { koK: this.koK } : {}), // 몸통 · 머리 부상 몫 (11/21 D — 1 이면 칸 없음)
    };
  }

  /** 새 판 몸에 사본을 입힌다 (판을 세운 뒤 · 첫 스텝 전). 칼 쥔 팔 기능이 칼을 놓치는 문턱 밑이면 처음부터 칼을 놓친다 (싸움 상처와 같은 규칙).
   *  weaponBroken 이면 처음부터 부러진 무기 — 싸움에서 부러질 때와 같은 breakWeapon(토막 · 질량 · 칼 길이 · 휘는 마디 무기는 안 부러짐) ·
   *  부러질 수 없는 무기(fragile 거짓 — 싸움에서도 안 부러짐)는 그대로 · 조각은 날리지 않음(quiet) · 난수 없음 */
  applySnapshot(s) {
    if (!s) return;
    this.blood = s.blood;
    this.bleed = s.bleed;
    this.consciousness = s.consciousness;
    this.pain = s.pain;
    this.limbs = { ...this.limbs, ...s.limbs };
    this.wounds = s.wounds.map((w) => ({
      part: w.part, type: w.type, severity: w.severity, bleed: w.bleed, local: new THREE.Vector3(w.local[0], w.local[1], w.local[2]),
      ...(w.stump ? { stump: true } : {}), ...(w.limb ? { limb: w.limb } : {}), ...(w.carried ? { carried: true } : {}),
    }));
    if (s.weaponBroken && !this.weaponBroken && this.weapon.fragile) this.breakWeapon(true);
    for (const limb of s.lost ?? []) this.startSevered(limb); // 판 시작부터 없는 팔다리 (생사전 11/21 C — 없으면 그대로)
    if (s.stamK != null) this.stamina.setScar(s.stamK); // 몸통 부상: 최대 기력 × stamK (11/21 D — 없으면 그대로 · 옛 사본)
    if (s.koK != null) this.koK = Math.max(1, +s.koK || 1); // 머리 부상: 머리를 맞아 잃는 의식 × koK (11/21 D)
    if (this.limbs.armS < VITALS.dropSwordArm && this.armed) this.dropSword();
  }

  // ── 출혈·의식·통증 ──
  updateVitals(dt) {
    if (!this.physiology.bleeds) { // 피 없는 몸(병마용): 혈액 1 · 출혈 0 고정 (사람은 이 줄을 타지 않는다)
      this.blood = 1;
      this.bleed = 0;
      for (const w of this.wounds) w.bleed = 0;
    }
    if (this.bleed > 0) {
      this.blood = Math.max(0, this.blood - (this.bleed * dt) / this.vitality); // 버티는 힘 (10/24 — 1 이면 그대로)
      // 피가 굳으며 출혈이 줄어든다 (큰 상처일수록 느리게) · 동방 유파 패시브: 휘두르지 않는 동안 × clot (10/21 — school_passive.js clotK · 없으면 1)
      const clot = VITALS.clotting * (this.schoolPassive?.clotK() ?? 1);
      this.bleed = Math.max(0, this.bleed - this.bleed * clot * dt);
      for (const w of this.wounds) w.bleed *= 1 - clot * dt;
    }
    this.pain = Math.max(0, this.pain - dt * 0.6);
    if (this.state === 'dead') return;
    this.consciousness = Math.min(1, this.consciousness + dt * 0.03); // 정신이 천천히 돌아온다
    if (this.revival) return; // 부활하는 동안은 죽지 않는다 (die → tryRevive 가 곧장 돌려보내던 것을 매 스텝 부르지 않게)
    if (this.blood < VITALS.collapseBlood) this.die('출혈');
    else if (this.consciousness <= 0) this.die('기절');
  }

  /**
   * 상처 입기. combat.js가 칼이 닿은 순간을 분석해서 부른다.
   * @param {object} h { part, zone('head'|'neck'|'chest'|'pelvis'|'arm'|'leg'), type('cut'|'stab'|'blunt'),
   *                     severity(0~), energy(J), local(부위 기준 위치), helmet(bool), plate(bool: 남은 판금이 덮은 곳) }
   */
  applyWound(h) {
    if (this.state === 'dead' || this.revival) return; // 부활하는 동안엔 상처를 받지 않는다
    this.parryGuard?.opposition?.onWound(h);
    const sev = h.severity;
    const Z = h.zone;
    // 날이 살을 갈랐나. 찌르기·베기 = 문턱을 넘음 (못 넘으면 combat.js 가 멍으로 바꿔 보낸다 — 심각도 0 은 막힌 타격(멍)처럼 적는다)
    const bit = h.type !== 'blunt' && sev > 0;
    // 통증과 휘청임 (에너지가 클수록)
    this.pain = Math.min(2, this.pain + sev * 0.8 + h.energy / 150);
    let stagger = h.energy * VITALS.staggerPerJoule;
    const sway = this.swayScale; // 유파 버티기 (swayScale ②): 휘청임 게이지가 덜 깎인다 — 아래 머리 맞아 주저앉음(에너지 문턱)은 그대로. 칸 없는 유파는 1 이라 건너뜀
    if (sway !== 1) stagger *= sway;
    this.balance -= stagger;

    // 옷과 투구·판금도 상한다 (투구·판금이 막은 부위의 옷은 그대로)
    if (h.helmet) {
      const hs = this.helmetSpec || ARMOR.helmets.kettle;
      this.helmetIntegrity = Math.max(0, this.helmetIntegrity - armorWear(hs, h.energy, 'head'));
      if (this.helmetGroup) {
        this.shedHelmet(hs, h); // 파손: 문턱을 넘을 때마다 곁 조각(뿔·볏)이 떨어져 날아간다 (조각 투구만)
        setHelmetWear(this.helmetGroup, this.helmetIntegrity); // 찌그러짐·금 (조각 투구만, 케틀햇은 그대로)
      }
      if (this.helmetIntegrity <= 0 || (!bit && h.energy > hs.knockBlunt)) this.knockOffHelmet(h.dir, h.energy);
    } else if (h.plate && !bit) {
      this.wearPlate(h.part, h.energy, h.dir, Z); // 판이 막았다: 판만 닳고 밑의 옷은 그대로
    } else if (Z !== 'head' && Z !== 'neck') {
      if (h.plate) this.wearPlate(h.part, h.energy, h.dir, Z); // 판을 뚫고 들어왔다: 판도 닳고 옷도 찢어진다
      const c = this.cloth[h.part] ?? 1;
      const tear = !bit ? h.energy / 800 : 0.25 + sev * 0.5;
      this.cloth[h.part] = Math.max(0, c - tear);
    }

    if (!bit) {
      // 판금 위 둔타: h.plateBlunt(판을 통해 몸에 전해지는 비율, config.js ARMOR.plate.blunt, 확인표 줄 140)는 몸통·팔다리 둔타 효과표(줄 141, R3 — 아직 없음)에만
      //  곱하기로 되어 있다. 아픔·균형·판 닳음은 위에서 E 전체로 적었다. 머리·목은 판이 덮지 않는다 (투구는 helmetBlunt)
      if (Z === 'head' || Z === 'neck') {
        const k = h.helmet ? h.helmetBlunt : 1;
        this.consciousness -= ((h.energy * VITALS.concussionPerJoule * k) / this.vitality) * this.koK; // 버티는 힘 (10/24 — 1 이면 그대로 · 주저앉음 · 멍함은 에너지 그대로) · 머리 부상 몫 koK (11/21 D — 1 이면 그대로)
        if (h.energy * k > 45) this.knockDown(h.energy * k > 90); // 머리를 세게 맞으면 주저앉거나 쓰러진다
        this.daze = Math.min(1, (this.daze || 0) + h.energy * k / 100); // 멍함
        // 흙 몸(병마용): 사람을 기절로 끝내는 같은 머리·목 둔타 문턱(의식 ≤ 0)에서 목이 부러져 머리가 떨어진다 (샛별 901b1f39 — 새 문턱 없음).
        //  머리·목을 실제로 맞았을 때만 — 엉뚱한 기절 요청(die('기절'))은 머리를 떼지 않는다
        if (this.physiology.deathRequiresHeadDetachment && this.consciousness <= 0) this.detachHeadFromWound(h);
      }
      return;
    }

    // 베기/찌르기 → 상처 + 출혈. 찌르기는 ×1.6 (가슴 찌르기 +0.25 는 이것과 겹쳐 지움 — 사장님 9/30 14:30, 128판 0회)
    const bleedPerSev = h.bleedPerSev;
    const bleed = this.physiology.bleeds ? sev * bleedPerSev * (h.type === 'stab' ? 1.6 : 1) : 0; // 피 없는 몸(병마용)은 상처만 남고 출혈 0
    this.bleed += bleed;
    this.wounds.push({ part: h.part, type: h.type, severity: sev, bleed, local: h.local.clone() });
    if (COMBAT.limbSever !== 'off') this.limbSeverCheck(h); // 팔·다리 절단 후보 (count: 세기만 / on: 관절 떼기)

    // 치명상
    if (Z === 'neck' && sev > 0.5) {
      // 참수 (COMBAT.decapitate): 칼이 목을 가르고 지나간 베기만. 튕긴 충돌·찌르기·둔기·총은 아니다
      //  흙 몸(병마용)은 사람에게 치명인 목 상처(베기·찌르기 모두)면 목이 부서져 머리가 떨어진다 (샛별 901b1f39 — 같은 문턱 0.5)
      const decap = this.physiology.deathRequiresHeadDetachment || (COMBAT.decapitate && h.type === 'cut' && h.pass && h.passing);
      if (decap) this.decapitate(sev, bleed);
      this.die('목', !!h.finishPower);
      if (decap) COMBAT_HOOKS.onDecapitate?.(this, this.bodies.head);
    } else if (Z === 'head' && ((h.type === 'cut' && sev > 0.8) || (h.type === 'stab' && sev > 0.5))) {
      if (this.physiology.deathRequiresHeadDetachment) this.detachHeadFromWound(h); // 흙 몸: 사람에게 치명인 머리 상처면 머리가 떨어지고 그래서 죽는다
      else this.die('머리', !!h.finishPower);
    }

    // 팔다리 기능
    const limb = WOUND_LIMB[h.part];
    if (limb) {
      this.limbs[limb] = Math.max(0, this.limbs[limb] - sev * LIMB_LOSS);
      if (limb === 'armS' && this.limbs.armS < VITALS.dropSwordArm) this.dropSword();
    }
    if (Z === 'head' && h.type === 'cut') this.consciousness -= ((sev * 0.5) / this.vitality) * this.koK; // 버티는 힘 (10/24) · 머리 부상 몫 koK (11/21 D)
  }

  /**
   * 참수: 목 관절(가슴 → 머리)을 뗀다. 물리 스텝 밖(combat.afterStep → strike → applyWound)에서만 불린다.
   *  머리 몸·콜라이더·겉모습(얼굴·눈·머리카락·투구)은 그대로 — 머리는 칼·끌림이 준 속도 그대로 날아간다(더하는 힘 없음).
   *  몸통엔 목 단면 상처(stump, 가슴 기준 목 관절 자리): 목 상처와 같은 출혈. 되살아나지 않는다(revive.js tryRevive)
   */
  decapitate(sev, bleed) {
    const J = this.jointByName.head;
    if (!J?.joint || this.decapitated) return false; // 이미 뗐다 (흙 몸은 머리 상처가 여러 번 올 수 있다 — 사람 길은 처음 한 번뿐이라 그대로)
    const a = J.joint.anchor1(); // 가슴 몸 기준 목 관절 자리
    this.world.removeImpulseJoint(J.joint, true);
    this.joints.splice(this.joints.indexOf(J), 1); // 근육을 더는 걸지 않는다 (applyPose 의 J.head 목표 쓰기는 아무 데도 안 간다)
    J.joint = null;
    this.decapitated = true;
    if (!this.physiology.bleeds) bleed = 0; // 피 없는 몸: 목 단면도 출혈 0
    this.bleed += bleed;
    this.wounds.push({ part: 'chest', type: 'cut', severity: sev, bleed, local: new THREE.Vector3(a.x, a.y, a.z), stump: true });
    return true;
  }

  /**
   * 흙 몸(병마용 — 목 관절이 떨어져야만 죽는 몸)의 머리 떨어짐: 사람에게 치명인 머리 베기·찌르기, 기절 문턱을 넘은 머리·목 둔타가 목을 부순다 (샛별 901b1f39 그대로).
   *  새 힘·배율 없음 — 머리는 칼·끌림이 준 속도 그대로 날아간다. 목을 뗀 뒤에야 die 가 받아들여진다
   */
  detachHeadFromWound(h) {
    if (!this.decapitate(h.severity, 0)) return;
    this.die(h.zone === 'neck' ? '목' : '머리', !!h.finishPower);
    COMBAT_HOOKS.onDecapitate?.(this, this.bodies.head);
  }

  /**
   * 팔·다리 절단 후보 — 베인 부위(h.part)에서 가장 가까운 뗄 수 있는 관절과 그 거리(m). 조건은 설계 §2:
   *  통과 베기(cut·pass·passing·!stuck)만 보고, 문턱(심각도·반경)은 여기서 안 자른다 — count 모드는 전부 기록하고 on 모드가 문턱을 댄다.
   *  h.local 은 베인 부위 몸체 틀의 점(combat.analyze vicLocal). 'own' 관절의 anchor2()·'child' 관절의 anchor1() 이 같은 틀이다.
   */
  limbSeverTarget(h) {
    const cands = LIMB_SEVER_JOINTS[h.part];
    if (!cands || !h.local) return null;
    let best = null;
    for (const [name, side, kind] of cands) {
      const J = this.jointByName[name];
      if (!J?.joint) continue; // 이미 뗀 관절
      const a = side === 'own' ? J.joint.anchor2() : J.joint.anchor1();
      const dist = Math.hypot(h.local.x - a.x, h.local.y - a.y, h.local.z - a.z);
      if (!best || dist < best.dist) best = { joint: name, kind, dist };
    }
    return best;
  }

  limbSeverCheck(h) {
    if (h.type !== 'cut' || !h.pass || !h.passing || h.stuck) return;
    const t = this.limbSeverTarget(h);
    if (!t) return;
    if (COMBAT.limbSever === 'count') {
      if (LIMB_SEVER_COUNT.events.length >= 20000) LIMB_SEVER_COUNT.events.shift(); // 상한(브라우저 콘솔에서 count 모드를 켜 둬도 안 불어남)
      LIMB_SEVER_COUNT.events.push({ victim: this.name, part: h.part, joint: t.joint, kind: t.kind, dist: +t.dist.toFixed(4), severity: +h.severity.toFixed(3), energy: Math.round(h.energy), weapon: this.foe?.weaponSpecId ?? null, state: this.state });
    }
    if (COMBAT.limbSever === 'on' && h.severity >= COMBAT.limbSeverSeverity && t.dist <= COMBAT.limbSeverRadius) this.sever(t, h);
  }

  /** 관절 정의 다시 셈(생성자와 같은 변형 순서) — 수동 관절 재생성에 쓴다 */
  jointDefFor(childName) {
    const jdefs = jointDefs(this.side);
    hybridJointDefs(jdefs);
    humanJointDefs(jdefs, this.side);
    return jdefs.find((jd) => jd.c === childName) || null;
  }

  /**
   * 모터 없는 수동 관절(같은 자리·같은 한계). 떨어진 부위 안쪽 관절(무릎 아래 발목, 어깨 아래 팔꿈치 …)에 쓴다.
   *  모터 축을 0·0 으로 두면 Rapier 0.19.3 에선 속도 잠금이라(10/7 A-021) 설정하지 않은 축으로 새로 만든다 — 그래야 잘린 다리가 막대처럼 굳지 않는다.
   */
  passiveJoint(childName) {
    const jd = this.jointDefFor(childName);
    if (!jd) return null;
    const RAPIER = this.R;
    const P = new THREE.Vector3(...jd.at);
    const rp = this.localRot[jd.p];
    const rc = this.localRot[jd.c];
    const a1 = P.clone().sub(this.localPos[jd.p]).applyQuaternion(rp.clone().invert());
    const a2 = P.clone().sub(this.localPos[jd.c]).applyQuaternion(rc.clone().invert());
    const data = jd.type === 'hinge' ? RAPIER.JointData.revolute(vecArg(a1), vecArg(a2), { x: 0, y: 0, z: 1 }) : RAPIER.JointData.spherical(vecArg(a1), vecArg(a2));
    const joint = this.world.createImpulseJoint(data, this.bodies[jd.p], this.bodies[jd.c], true);
    if (jd.manual) return joint;
    if (jd.type === 'hinge') joint.setLimits(jd.lim[0], jd.lim[1]);
    else ['x', 'y', 'z'].forEach((ax, i) => joint.rawSet.jointSetLimits(joint.handle, MOTOR_AXES[i], jd.lim[ax][0], jd.lim[ax][1]));
    return joint;
  }

  /**
   * 팔·다리 절단 (설계 docs/strike/limb_sever_design_2026-10-07.md §3). 물리 스텝 밖(combat.afterStep → strike → applyWound)에서만.
   *  관절을 떼고(힘·속도 더하지 않음), 떨어진 부위 안쪽 관절은 수동 관절로 다시 만들며, 몸값(totalMass)·gait 받침을 고치고,
   *  떨어진 부위는 잔해(상처를 내지도 받지도 않음, colliderInfo.detached). 칼 팔이면 칼은 잘린 아래팔과 함께 간다(쥠 관절 그대로, armed 만 false).
   *  다리를 잃으면 서지 않는다(한 다리 보행 없음) — 부활은 참수 아닌 한 허용(사장님 10/8 00:20), 누운 채 손목 제어는 오늘처럼 산다.
   */
  sever(t, h, quiet = false) { // quiet: 판 시작부터 없는 팔다리(startSevered) — 단면 상처 · 출혈 · 기록 · 효과 걸이 없음 (싸움 길은 그대로)
    const J = this.jointByName[t.joint];
    if (!J?.joint) return false;
    const PARTS = { farmS: ['farmS'], farmO: ['farmO'], uarmS: ['uarmS', 'farmS'], uarmO: ['uarmO', 'farmO'], shinF: ['shinF', 'footF'], shinB: ['shinB', 'footB'], thighF: ['thighF', 'shinF', 'footF'], thighB: ['thighB', 'shinB', 'footB'] }[t.joint];
    const limb = { farmS: 'armS', uarmS: 'armS', farmO: 'armO', uarmO: 'armO', shinF: 'legF', thighF: 'legF', shinB: 'legB', thighB: 'legB' }[t.joint];
    const jd = this.jointDefFor(t.joint);
    const parentName = jd ? jd.p : null;
    const a1 = J.joint.anchor1(); // 몸 쪽 부위 틀의 단면 자리
    const a2 = J.joint.anchor2(); // 떨어진 부위 틀의 단면 자리 (겉모습 limb_fx)
    // 1. 관절 떼기 (속도·힘은 그대로)
    this.world.removeImpulseJoint(J.joint, true);
    J.joint = null;
    this.joints = this.joints.filter((j) => j !== J);
    this.detachedParts ||= new Set();
    this.severedLimbs ||= new Set();
    const fresh = PARTS.filter((p) => !this.detachedParts.has(p)); // 같은 팔다리를 두 번 자를 때(팔꿈치 뒤 어깨) 이미 떨어진 부위는 다시 빼지 않는다 (10/8 검토 3)
    for (const p of PARTS) this.detachedParts.add(p);
    this.severedLimbs.add(limb);
    if (t.joint === 'uarmS' && this.shoulderRopes) { // 칼 어깨 면 밧줄(shoulderOn)은 가슴↔위팔 관절이라 함께 뗀다 (10/8 검토 4)
      for (const j of this.shoulderRopes) this.world.removeImpulseJoint(j, true);
      this.shoulderRopes = null;
    }
    // 2. 떨어진 부위 안쪽 관절 → 모터 없는 수동 관절
    for (const p of PARTS.slice(1)) {
      const Ji = this.jointByName[p];
      if (!Ji?.joint) continue;
      this.world.removeImpulseJoint(Ji.joint, true);
      this.joints = this.joints.filter((j) => j !== Ji);
      Ji.joint = this.passiveJoint(p);
      Ji.passive = true;
    }
    // 3. 몸값·받침 (제어기가 보는 질량만; 몸체 질량·속도는 손대지 않는다)
    let lost = 0;
    for (const p of fresh) {
      const b = this.bodies[p];
      for (let i = 0; i < b.numColliders(); i++) {
        const col = b.collider(i);
        lost += col.mass();
        const info = this.colliderInfo.get(col.handle);
        if (info) info.detached = true;
      }
    }
    this.totalMass = Math.max(1, this.totalMass - lost);
    if (this.gait) this.gait.Mg = this.totalMass * 9.81;
    // 4. 기능
    this.limbs[limb] = 0;
    if (limb === 'armS') {
      this.armed = false; // 칼은 잘린 아래팔이 쥔 채 떨어진다 (gripJoint·gripCone 그대로). combat.pairOf 는 armed 아닌 칼의 접촉에 상처를 안 적는다
      this.aimOff = true;
      this.prevAim = null;
      for (const col of this.swordColliders) { const info = this.colliderInfo.get(col.handle); if (info) info.detached = true; }
    }
    if (limb === 'armO') this.gripping = false;
    if (limb === 'legF' || limb === 'legB') {
      this.missingLeg = true;
      if (this.gait?.active) this.gait.exit();
      this.knockDown(true);
      this.downTime = 1e9; // 서지 않는다 (updateState 의 getup 전이도 missingLeg 를 본다)
    }
    if (quiet) return fresh;
    // 5. 상처·출혈: 떨어진 부위의 상처는 더는 몸의 피가 아니다; 단면 상처를 몸 쪽 부위에 (참수와 같은 꼴)
    for (const w of this.wounds) if (this.detachedParts.has(w.part) && !w.detached) { this.bleed = Math.max(0, this.bleed - w.bleed); w.bleed = 0; w.detached = true; }
    const bleed = this.physiology.bleeds ? h.severity * (h.bleedPerSev ?? 0.012) : 0; // 피 없는 몸(병마용): 단면 출혈 0 (샛별 901b1f39 limb_sever 와 같은 뜻)
    this.bleed += bleed;
    this.wounds.push({ part: parentName, type: 'cut', severity: h.severity, bleed, local: new THREE.Vector3(a1.x, a1.y, a1.z), stump: true, limb: t.kind });
    this.severed ||= [];
    this.severed.push({ joint: t.joint, kind: t.kind, parts: PARTS, limb, parent: parentName, severity: h.severity, energy: h.energy, dist: t.dist, parentLocal: { x: a1.x, y: a1.y, z: a1.z }, childLocal: { x: a2.x, y: a2.y, z: a2.z } });
    COMBAT_HOOKS.onSever?.(this, t.kind, PARTS.map((p) => this.bodies[p]), parentName);
    return true;
  }

  /**
   * 판 시작부터 없는 팔다리 (생사전 11/21 C — 지난 경기에 잘린 팔다리는 대회 끝까지 돌아오지 않음 · saengsa_match.js snapshotFromPerson lost → applySnapshot):
   *  싸움의 절단(sever)과 같은 관절 떼기 · 수동 관절 · 몸값 · 기능(빈손 팔이면 두 손 쥐기 없음 — gripping · limbs.armO 0) 뒤, 떨어진 부위(와 칼 팔이면 칼)를
   *  세계에서 끄고(몸 · 충돌 없음) 그림을 숨긴다 — 잔해 · 떨어진 팔 · 피 · 소리 · 단면 상처 없음(들고 온 부상은 따로 닫힌 상처로 옴). 어깨 · 엉덩이에서 뗌.
   *  생사전은 빈손 팔(armO)만 들어온다(칼 팔 · 다리를 잃은 사람은 이탈 — 나서지 못함). 판을 세운 뒤 · 첫 스텝 전에만. 돌려줌: 뗐나
   */
  startSevered(limb) {
    const joint = { armS: 'uarmS', armO: 'uarmO', legF: 'thighF', legB: 'thighB' }[limb];
    if (!joint || this.severedLimbs?.has(limb)) return false;
    const fresh = this.sever({ joint, kind: limb.startsWith('arm') ? 'shoulder' : 'hip', dist: 0 }, null, true);
    if (!fresh) return false;
    const off = new Set(fresh.map((p) => this.bodies[p]));
    if (limb === 'armS') for (const col of this.swordColliders ?? []) { const b = col.parent(); if (b) off.add(b); }
    for (const b of off) b.setEnabled(false);
    for (const m of this.meshes) if (off.has(m.rb)) m.group.visible = false;
    return true;
  }

  /**
   * 투구가 벗겨져 날아간다 (따로 굴러다니는 물체가 된다). 조각으로 나뉜 투구(마르그레테 뿔 투구, userData.pieces)는
   * ARMOR.on 이면 벗겨지는 대신 부서져 흩어진다(shatterHelmet). 어느 쪽이든 그 뒤로는 맨머리다
   * 기력은 건드리지 않는다 — 대기실 케틀 햇의 최대 기력 130 은 그 판 그대로 (main.js newRound · 사장님 결정 10/16 08:1x '아이템은 사라져도 효과는 그대로 둬.')
   */
  knockOffHelmet(dir, energy) {
    if (!this.hasHelmet || !this.helmetGroup) return;
    if (ARMOR.on && this.helmetGroup.userData.pieces) return this.shatterHelmet(dir, energy);
    this.hasHelmet = false;
    // 도는 힘은 방어구 전용 난수로 (Math.random 을 쓰면 시드 시뮬에서 벗겨진 뒤의 AI 난수 흐름이 바뀐다).
    //  ARMOR 를 끄면 예전처럼 Math.random — 방어구를 넣기 전 기준선과 바이트 단위로 같게
    const rnd = ARMOR.on ? () => this.armorRandom() : Math.random;
    const R = this.R;
    const head = this.groups.head;
    const wp = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    this.helmetGroup.getWorldPosition(wp);
    this.helmetGroup.getWorldQuaternion(wq);
    head.remove(this.helmetGroup);
    this.scene.add(this.helmetGroup);
    const rb = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z).setRotation(vecQ(wq)).setAngularDamping(0.5),
    );
    this.world.createCollider(
      R.ColliderDesc.cylinder(0.04, 0.2).setMass(1.3).setFriction(0.7).setRestitution(0.3).setCollisionGroups(HELMET_GROUPS),
      rb,
    );
    const k = Math.min(1, energy / 250);
    rb.applyImpulse({ x: dir.x * 3 * k, y: 1.5 + 1.5 * k, z: dir.z * 3 * k }, true);
    rb.applyTorqueImpulse({ x: (rnd() - 0.5) * 0.3, y: (rnd() - 0.5) * 0.3, z: (rnd() - 0.5) * 0.3 }, true);
    this.meshes.push({ rb, group: this.helmetGroup, kind: 'loose' });
  }

  /**
   * 이 부위의 이 점(부위 몸 좌표)이 남아 있는 판금 밑인가. 가슴판·배 판띠(몸통을 감싼다)는 부위 전체,
   * 견갑·손목 보호대·정강이받이·골반 아래 자락은 아직 붙어 있는 판이 덮은 곳(± ARMOR.plate.coverMargin)만.
   * ARMOR 를 끄면 plate 가 비어 있어 늘 아니다
   */
  platedAt(part, local) {
    if (!((this.plate[part] ?? 0) > 0)) return false;
    const B = this.plateBoxes[part];
    if (!B.partial) return true;
    for (const b of B.list) if (b.box.distanceToPoint(local) <= ARMOR.plate.coverMargin) return true;
    return false;
  }

  /** 몸통·다리 판금이 하나라도 남아 있나 (걷는 최고 속도 × ARMOR.moveMul). 팔 판만 남거나 다 부서지면 아니다. ARMOR 끔이면 늘 아니다 */
  wearsPlate() {
    for (const k of this.plateGait) if ((this.plate[k] ?? 0) > 0) return true;
    return false;
  }

  /** 맞은 점(부위 몸 좌표)에서 가장 가까운 판금 메쉬 (흔적을 붙일 곳) */
  plateMeshNear(part, local) {
    let best = null;
    let bd = Infinity;
    for (const b of this.plateBoxes[part]?.list ?? []) {
      const d = b.box.distanceToPoint(local);
      if (d < bd) (bd = d), (best = b.mesh);
    }
    return best;
  }

  /**
   * 이베리아 이어 긋기 흐름 A (10/21 — config IB_FLOW, 기본 켬): 휘두르기(skill.swinging — 사람 · AI 같은 문턱)를 이어 가는지 읽어 ibFlowOn 을 둔다.
   *  이어 감 = 앞 휘두르기가 끝난 뒤 이어짐 창(0.6 s) 안에 다시 휘두름 · 휘두르는 채로 손 방향이 90° 넘게 꺾임(둥글게 돌리기). 켜진 채로 그 휘두르기 동안 + 끝난 뒤 창까지.
   *  (B 손목 힘 한도는 10/21 유파 패시브 wristK 로 옮김 — 이어 긋기와 상관없이 늘)
   *  10/28 22:0x 사장님 'A로 해'(진짜 이어 그을 때만 — IB_FLOW.detect 'a' · 확인표 2722): 휘두르기 끝 = 손 목표가 문턱 밑에 물리 endSteps(2) 스텝 넘게 머묾
   *   (60 Hz 화면은 물리 두세 스텝에 한 번 손가락이 움직여 문턱 근처에서 휘두르기 표시가 한 스텝씩 꺼졌다 켜짐 → 혼자 벤 칼도 '끝나고 곧 다시'로 읽혔음) ·
   *   진짜 긋기 = 손 목표 빠르기 최고가 cutSpeed(5 패드 m/s) 이상인 휘두르기(감기 · AI 준비 손 2.2 ~ 3.8 은 아님) — 이어 감 = 마지막 진짜 긋기가 끝나고 창 안에 시작한 휘두르기
   *   (사이에 낀 감기는 창을 끊지도 잇지도 않음) · 90° 꺾임은 꺾이기 전 몫이 진짜 긋기일 때만 · 흐름은 그 휘두르기도 진짜 긋기일 때만(최고가 cutSpeed 를 넘은 뒤 + 끝난 뒤 창까지).
   */
  updateIbFlow(dt) {
    if (this.swordArt?.tradition !== 'iberian' || kitOff(this, 'ibFlow')) { this.ibFlowOn = false; return; } // 사람은 스킬트리 B5 '이어 긋기 · 흐름' (10/21)
    const win = UNIQUE_ASSIST.afterWindow; // 이어짐 창 0.6 s (게임 하나 — 10/21)
    const t = (this.ibFlowT = (this.ibFlowT ?? 0) + dt);
    const sk = this.skill, raw = !!sk.swinging, v = sk.vel, sp = Math.hypot(v.x, v.y);
    if (raw) this.ibFlowLow = 0;
    else if (this.ibFlowSw && (this.ibFlowLow = (this.ibFlowLow ?? 0) + 1) === 1) this.ibFlowLowT = t; // 문턱 밑으로 처음 내려간 때 = 끝난 때(굳으면)
    const sw = (raw || (!!this.ibFlowSw && this.ibFlowLow <= IB_FLOW.endSteps)) && !(this.ibLinkWait && !this.ibFlowSw); // 11/15 넘기기 기다림(앞 칼이 끝 자리로 가는 동안 — unique_assist.js linkTick 'wait'): 앞 칼은 그대로 끝나고 다음 칼 손가락 첫머리는 새 긋기가 아님
    // 이어 돌리기 (11/14 B7 — iberian_link.js · IB_LINK): 도는 동안은 긋기가 아님 — 원을 부른 손가락 첫머리(휘두르기로 읽혔어도)는 셈에서 빼고(ibCutN 은 앞 칼 그대로) ·
    //  사슬을 쥔 채 이어짐 창 시계를 원 끝까지 미룸(마지막 진짜 긋기 끝 = 지금) — 원이 끝나고 그은 칼이 사슬의 다음 칼(n + 1)
    if (this.ibLink) {
      // 11/15 다음 칼 입력이 앞 진짜 긋기가 아직 휘두르는 동안 들어와 넘기기가 시작됨(unique_assist.js linkTry) — 그 긋기를 여기서 끝난 칼로 셈 (사슬 길이 · 끝난 때)
      if (this.ibFlowSw && (this.ibFlowPk ?? 0) >= IB_FLOW.cutSpeed) this.ibLastN = this.ibFlowChain ? this.ibCutN ?? 0 : 0;
      this.ibFlowSw = false;
      this.ibFlowLow = 0;
      this.ibCutN = this.ibLastN ?? 0;
      this.ibFlowChain = true;
      this.ibFlowWasCut = true;
      this.ibFlowEnd = this.ibFlowCutEnd = t;
      this.ibFlowOn = false;
      return;
    }
    if (sw) {
      const u = sp || 1;
      if (!this.ibFlowSw) {
        this.ibFlowChain = t - (this.ibFlowCutEnd ?? -9) <= win;
        this.ibCutN = this.ibFlowChain ? (this.ibLastN ?? 0) + 1 : 0; // 이어지는 흐름 (B6 — 10/29 01:5x): 이 칼의 이어 그은 수 (사슬 첫 이은 칼 1 · 다음 2 …)
        if (!this.ibFlowChain) this.ibChainN0 = 0; // 새 사슬 — 첫 칼 n 0 (세 칼 셈의 1 번째)
        this.ibFlowDir = [v.x / u, v.y / u];
        this.ibFlowPk = this.ibFlowLeg = sp;
      } else {
        if (raw && this.ibFlowDir && (v.x * this.ibFlowDir[0] + v.y * this.ibFlowDir[1]) / u < 0) { // 90° 넘게 꺾임 = 둥글게 이어 감 (꺾이기 전 몫이 진짜 긋기일 때)
          if (this.ibFlowLeg >= IB_FLOW.cutSpeed) {
            this.ibFlowChain = true;
            this.ibLastN = this.ibCutN ?? 0; // 꺾이기 전 몫 = 진짜 긋기 하나 · 꺾인 뒤 몫이 그다음 수
            this.ibCutN = this.ibLastN + 1;
          }
          this.ibFlowDir = [v.x / u, v.y / u];
          this.ibFlowLeg = sp;
        } else if (sp > this.ibFlowLeg) this.ibFlowLeg = sp;
        if (sp > this.ibFlowPk) this.ibFlowPk = sp;
      }
    } else if (this.ibFlowSw) {
      this.ibFlowEnd = this.ibFlowLowT;
      this.ibFlowWasCut = this.ibFlowPk >= IB_FLOW.cutSpeed;
      if (this.ibFlowWasCut) {
        this.ibFlowCutEnd = this.ibFlowLowT; // 마지막 진짜 긋기가 끝난 때
        this.ibLastN = this.ibFlowChain ? this.ibCutN ?? 0 : 0; // 사슬 길이 (이어 감이 아닌 진짜 긋기면 0 부터 — 사슬이 끊김)
      }
    }
    this.ibFlowSw = sw;
    const real = sw ? this.ibFlowPk >= IB_FLOW.cutSpeed : !!this.ibFlowWasCut && t - (this.ibFlowEnd ?? -9) <= win;
    this.ibFlowOn = !!this.ibFlowChain && real;
    if (!this.ibFlowOn && !sw) this.ibFlowChain = false;
    if (!this.ibFlowChain) this.ibTradeUsed = false; // 맞바꿈 (B12 — 11/14): 흐름 사슬이 끊기면 다시 한 번
    if (!this.ibFlowChain && this.ibLinkK) this.ibLinkK = 0; // 11/15 넘김 수 (사슬 칼 빠르기 — iberian_link.js linkBoost): 사슬이 끊기면 처음부터
    if (this.ibBoost) {
      // 11/15 사슬 칼 빠르기 시제품 (기본 끔): 이은 칼이 휘두르기를 시작해 끝날 때까지 · 사슬이 끊기면 거둠
      if (raw) this.ibBoost.on = true;
      else if (this.ibBoost.on || !this.ibFlowChain) this.ibBoost = this.ibBoostK = null;
    }
  }

  /**
   * 맞바꿈 (이베리아 B12 '멈추지 않는 칼' — 11/14 사장님 '맞바꿈 새 칸으로' · 새 안 '이어돌리기 중에 피격돼도 1회 무시하는 대신 기력 소모' · config IB_LINK.trade):
   *  이어 돌리기(머리 위 원 — f.ibLink) 동안 몸에 든 칼날 맞음 하나를 상처 · 의식 · 아픔 없이 넘기고, 그 대신 그 무기로 베기 한 번 값의 기력
   *  (STAMINA.cutCost × 무기 무게 배율 — config UNIQUE_ASSIST.rdDrainCut 줄과 같은 셈)을 씀. 흐름 사슬 하나에 한 번(사슬이 끊기면 다시 — updateIbFlow).
   *  기력이 그 값보다 적으면 못 넘김(그대로 맞음). 사람은 스킬트리 B12 칸('ibTrade') · AI 이베리아는 늘(11/14 사장님 'ai에게도 똑같이' — IB_LINK.ai 로 AI 도 이어 돌림). 칼끼리 맞음(돌던 칼을 쳐서 원이 멈춤)은 넘기지 않음 — combat.js strike 의 몸 맞음만.
   *  같은 칼(그 공격 번호)이 같은 길에 다른 부위를 잇달아 치는 것(넘긴 때부터 원 한 번 시간 IB_LINK.time 안)은 한 맞음으로 함께 넘김(기력은 한 번).
   *  combat.js strike 가 상처를 놓기 전에 부름: 넘기면 true (상처 · 의식 · 아픔 · 그 맞음에 딸린 무릎 꺾기 · 칼 떨구기 굴림 없음 · 물리 충돌은 그대로).
   */
  /** 맞바꿈 창 (11/15 사장님 '맞바꿈이 너무 짧아지면 안돼. 차라리 공격 사이의 n초, 이런 식으로 고정해.'): 넘기기(이어 돌리기)를 시작한 때부터 IB_LINK.tradeT 동안 — 넘김이 짧게 끝나 다음 칼이 나가도 창은 끝까지 */
  ibTradeWin() {
    return !!this.ibLink || (!!this.ibTradeOpen && (this.ibFlowT ?? 0) - this.ibTradeOpen.t0 <= IB_LINK.tradeT + 1e-9);
  }
  ibTradeTry(att, r) {
    const k = this.ibTradeHit;
    if (k && k.from === att && k.attackId && k.attackId === att?.stamina?.attackId && (this.ibFlowT ?? 0) - k.t <= IB_LINK.tradeT) { // 넘긴 그 칼이 같은 길에 다른 부위를 마저 침 (넘긴 때부터 맞바꿈 창 시간 안)
      k.sev += r.type === 'blunt' ? 0 : r.severity ?? 0;
      return true;
    }
    if (!this.ibTradeWin() || this.ibTradeUsed || this.swordArt?.tradition !== 'iberian' || kitOff(this, 'ibTrade')) return false; // AI 도 같은 규칙 (11/14 사장님 'ai에게도 똑같이' — AI 는 칸 없이 늘 가짐: kitOff 는 skillKit 이 없으면 false)
    const S = this.stamina, cost = STAMINA.cutCost * (S.weight ?? 1);
    if (!S.infinite && S.value < cost) return false;
    S.spend('attack', cost);
    this.ibTradeUsed = true;
    this.ibTradeHit = { from: att, attackId: att?.stamina?.attackId ?? 0, sev: r.type === 'blunt' ? 0 : r.severity ?? 0, t: this.ibFlowT ?? 0 };
    const L = (this.ibTradeLog ??= []); // 재기 (school_balance ib · ib_link.mjs)
    L.push(this.ibTradeHit);
    this.ibTradeCost = (this.ibTradeCost ?? 0) + cost;
    return true;
  }
  /** 세 번째 기력 0 칼이 듦 (stamina.js chargeAttack — 이어지는 흐름 B6): 재기만 */
  ibFreeCut() {
    this.ibFreeCuts = (this.ibFreeCuts ?? 0) + 1; // 재기
  }

  /**
   * 이어지는 흐름 (이베리아 B6 — 사장님 10/29 01:5x '상한 없음' · config IB_FLOW): 이 몸이 받나 — 사람만(AI 몸 그대로 · 관문 판 그대로) · 스킬트리 B6 칸 · 흐름 읽기 'a'(진짜 이어 긋기)
   *  11/14 유파 플랜 2 단계: 플랜이 있는 이베리아 AI 몸(ibChainAi — ai_plan_ib.js ibInit · config AI_PLAN.ib.chainBody)도 사람과 같은 규칙 (셋째 칼 기력 0 — 띠별 기력의 '유파 기력 장치')
   */
  ibChainOn() {
    return (!this.aiControlled || !!this.ibChainAi) && this.swordArt?.tradition === 'iberian' && !kitOff(this, 'ibFlow') && !kitOff(this, 'ibChain');
  }
  /** 지금 칼의 이어 그은 수 n (이어 그은 진짜 긋기가 아니면 0) — 흐름이 켜진 동안 · 휘두르기가 막 시작돼 읽기가 아직 못 본 스텝은 미리 셈 (stamina.js 가 같은 스텝에 긋기를 청구할 때) */
  ibChainN() {
    if (this.ibFlowSw) return this.ibFlowChain ? this.ibCutN ?? 0 : 0;
    if (this.skill?.swinging) return (this.ibFlowT ?? 0) - (this.ibFlowCutEnd ?? -9) <= UNIQUE_ASSIST.afterWindow ? (this.ibLastN ?? 0) + 1 : 0;
    return this.ibFlowOn ? this.ibCutN ?? 0 : 0;
  }
  /** 지금 이어 긋기 창 안인가 (풍차 베기 누름 시작 — unique_assist.js holdTick): 창 안이면 그 사슬 길이(이어 그은 수 · 0 이상), 아니면 −1 */
  ibFlowChainNow() {
    if (kitOff(this, 'ibFlow') || this.swordArt?.tradition !== 'iberian') return -1;
    return (this.ibFlowT ?? 0) - (this.ibFlowCutEnd ?? -9) <= UNIQUE_ASSIST.afterWindow ? this.ibLastN ?? 0 : -1;
  }
  /** 흐르는 긋기 위력 (combat.js analyze): 흐름이 켜진 채 맞힌 긋기 × IB_FLOW.power · 이어지는 흐름(B6)이면 더하기 1 + (power − 1) × n (상한 없음 — 사장님 10/29 01:5x) */
  /** B4 내려침이 나가는 중인가 (끌고 가는 칼 또는 그 요청의 수가 풍차 베기 길 rd — 사람 windFire · AI rdFire): 흐름과 무관 (10/31 19:xx) */
  rdStrikeNow() {
    const I = this.iai ?? this.iaiReq;
    return !!I?.moves?.[Math.max(0, I.mi ?? 0)]?.rd;
  }
  ibFlowK() {
    if (!this.ibFlowOn) return 1;
    if (this.rdStrikeNow()) return 1; // B4 칼은 흐름이 켜져 있어도 흐름 위력 없음 (10/31 19:xx 사장님 '풍차베기는 이어지는 흐름과 무관한 게 낫겠어' — 확인표 3292)
    if (!this.ibChainOn()) return IB_FLOW.power;
    return 1 + (IB_FLOW.power - 1) * Math.max(1, this.ibCutN ?? 1);
  }
  /**
   * 이어지는 흐름 긋기 기력 배율 (stamina.js chargeAttack — 베기만 · 사장님 10/29 14:1x '세 번째 긋기는 기력을 소모하지 않는 걸로' · 14:2x '세 칼마다' · 확인표 2741):
   *  사슬의 몇 번째 칼(사슬 첫 칼 = 1 · 풍차 베기로 시작한 사슬은 풍차 베기가 1)이 IB_FLOW.freeEvery 의 배수면 0 · 아니면 1. 풍차 베기 칼 자체는 늘 1 (전 01:5x × 0.9ⁿ — 없앰)
   */
  ibChainCostK() {
    const every = IB_FLOW.freeEvery | 0;
    if (!(every > 0) || !this.ibChainOn()) return 1;
    if (this.rdStrikeNow()) return 1; // B4 칼은 세 칼마다 기력 0 자리가 아님 — 늘 보통 기력 (10/31 19:xx · 확인표 3292)
    const n = this.ibChainN();
    if (!(n > 0)) return 1;
    return (n - (this.ibChainN0 ?? 0) + 1) % every === 0 ? 0 : 1;
  }

  /** 곁눈 베기 무릎 꺾기 굴림 전용 난수 (파이터별 LCG, 결정적, Math.random 과 무관 — 10/21) */
  buckleRandom() {
    this._buckleSeed = (Math.imul(this._buckleSeed, 1664525) + 1013904223) >>> 0;
    return this._buckleSeed / 4294967296;
  }

  /** 방어구 연출 전용 난수 (파이터별 LCG, 결정적, Math.random 과 무관) */
  armorRandom() {
    this._armorSeed = (Math.imul(this._armorSeed, 1664525) + 1013904223) >>> 0;
    return this._armorSeed / 4294967296;
  }

  /**
   * 조각 투구의 파손: 내구도가 ARMOR.helmets[종류].shed 의 문턱 아래로 내려갈 때마다 그 단계의 조각이 떨어져 흩어진다
   * ('horn' = 맞은 쪽 뿔, 이미 없으면 남은 뿔). 떨어진 조각은 userData.pieces 에서 빼서 setHelmetWear 가 더는 건드리지 않게 한다
   * (그 함수는 없는 조각을 건너뛴다). 막는 정도는 내구도대로라 그대로다 — 사발은 완전 파손 때까지 남는다
   */
  shedHelmet(hs, h) {
    const P = ARMOR.on && this.hasHelmet ? this.helmetGroup.userData.pieces : null;
    const stages = hs.shed;
    if (!P || !stages) return;
    while (this._helmStage < stages.length && this.helmetIntegrity < stages[this._helmStage][0]) {
      let n = 0;
      for (const name of stages[this._helmStage++][1]) {
        const key = name === 'horn' ? nearHorn(P, h.local) : name;
        if (!key || !P[key]) continue;
        this.flingDebris(P[key], h.dir, h.energy);
        delete P[key];
        n++;
      }
      if (n) this.armorShed++;
    }
  }

  /** 조각 투구가 완전히 부서진다: 남은 조각(처음엔 7개: 사발·목가리개·첨탑·볏·뿔 둘·깃털 술)이 머리에서 떨어져 흩어졌다가 작아지며 사라진다 */
  shatterHelmet(dir, energy) {
    this.hasHelmet = false;
    this.armorBroke = true;
    const helm = this.helmetGroup;
    const P = helm.userData.pieces;
    for (const name in P) this.flingDebris(P[name], dir, energy);
    helm.removeFromParent(); // 빈 그룹. 붉은 옆머리·땋은 머리는 그룹 밖이라 머리에 남는다
  }

  /**
   * 판금이 맞아 닳는다 (armorWear: 에너지 ÷ wear + 제대로 맞은 한 번마다 perHit). 겉모습 함수 setPlateWear 가 있으면 닳은 정도를 넘긴다.
   * 파손(내구도 < ARMOR.plate.shedBelow): 본판(가장 큰 판)만 남고 곁 판(금띠·이음매 판·자락 끝단)이 떨어져 날아간다.
   * 완전 파손(0): 남은 판금 메쉬들이 떨어져 흩어졌다가 사라진다 — 그 뒤로 그 부위는 누비옷 판정이다.
   * 떨어진 메쉬는 userData.armor 와 plateBoxes 에서 빼서, 덮은 곳 판정·흔적·setPlateWear 가 붙어 있는 판만 보게 한다
   */
  wearPlate(part, energy, dir, zone = 'chest') {
    if (!((this.plate[part] ?? 0) > 0)) return; // 판이 없거나(ARMOR 끔) 이미 부서졌다
    const g = this.plateGroups[part];
    const B = this.plateBoxes[part];
    const left = Math.max(0, this.plate[part] - armorWear(ARMOR.plate, energy, zone));
    this.plate[part] = left;
    if (left > 0 && !B.shed && left < ARMOR.plate.shedBelow && B.list.length > 1) {
      // 파손: 본판(가장 큰 판)보다 한참 작은 곁 판(ARMOR.plate.trim 배 아래 — 금띠·이음매 판·자락 끝단)만 떨어져 나간다.
      //  하인리히 v2 견갑처럼 본판에 버금가는 판은 완전 파손 때까지 남는다
      B.shed = true;
      let main = B.list[0];
      for (const b of B.list) if (boxVolume(b.box) > boxVolume(main.box)) main = b;
      const vMain = boxVolume(main.box);
      const trim = B.list.filter((b) => b !== main && boxVolume(b.box) < ARMOR.plate.trim * vMain);
      for (const b of trim) this.dropPlateMesh(g, B, b.mesh, dir, energy);
      if (trim.length) {
        B.list = B.list.filter((b) => !trim.includes(b));
        this.armorShed++;
      }
    }
    setPlateWear(g, left);
    if (left > 0) return;
    this.platesBroken++;
    this.armorBroke = true;
    for (const b of B.list) this.dropPlateMesh(g, B, b.mesh, dir, energy);
    B.list = [];
  }

  /**
   * 판금 메쉬 하나를 부위에서 떼어 던진다 (userData.armor 에서도 뺀다). 금(outfits.js plateCrack, 첫 판의 앞면에 붙여 숨겨 둔 선)이
   * 붙은 판이면 금도 그 판에 붙여 같이 날아가게 한다 — 금만 몸에 남거나 따로 날지 않게
   */
  dropPlateMesh(g, B, mesh, dir, energy) {
    const A = g.userData.armor;
    const i = A.indexOf(mesh);
    if (i >= 0) A.splice(i, 1);
    if (mesh === B.host && g.userData.armorCracks?.length) {
      for (const c of g.userData.armorCracks) {
        mesh.attach(c);
        const k = A.indexOf(c);
        if (k >= 0) A.splice(k, 1);
      }
      g.userData.armorCracks = [];
    }
    this.flingDebris(mesh, dir, energy);
  }

  /**
   * 부서진 조각 하나를 장면으로 떼어 내 던진다 (월드 자세는 그대로). 물리 몸체 없이 겉모습만 날아가고
   * (debris.js scatterDebris — 칼 조각과 같은 모듈이 움직이고 치운다), ARMOR.debrisLife 초 안에 작아지며 사라진다.
   * 방향·도는 빠르기·수명은 방어구 전용 난수 — 조각을 띄우지 않는 헤드리스 시뮬에서도 똑같이 굴려서
   * 뒤따르는 방어구 난수(벗겨진 케틀햇이 도는 힘)가 브라우저와 같다
   */
  flingDebris(obj, dir, energy) {
    const r = () => this.armorRandom();
    const k = Math.min(1, energy / 250);
    const dx = dir?.x ?? 0;
    const dz = dir?.z ?? 0;
    const v = new THREE.Vector3(dx * (0.8 + 2.2 * k) + (r() - 0.5) * 1.6, 1.0 + 1.6 * r(), dz * (0.8 + 2.2 * k) + (r() - 0.5) * 1.6);
    const w = new THREE.Vector3((r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14);
    const [a, b] = ARMOR.debrisLife;
    scatterDebris(this.scene, obj, { vel: v, spin: w, life: a + (b - a) * r() });
  }

  /** 판이 바뀔 때(main.js newRound·배경 바꿈): 벗겨진 케틀햇(장면에 따로 있다)을 치운다. 흩어지던 조각은 debris.js clearDebris 가 치운다 */
  clearLoose() {
    // 모양 데이터만 푼다 (main.js newRound 가 캐릭터 그룹을 치우는 법과 같게)
    for (const m of this.meshes) if (m.kind === 'loose' && m.group.parent) {
      m.group.removeFromParent();
      m.group.traverse((o) => o.geometry?.dispose());
    }
  }

  /**
   * 칼날에 피가 묻는다. color = 벤 몸의 칼에 묻는 피 색(blood_palette.js blade — 안 주면 붉은 피 그대로).
   *  묻은 피 전체를 지금 벤 몸의 색으로 칠한다(샛별 저장소 6821e98c 와 같음 — 한 판에 벨 몸은 하나라 섞이지 않는다)
   */
  bloodyBlade(amount, color = BLOOD_RED.blade) {
    if (!this.bladeMesh) return;
    this.bladeBlood = Math.min(0.65, (this.bladeBlood || 0) + amount);
    this.bladeMesh.material.color.copy(this.bladeBaseColor).lerp(_bloodColor.setHex(color), this.bladeBlood);
  }

  dropSword() {
    if (!this.armed) return;
    this.armed = false;
    this.world.removeImpulseJoint(this.gripJoint, true);
    if (this.gripCone) for (const j of this.gripCone) this.world.removeImpulseJoint(j, true);
    this.gripCone = null;
  }

  /**
   * 손목 원뿔 (사람 관절 범위, 설계 P1 = ② 의 전제). 엔진 공 관절 축 한도는 기준(0)이 '칼이 아래팔에 수직'이라 원뿔을 못 그린다
   *  → 밧줄(rope, 두 점 사이 최대 거리)로 각을 정확히 막는다 (위 머리말: W 에서 u 로 L 인 점 ↔ n 으로 K 인 점, 거리 ≤ √(L²+K²−2LK·cosα) ⟺ 각 ≤ α):
   *   (1) 아래팔-칼 각 ≤ HUMAN.gripFlex: 아래팔 축 W + K·x(아래팔) ↔ 칼 축 W + L·y(칼)
   *   (2) 아래팔 돌림 ≤ HUMAN.forearmRoll: 경첩 축 W + K·z(아래팔) ↔ 칼 면 W + L·z(칼). 쥔 자세에서 칼 면 = 팔꿈치 경첩 축이라
   *       곧은 칼의 굴림 = 엎침·뒤침. 옆으로 꺾은 손목(요골·척골 치우침)도 같은 몫을 쓴다
   *  손목 W = 아래팔 몸체 (0.13, 0, 0) (손목 관절 자리 재사용, 기하. 막는 각은 L·K 와 무관). 칼을 놓치면 풀고(dropSword) 다시 쥐면 건다(revive.js)
   */
  gripConeOn() {
    if (this.gripCone) return;
    const R = this.R;
    const L = ROPE_L;
    const K = ROPE_K;
    const len = (deg) => Math.sqrt(L * L + K * K - 2 * L * K * Math.cos(deg * HD));
    const rope = (deg, a1, a2) => this.world.createImpulseJoint(R.JointData.rope(len(deg), a1, a2), this.bodies.farmS, this.sword, true);
    // 손목 W = 아래팔 몸체 (0.13, 0, 0) = 칼 몸체 원점 (위 gripJoint)
    this.gripCone = [rope(HUMAN.gripFlex, { x: 0.13 + K, y: 0, z: 0 }, { x: 0, y: L, z: 0 }), rope(HUMAN.forearmRoll, { x: 0.13, y: 0, z: K }, { x: 0, y: 0, z: L })];
  }

  /** 비정상 손목 교정 (아래 모듈 wristClamp 그대로 — 운동학 비기 secret_instant.js placeIai 가 부른다: 그 모듈이 fighter.js 를 부르면 모듈 차례가 꼬여서) */
  wristClamp(fx, aim, z, margin = 0) {
    return wristClamp(fx, aim, z, margin);
  }

  /** 손목 사람 범위 안 손 면 (아래 모듈 wristPlane 그대로 — 운동학 칼 secret_instant.js iaiSolve 의 칼끝 돌려 빼기가 부른다 · 10/28: 그 모듈이 fighter.js 를 부르면 모듈 차례가 꼬여서) · 칼 면 법선 또는 null */
  wristPlane(fx, zF, aim, pref, out) {
    return wristPlane(fx, zF, aim, pref, out);
  }

  /** 손목 척측 편위 한도 (°, HUMAN.ulnarDev 그대로 — 운동학 칼끝 돌려 빼기 secret_instant.js comboPlanArtThrust 가 찌르는 줄의 꺾임으로 읽는다 · 10/28) */
  ulnarMax() {
    return HUMAN.ulnarDev;
  }

  /** 아래팔 굴림 한도 (°, 손목 밧줄 HUMAN.forearmRoll 그대로 — 운동학 칼은 밧줄이 못 막아 secret_instant.js placeIai 의 굴림 묶음이 읽는다 · 제비 베기 되돌림 칼 10/25) */
  rollMax() {
    return HUMAN.forearmRoll;
  }

  /** 위팔 사람 범위 (u = 위팔 방향 · z = 아래팔 z, 가슴 틀 단위): 위팔 돌림(아래 모듈 armTwistOk — 팔꿈치 돌림 armOk ③ 과 같은 잣대) · 칼 어깨 들림 면(HUMAN.shoulderPlane —
   *  shoulderOn 밧줄의 두 반공간 u·n ≥ 0, 위 어깨 면 넘침 셈 phiOut 과 같은 식). 운동학 칼 secret_instant.js iaiSolve 의 팔꿈치 돌려 날 세우기(제비 베기 낮은 시작 — 11/08)가 부른다
   *  (운동학 위팔이 어깨 면 밧줄 밖이면 밧줄이 스텝마다 가슴을 잡아챔 · 그 모듈이 fighter.js 를 부르면 모듈 차례가 꼬여서) */
  armRangeOk(u, z) {
    const s = this.side;
    const [p0, p1] = HUMAN.shoulderPlane;
    if ([p1 - 90, p0 + 90].some((c) => Math.sin(c * HD) * u.x + s * Math.cos(c * HD) * u.z < 0)) return false;
    return armTwistOk(u, z, s);
  }

  /**
   * 칼 어깨 들림 면 −45°~130° (수평 벌림 45 · 수평 모음 130, HUMAN.shoulderPlane): 면 = atan2(앞, 바깥) 인 위팔 방향 u 가 두 반공간
   *  (면 40° 쪽 수평 n1 과 u 의 각 ≤ 90° → 면 −50~130, 면 45° 쪽 n2 → 면 −45~135) 의 교집합 = 쐐기 −45~130 에 있게 한다. 위팔 끝 쪽 점(어깨에서 L)
   *  ↔ 가슴에 붙은 먼 점(어깨에서 n 쪽 K) 밧줄 둘. 쐐기는 곧게 위·아래(들림 0·180)를 품으므로 들림 0~180 은 따로 막지 않는다.
   *  근사: 봉투의 폄 60°(늘어뜨린 팔을 뒤로)는 이 쐐기가 대신 막는다(팔을 −45° 면 뒤로 늘어뜨릴 수 없음) — 확인표 줄에 적음
   *  찍기(탭 마무리)도 이 밧줄을 풀지 않는다 (10/1 디렉터 워크플로, decisions.md 10/1 23:20): 옛 겨눔 손 자리(finish.js FINISH.hands 옆 0)가 수평 모음
   *  130° 끝에 걸려 찍기 즉사가 줄었던(맨몸 158→151 · 판금 98→65) 것은 손 자리를 한도 안으로 옮겨(확인표 121 줄, 157·104) 되살렸다. 탭 동안만
   *  이 밧줄·손목 원뿔의 닻을 관절 자리로 옮겨 느슨하게 하는 예외 안(후보 A, 가지 feat-finish-limits-A eb3e3cc, 156·97)은 채택하지 않았다
   */
  shoulderOn() {
    const R = this.R;
    const s = this.side;
    const L = ROPE_L;
    const K = ROPE_K;
    const [p0, p1] = HUMAN.shoulderPlane;
    const S = { x: ARM.shoulder[0], y: ARM.shoulder[1], z: ARM.shoulder[2] * s }; // 어깨 (가슴 몸체 기준, config ARM)
    const rope = (c) => {
      const n = { x: Math.sin(c * HD), z: s * Math.cos(c * HD) }; // 면 c 쪽 수평 방향 (가슴 틀: 앞 x, 바깥 = s·z)
      const j = this.world.createImpulseJoint(R.JointData.rope(Math.sqrt(L * L + K * K), { x: S.x + K * n.x, y: S.y, z: S.z + K * n.z }, { x: -0.15 + L, y: 0, z: 0 }), this.bodies.chest, this.bodies.uarmS, true);
      // 밧줄도 가슴 ↔ 위팔 사이 관절이다. 엔진은 두 몸체 사이 관절 중 하나라도 닿음이 켜져 있으면 그 쌍의 닿음을 되살린다 → 공 관절에서 끈 닿음
      //  (생성자 '원래 겹쳐 있어 닿음을 끈다')이 밧줄로 돌아와, 팔을 몸 앞으로 모으면 면 약 80° 에서 위팔 윗머리가 가슴 상자에 걸렸다
      //  (10/1 fix2 탐침: 한도 켬 쉼·왼쪽 누름 모든 스텝에서 −12~−20 mm 파고듦). 공 관절과 같이 끈다
      j.setContactsEnabled(false);
      return j;
    };
    // 위팔 몸체: 뼈가 x 를 따라 누움, 어깨 = (−0.15, 0, 0) (partDefs uarmS 자리 0.15). 반공간 가운데 면 = 끝 − 90 / 시작 + 90
    this.shoulderRopes = [rope(p1 - 90), rope(p0 + 90)];
  }

  /**
   * 칼이 세게 막히거나 딱딱한 곳을 쳤다 (combat.js가 충격량 J(N·s)로 부른다).
   * 충격 자체는 물리 엔진이 칼 → 손목 → 팔 → 가슴으로 전한다. 여기선 "방금 크게 부딪혔다"는 신호만 남긴다
   * (흐름 끊김 · 비기 연환 · 고유 동작 · AI 가 읽는다).
   */
  takeJolt(J) {
    this.jolt = Math.max(this.jolt, Math.min(1, J / RECOIL.joltImpulse));
  }

  /**
   * 무기가 세게 부딪힐 때마다(J, N·s) 부러질지 굴린다. 확률은 weapons.js breakChance(J): 등급 내구가 낮고 무게가 실린
   * 충돌일수록 높다. 강철 레전드·고무·플라스마는 확률 0이라 아무 일도 없다 (weapons.js 파손 규칙 참고).
   *  칼끼리 부딪힌 경우 combat.js 가 상대 싸움꾼(by)을 넘긴다 — 투구·뼈에 되튄 충격은 by 없음.
   */
  absorbWeaponImpact(J, by = null) {
    if (!this.armed || this.weaponBroken || !this.weapon.fragile) return;
    // by: 칼끼리 부딪힌 상대. 그 칼이 무기를 잘 부수는 칼이면(spec.breakMult, 청강검 '창천') 부러질 확률을 그만큼 곱한다
    const mult = by?.armed && !by.weaponBroken ? (by.weapon?.breakMult ?? 1) : 1;
    const p = Math.min(1, this.weapon.breakChance(J) * mult);
    if (p <= 0) return;
    // 파이터별 LCG (결정적, Math.random 과 무관)
    this._breakSeed = (Math.imul(this._breakSeed, 1664525) + 1013904223) >>> 0;
    if (this._breakSeed / 4294967296 < p) this.breakWeapon();
  }

  /**
   * 무기가 부러진다: 칼날 끝쪽(spec.breakAt, 기본 절반 너머)이 떨어져 나가고 남은 토막은 뭉툭한 몽둥이가 된다
   *  (combat.js analyze()가 isBlade를 꺼서 처리. BREAK.stubEdge 를 켜면 토막 날로 효율을 깎아 벤다).
   *  물리: 칼날 콜라이더를 그 자리에서 줄인다(핸들이 그대로라 combat.js 의 접촉 기록이 끊기지 않는다) → 질량·관성·칼 길이가 함께 준다.
   *  겉모습: 절단선 위 메쉬는 조각이 되어 날아가 사라지고(debris.js), 남는 끝엔 톱니 모양 부러진 면을 얹는다.
   */
  breakWeapon(quiet = false) { // quiet: 판을 세울 때 처음부터 부러진 무기(applySnapshot — 생사전) — 떨어진 조각을 날리지 않고 버린다
    if (this.weaponBroken || this.flexWeapon) return; // 한 번만 부러진다 · 휘는 마디 무기(채찍)는 끊어지지 않는다 — 길이 · 질량 그대로
    this.weaponBroken = true;
    const cfg = this.weaponCfg;
    let cutY;
    if (this.weapon.breakY != null) {
      // 절대 높이에서 부러지는 무기 (모르겐슈테른 breakY 0.40, 확인표 줄 139): 나무 자루가 보강띠 밑에서 끊기고, 절단선 위에 통째로 있는
      //  쇠 공 머리는 trimSword 의 '통째로 떨어지는 부품' 가지로 콜라이더가 꺼진다 → 겉모습도 머리가 조각으로 날아간다(breakWeaponLook).
      //  남는 자루 토막이 둔기: 칼끝 계산·마무리 간격이 토막 길이를 읽게 hilt/blade 길이를 토막 끝에 맞춘다 (끝 2 cm 를 'blade' 구간으로)
      cutY = this.weapon.breakY;
      this.trimSword(cutY);
      cfg.hiltLength = cutY - 0.02;
      cfg.bladeLength = 0.02;
    } else {
      const at = THREE.MathUtils.clamp(this.weapon.breakAt ?? BREAK.at, 0.05, 0.95);
      cutY = cfg.hiltLength + at * cfg.bladeLength;
      this.trimSword(cutY);
      cfg.bladeLength *= at; // 칼끝 계산(bladePoint)·판정(combat.js t)·마무리 간격(finish.js)이 새 길이를 쓴다
    }
    if (BREAK.stubEdge) {
      cfg.mCut *= BREAK.stubCut;
      cfg.mThrust *= BREAK.stubThrust;
    }
    // 칼끝 자리가 한순간에 옮겨졌다: 칼끝 속도 추정이 튀지 않게 이전 값을 버린다
    this.tipPrev = null;
    this.hitPointPrev = null;
    this.shatterLook(cutY, quiet);
  }

  /** (파손) 떨어져 나간 부품의 콜라이더를 세계에서 떼어 낸다. Rapier 0.19.3 의 setEnabled(false) 는 충돌을 끄지 못한다
   *  (10/7 격리 시험: 비활성 뒤에도 13 스텝째 접촉 그대로, 게임에서는 떨어진 철구 머리가 30 초에 2,802 번 닿음) → 충돌 그룹 0 으로
   *  어떤 것과도 짝이 안 되게 하고, 부활의 유령 복원(revive.js ghost)이 되살리지 않도록 비활성 표시도 남긴다 */
  detachCollider(col) {
    col.setCollisionGroups(0);
    col.setEnabled(false);
  }

  /** (파손) 칼 몸체에서 칼 축 높이 cutY(손 기준, m) 너머의 콜라이더를 잘라 내고 질량·관성 값을 다시 잰다 */
  trimSword(cutY) {
    const parts = this.weapon.buildParts({}); // 질량 자료만 쓴다 (색은 안 쓴다) — 생성자와 같은 순서라 swordColliders 와 짝이 맞다
    parts.forEach(([shape, y, [pm, pc, pIe, pIt]], i) => {
      const col = this.swordColliders[i];
      if (!col) return;
      if (shape[0] !== 'box') {
        // 공 부품: 절단선 위에 통째로 있으면 떨어져 나간다 (모르겐슈테른 쇠 공 머리, spec.breakY). 폼멜·컵 힐트는 늘 절단선 아래라 예전처럼 그대로
        if (shape[0] === 'ball' && y - shape[1] >= cutY - 0.005) this.detachCollider(col);
        return;
      }
      const [, hx, hy, hz] = shape;
      const lo = y - hy;
      if (y + hy <= cutY) return; // 절단선 아래 부품 (자루·코등이·폼멜)
      if (lo >= cutY - 0.005) {
        this.detachCollider(col); // 통째로 떨어져 나간 부품 (칼에는 없다 — 모르겐슈테른은 머리가 공 부품이라 위 가지)
        return;
      }
      const f = (cutY - lo) / (2 * hy); // 남는 비율 (길이)
      const k = linearDensityK(pc / (2 * hy) + 0.5);
      const whole = barMoments(1, k);
      const kept = barMoments(f, k);
      const L = 2 * hy;
      const m2 = pm * (kept.m / whole.m);
      // 휘두르는 축 관성: 무기 제원(pIe)과 이 밀도 모델의 비를 그대로 옮긴다 (단면 두께 몫 등이 함께 따라온다)
      const Ie2 = (pIe / (pm * L * L * whole.var)) * m2 * L * L * kept.var;
      const hy2 = (f * L) / 2;
      const custom = this.weapon.partCollider?.(this.R, i, parts[i][4], shape, f);
      if (custom) col.setShape(custom.shape);
      else col.setHalfExtents({ x: hx, y: hy2, z: hz });
      col.setTranslationWrtParent({ x: 0, y: lo + hy2, z: 0 });
      col.setMassProperties(m2, { x: 0, y: kept.com * L - hy2, z: 0 }, { x: Ie2, y: pIt * (kept.m / whole.m), z: Ie2 }, { x: 0, y: 0, z: 0, w: 1 });
    });
    const sword = this.sword;
    sword.recomputeMassPropertiesFromColliders();
    // 생성자와 같은 방식으로 타격·손목 계산용 값을 다시 잰다
    const oldIt = this.swordProps.I.y;
    const pI = sword.principalInertia();
    const pF = sword.principalInertiaLocalFrame();
    const lc = sword.localCom();
    this.swordMass = sword.mass();
    this.swordProps = { m: sword.mass(), I: { x: pI.x, y: pI.y, z: pI.z }, frame: new THREE.Quaternion(pF.x, pF.y, pF.z, pF.w) };
    this.swordIhand = Math.max(pI.x, pI.z) + sword.mass() * lc.y * lc.y;
    this.swordCom = lc.y;
    // 날 세우기 힘은 칼날 축 관성에 비례해 맞춘다 (생성자 twistScale 주석) — 가벼워진 만큼 줄여야 축이 팽이처럼 돌지 않는다
    if (oldIt > 0) this.twistScale *= pI.y / oldIt;
  }

  /** (파손) 칼 겉모습을 절단선에서 끊고, 떨어진 조각을 날려 보낸다 (보여 주기만 — 전역 난수를 건드리지 않는다) */
  shatterLook(cutY, quiet = false) {
    const group = this.swordGroup;
    const sword = this.sword;
    // 그룹 자세는 지난 화면 갱신 값일 수 있어 몸체 자세로 맞춘 뒤 자른다
    const p = sword.translation();
    group.position.set(p.x, p.y, p.z);
    rot(sword, group.quaternion);
    const out = isolatedVisual(() => breakWeaponLook(group, cutY, { material: this.weapon.material }), 0);
    if (!out.fragment) return;
    if (quiet || !debrisEnabled()) {
      out.fragment.traverse((o) => o.geometry?.dispose());
      return;
    }
    const v = sword.linvel();
    const w = sword.angvel();
    isolatedVisual(
      () =>
        spawnDebris(this.scene, out.fragment, {
          pos: group.position.clone(),
          quat: group.quaternion.clone(),
          vel: new THREE.Vector3(v.x, v.y, v.z),
          angvel: new THREE.Vector3(w.x, w.y, w.z),
          owner: group,
        }),
      0,
    );
  }

  /** 몸통이 "의도한 자세"(가속할 때 숙인 것 포함)에서 벗어난 각도 */
  /**
   * 선언된 밖 도움 (config AID · 물리 2.0). 골반에만 건다. 심판 장부(tools/sim/honesty.mjs)가 이 함수 안의 힘 · 토크를 갈래 aid 로 따로 센다 (yaw · 기울기를 가른 장부: tools/sim/aid_ledger.mjs).
   *  ⓐ 일어서는 동안(getup) · 무릎 꿇고 버티는 동안(kneel) · 선 뒤 AID.after s: ① 위로 드는 힘 — 목표 높이(무릎 꿇음 ~ 선 높이)까지만 · 상한 AID.liftMax × 체중  ② 세우는 토크 — 기울기 축만 · 상한 AID.torqueMax.
   *  ⓑ 서 있는 동안(stand): 발이 못 낸 나머지(src/legs_vmc.js rem = 바란 몸통 토크 − 딛은 발이 땅에서 받을 수 있는 토크)를 토크로 — yaw 는 ± AID.yawMax · 기울기 두 축은 크기 AID.tiltMax 안.
   *     자세 오차를 보는 되먹임이 아니다: 발이 바란 것을 다 낼 수 있으면 0 (가만히 서 있으면 0). 딛은 발이 없으면 0 (뜬 몸은 중력만) · 주저앉은 몸(골반이 BALANCE.sitHeight 밑)에는 안 건다.
   *  ⓐ 와 ⓑ 가 겹치는 '선 뒤 AID.after s': ⓐ 는 창의 뒤 절반에 곧은 줄로 0 까지 줄어든다(드는 힘 · 세우는 토크 · 합 크기 상한 torqueMax → tiltMax) ·
   *     기울기 축은 둘을 더한 뒤 그 상한 안으로 · yaw 는 ⓑ 뿐(± AID.yawMax).
   *  ⓒ 서 있는 동안(stand) 수평 힘 둘 [사장님 12/15 허용]: 멈춤 제동(스틱을 놓은 뒤 다리 목표를 넘는 골반 빠르기만 줄임 · 상한 AID.brakeMax × 체중) · 첫걸음 밀기(스틱이 들어온 뒤 AID.goT s · 상한 AID.goMax × 체중). 값이 0 이면 안 탄다.
   *  누운 동안 · 죽은 몸에는 걸지 않는다.
   *  기록(재기만 — 움직임과 무관): 건 것을 이름마다 this.aidRec 에 숫자로 적는다(aidNote · 아래 AID_NAMES). 심판 tools/sim/honesty.mjs --aids 가 이름별 표로 읽는다.
   */
  driveAid(dt) {
    const rec = (this.aidRec ||= {});
    // ⓔ 달아남 제동의 '세게 맞으면 꺼짐' 눈 (config AID.fleeOffJolt · fleeOffT — fleeMax 가 0 이면 안 탄다): 가슴의 수평 빠르기가 한 스텝에 fleeOffJolt 넘게 바뀌면 fleeOffT 초 동안 그 도움을 끈다. 몸 상태와 무관하게 스텝마다 본다(넘어진 동안의 바뀜도 봄 — 일어선 직후의 헛걸림을 막음)
    if (AID.fleeMax > 0 && AID.fleeOffJolt > 0) {
      const cvn = this.bodies.chest.linvel();
      if (this.aidFleeCv && Math.hypot(cvn.x - this.aidFleeCv.x, cvn.z - this.aidFleeCv.z) > AID.fleeOffJolt) this.aidFleeOff = AID.fleeOffT;
      else if (this.aidFleeOff > 0) this.aidFleeOff -= dt;
      (this.aidFleeCv ||= { x: 0, z: 0 }).x = cvn.x; this.aidFleeCv.z = cvn.z;
    }
    aidClear(rec);
    const st = this.state;
    if (st === 'getup' || st === 'kneel') this.aidAfter = true;
    else if (st !== 'stand' || this.stateTime >= AID.after) this.aidAfter = false;
    const rise = st === 'getup' || st === 'kneel' || (st === 'stand' && this.aidAfter);
    if (!rise && st !== 'stand') return;
    const pel = this.bodies.pelvis;
    let tx = 0, ty = 0, tz = 0, cap = AID.tiltMax;
    let bx = 0, by = 0, bz = 0, rx = 0, rz = 0, ks = 1; // 기록용 (ⓑ 나머지 · ⓐ 세우는 토크 · 합 상한에 함께 곱해진 수) — 거는 값 tx · ty · tz 의 셈은 그대로
    // 선 뒤 AID.after s 동안 ⓐ 는 창의 앞 절반은 그대로, 뒤 절반에 곧은 줄로 0 까지 줄어든다(fade 1 → 0): 창이 끝나는 스텝에 뚝 끊기지 않는다(예전: 체중의 34 ~ 49 % 를 들다가 한 스텝에 0). 일어서는 동안 · 무릎 꿇은 동안은 1
    const fade = st === 'stand' ? THREE.MathUtils.clamp(2 * (1 - this.stateTime / AID.after), 0, 1) : 1;
    if (st === 'stand' && !(this.sitTime > 0)) {
      // ⓑ 발이 못 낸 나머지 (주저앉은 몸 — 골반이 BALANCE.sitHeight 밑 · updateState 의 sitTime — 에는 걸지 않는다: 서 있는 몸의 도움이다)
      const r = this.legDrive.rem;
      ty = THREE.MathUtils.clamp(r.y, -AID.yawMax, AID.yawMax);
      tx = r.x;
      tz = r.z;
      const h = Math.hypot(tx, tz);
      if (h > AID.tiltMax) { tx *= AID.tiltMax / h; tz *= AID.tiltMax / h; }
      bx = tx; by = ty; bz = tz;
    }
    if (rise) {
      // ⓐ ② 세우는 토크
      rot(pel, _q1);
      const up = _tiltUp.set(0, 1, 0).applyQuaternion(_q1);
      const h = Math.hypot(up.x, up.z);
      if (h > 1e-6) {
        // 세우는 축 = 골반 위 × 세계 위 (수평) · 세우는 쪽 각속도가 +
        const ax = -up.z / h, az = up.x / h, w = pel.angvel();
        const m = Math.min(AID.torqueMax, AID.kTilt * Math.acos(THREE.MathUtils.clamp(up.y, -1, 1)) - AID.dTilt * (w.x * ax + w.z * az)) * fade;
        if (m > 0) { tx += ax * m; tz += az * m; rx = ax * m; rz = az * m; }
      }
      cap = AID.tiltMax + (AID.torqueMax - AID.tiltMax) * fade; // (선 뒤: 합 크기 상한도 torqueMax → tiltMax 로 같이 줄어든다)
      const h2 = Math.hypot(tx, tz);
      if (h2 > cap) { tx *= cap / h2; tz *= cap / h2; ks = cap / h2; }
    }
    if (Math.abs(tx) + Math.abs(ty) + Math.abs(tz) > 1e-3) {
      pel.addTorque({ x: tx, y: ty, z: tz }, true); // (1e-3 N·m 밑은 셈 잔차 — 걸지 않아 장부의 '걸린 스텝'이 뜻을 갖게)
      if (bx !== 0 || by !== 0 || bz !== 0) aidNote(rec, 'standRest', pel, 0, 0, 0, bx * ks, by, bz * ks);
      if (rx !== 0 || rz !== 0) aidNote(rec, 'riseTilt', pel, 0, 0, 0, rx * ks, 0, rz * ks);
    }
    // ⓒ 수평 도움 둘 (config AID.brakeMax · AID.goMax [사장님 12/15 허용] — 값이 0 이면 그 줄을 안 탄다): 서 있는 몸 · 골반 무게중심에 수평 힘만.
    //  읽는 것 = 스틱이 달라는 속도(aidGoal — 조종 속도로 다듬기 앞 · driveBalance 가 적음) · 조종 속도(cmdVel) · 다리 목표(legIntent.want) · 골반 빠르기. 힘 = 상한 × 체중 × min(1, 어긋남 ÷ GAIT.walkMin).
    //  **걷기의 시작과 멈춤에만**(12/15 — 처음 꼴은 제 걸음 길이 정해진 동작에도 걸려 그 길 · 시간을 바꿨다): 아래 가운데 하나라도 걸려 있으면 밀지 않고 첫걸음 창도 닫는다 — 이미 있는 상태만 읽음.
    //   일어선 뒤 도움 창(aidAfter) · 뛰기 · 밀치기 걸음 / 누르기(barge) · 박찬 걸음과 박자 걸음(걸림 burst · 걸릴 몸 kickDue · 빠른 걸음 fastK · 그 뒤 제동 창 burstBrake · holdBrake) · 런지 뒤 따라잡기(lungeBrake)
    //   · 기술 걸음(부탁 req · 떠 있는 기술 걸음 발) · 공격(휘두름 · 탭 찌르기 · 내딛기 · 뻗기 · 폼멜 · 베고 자세로 돌아가기 앞) · 막기 · 비기 / 발도.
    if ((AID.brakeMax > 0 || AID.goMax > 0) && st === 'stand' && !(this.sitTime > 0) && this.aidGoal && this.cmdVel && this.legIntent && this.gait && !this.aidPlainWalk()) { this.aidGoT = Infinity; this.aidGoPrev = Math.hypot(this.aidGoal.x, this.aidGoal.z); } // 문이 닫힌 동안에도 스틱이 눌려 있었는지는 적어 둔다 — 문이 다시 열릴 때 이미 눌려 있던 스틱을 새 누름으로 보지 않게 (12/15 검토 일꾼이 짚은 흠 · 감사 서른일곱째 6)
    else if ((AID.brakeMax > 0 || AID.goMax > 0) && st === 'stand' && !(this.sitTime > 0) && this.aidGoal && this.cmdVel && this.legIntent && this.gait) {
      if (this.aidMg == null) { let m = 0; const seen = new Set(); for (const b of Object.values(this.bodies)) if (b && !seen.has(b.handle)) { seen.add(b.handle); m += b.mass(); } this.aidMg = m * 9.81; }
      const g = this.aidGoal, c = this.cmdVel, w = this.legIntent.want, v = pel.linvel();
      const gl = Math.hypot(g.x, g.z), cl = Math.hypot(c.x, c.z);
      // (가) 멈춤 stopBrake: 스틱을 놓았고 조종 속도가 아직 남은 동안 — 조종 속도 쪽 골반 빠르기가 다리 목표(0 밑은 0)를 넘는 몫만 줄인다
      if (AID.brakeMax > 0 && gl < 1e-4 && cl > 1e-4) {
        const ux = c.x / cl, uz = c.z / cl;
        const over = v.x * ux + v.z * uz - Math.max(0, Math.min(cl, w.x * ux + w.z * uz));
        if (over > 0) {
          const F = AID.brakeMax * this.aidMg * Math.min(1, over / GAIT.walkMin);
          pel.addForce({ x: -ux * F, y: 0, z: -uz * F }, true);
          aidNote(rec, 'stopBrake', pel, -ux * F, 0, -uz * F, 0, 0, 0);
        }
      }
      // (나) 첫걸음 firstStep: 조종 속도가 걷기 문턱 밑인 몸에 스틱이 들어온 스텝부터 AID.goT s (뒤 절반에 곧은 줄로 0) — 스틱 쪽 골반 빠르기가 스틱이 달라는 빠르기(다리 한도까지)에 모자란 몫만 민다
      if (AID.goMax > 0) {
        if (gl > 1e-4) { if (!(this.aidGoPrev > 1e-4) && cl < GAIT.walkMin) this.aidGoT = 0; } else this.aidGoT = Infinity;
        this.aidGoPrev = gl;
        if (gl > 1e-4 && this.aidGoT < AID.goT) {
          const ux = g.x / gl, uz = g.z / gl;
          const lack = Math.min(gl, this.gait.legV()) - (v.x * ux + v.z * uz);
          if (lack > 0) {
            const F = AID.goMax * this.aidMg * Math.min(1, lack / GAIT.walkMin) * THREE.MathUtils.clamp(2 * (1 - this.aidGoT / AID.goT), 0, 1);
            pel.addForce({ x: ux * F, y: 0, z: uz * F }, true);
            aidNote(rec, 'firstStep', pel, ux * F, 0, uz * F, 0, 0, 0);
          }
          this.aidGoT += dt;
        }
      }
    }
    // ⓔ 달아남 제동 (config AID.fleeMax — 0 이면 이 줄을 안 탄다): 서 있는 몸이 균형을 크게 잃은 동안(offBalance > GAIT.hurryFrom · 일본 · 이탈리아 걸음은 더 일찍 — fleeLeaving) 골반 빠르기가 다리 목표에서 벗어난 몫을 줄인다 — 맞은 뒤 fleeOffT 초 동안은 끔(위의 눈)
    //  상대가 나를 밀치는 동안(foe.barge)은 안 쓴다: 밀치기 · 누르기는 천천히 미는 힘이라 '맞으면 꺼짐'의 눈(한 스텝의 튐)에 안 걸린다 — 끄지 않으면 눌리는 몸을 골반에서 붙들어 밀치기 장면이 달라진다
    //   (누르기 → 폼멜 장면 120 가운데 본판과 결과가 달라진 것 44 → 9 · docs/strike/physics2_proto/r99/gate_values.txt · 1:1 기준 — 셋 넘는 싸움에서 foe 는 내가 겨눈 상대라 겨누지 않은 적이 밀치는 것은 못 봄(2:2 16 판의 제동 591 스텝에서 0 번))
    //  판 시작 정지 동안(openHold — 발이 묶여 싸움이 아직 아님)은 안 쓴다: 두 몸을 겹쳐 세운 시험 장면(사이 0.8 ~ 0.95 m)에서 서로 밀려 벌어지는 길을 제동이 줄여 출발 거리가 달라지고(0.8 m: 1.17 → 1.02 m) 그 거리에서 민 밀치기가 칼 씨름으로 못 이어진다(장면 24 가운데 20 → 12 · tools/sim/de_dirty.test.mjs)
    if (AID.fleeMax > 0 && st === 'stand' && !(this.sitTime > 0) && this.legIntent && this.gait && this.fleeLeaving() && !(this.aidFleeOff > 0) && !this.openHold && !this.foe?.barge) {
      if (this.aidMg == null) { let m = 0; const seen = new Set(); for (const bd of Object.values(this.bodies)) if (bd && !seen.has(bd.handle)) { seen.add(bd.handle); m += bd.mass(); } this.aidMg = m * 9.81; }
      const w = this.legIntent.want, v = pel.linvel(), dx = v.x - w.x, dz = v.z - w.z, d = Math.hypot(dx, dz);
      if (d > 1e-4) {
        const F = AID.fleeMax * this.aidMg * Math.min(1, d / GAIT.walkMin);
        pel.addForce({ x: (-dx / d) * F, y: 0, z: (-dz / d) * F }, true);
        aidNote(rec, 'fleeBrake', pel, (-dx / d) * F, 0, (-dz / d) * F, 0, 0, 0);
      }
    }
    // ⓓ 박찬 걸음 밀기 (config AID.kickMax — 0 이면 이 줄을 안 탄다): 서 있는 몸 · 선 채로 건 박찬 걸음(움직이는 몸에 건 옆 박차기 fastDash 는 아님)의 박찬 발이 떠 있는 동안 · 딛은 발이 있을 때만 · 골반에 다리 목표 쪽 수평 힘 — 다리 목표(legIntent.want · 걸음 장치가 자른 값)에 모자란 몫만
    if (AID.kickMax > 0 && st === 'stand' && !(this.sitTime > 0) && this.legIntent && this.gait && this.gait.fastK > 1 && (this.gait.kickStep || this.gait.fastSide) && !this.gait.fastDash && this.gait.burstLeg && this.aidKickFree()) {
      const L = this.gait.legs, w = this.legIntent.want, sp = Math.hypot(w.x, w.z);
      if (sp > 1e-6 && L && (L.F.stance || L.B.stance)) {
        if (this.aidMg == null) { let m = 0; const seen = new Set(); for (const bd of Object.values(this.bodies)) if (bd && !seen.has(bd.handle)) { seen.add(bd.handle); m += bd.mass(); } this.aidMg = m * 9.81; }
        const ux = w.x / sp, uz = w.z / sp, v = pel.linvel(), lack = sp - (v.x * ux + v.z * uz);
        const o = this.foe; // 붙은 거리(밀치기 시작 거리) 안에서는 상대 쪽으로는 밀지 않는다 — 물러나는 쪽 · 옆은 그대로
        const into = o && o.alive && this.foeDistance() <= closeStartD(this, CLOSE.reach(this.armed ? this.weapon : null)) && (o.bodies.pelvis.translation().x - pel.translation().x) * ux + (o.bodies.pelvis.translation().z - pel.translation().z) * uz > 0;
        if (lack > 0 && !into) {
          const F = AID.kickMax * this.aidMg * Math.min(1, lack / GAIT.walkMin);
          pel.addForce({ x: ux * F, y: 0, z: uz * F }, true);
          aidNote(rec, 'kickPush', pel, ux * F, 0, uz * F, 0, 0, 0);
        }
      }
    }
    if (!rise) return;
    // ⓐ ① 위로 드는 힘
    const p = pel.translation();
    if (this.aidMg == null) { let m = 0; const seen = new Set(); for (const b of Object.values(this.bodies)) if (b && !seen.has(b.handle)) { seen.add(b.handle); m += b.mass(); } this.aidMg = m * 9.81; }
    //  (선 뒤의 목표 높이는 그대로 BODY.standHeight 0.95 m: 새 다리는 0.87 ~ 0.89 m 에 서므로 스프링이 풀리지는 않는다 — 그래서 위 fade 로 창 안에서 0 까지 줄인다.
    //   목표를 다리가 서는 높이로 낮추는 길은 일어서기를 깼다(잰 값 · 레이피어 안 본 흔듦 24 판: 걸음 장치의 걸러진 높이 목표로 7 / 24 · 자세 높이(0.87 m 쯤) + 창 처음부터 줄이기로 18 / 24 ·
    //   목표 그대로 + 창 처음부터 줄이기 22 / 24 · 목표 그대로 + 창의 뒤 절반에 줄이기 24 / 24) — 일어선 상태가 된 몸은 아직 골반 0.6 ~ 0.8 m 로 덜 일어나 있고 처음 0.75 s 의 받침이 마저 세운다)
    const want = this.groundHeightAt(p.x, p.z) + BODY.standHeight * (1 - AID.kneelDrop * (st === 'stand' ? 0 : this.kneelAmount));
    const F = Math.min(AID.liftMax * this.aidMg, AID.kLift * (want - p.y) - AID.dLift * pel.linvel().y) * fade;
    if (F > 0) {
      pel.addForce({ x: 0, y: F, z: 0 }, true);
      aidNote(rec, 'riseLift', pel, 0, F, 0, 0, 0, 0);
    }
  }

  /** driveAid ⓒ 의 문: 지금 이 몸이 '그냥 걷는(걷기 시작 · 멈춤)' 몸인가 — 제 걸음 길이 정해진 동작 · 공격 · 막기 · 기술 · 일어선 직후가 아닌가. 이미 있는 상태만 읽는다(새 숫자 없음 · 사람 / AI · 무기 안 가름) */
  aidPlainWalk() {
    const G = this.gait, sk = this.skill, L = G.legs;
    if (this.aidAfter || this.run?.on || this.barge) return false;
    if (G.burst || G.kickDue || G.fastK > 1 || G.burstBrake || G.holdBrake || G.lungeBrake) return false;
    if (G.req || (L && ((!L.F.stance && L.F.kind === 'req') || (!L.B.stance && L.B.kind === 'req')))) return false;
    if (sk && (sk.swinging || sk.tap || sk.lunge > 0 || sk.thrustPush || sk.pom || sk.sec || sk.cutPending)) return false;
    if (G.parrying() || this.secretReaching()) return false;
    return true;
  }

  /** driveAid ⓓ(박찬 걸음 밀기)의 문: 박찬 걸음 말고 다른 것이 이 몸을 쥐고 있지 않은가 — 일어선 직후 · 뛰기 · 밀치기(내 것 · 상대가 나를 미는 것) · 기술 걸음 · 공격 · 막기 · 비기가 아닌가.
   *  이미 있는 상태만 읽는다(새 숫자 없음 · 사람 / AI · 무기 · 유파 안 가름) — aidPlainWalk 와 같은 줄들에서 박찬 걸음 줄만 뺀 것 + 상대의 밀치기 */
  aidKickFree() {
    const G = this.gait, sk = this.skill, L = G.legs;
    if (this.aidAfter || this.run?.on || this.barge || this.foe?.barge) return false;
    if (G.req || (L && ((!L.F.stance && L.F.kind === 'req') || (!L.B.stance && L.B.kind === 'req')))) return false;
    if (sk && (sk.swinging || sk.tap || sk.lunge > 0 || sk.thrustPush || sk.pom || sk.sec || sk.cutPending)) return false;
    if (G.parrying() || this.secretReaching()) return false;
    return true;
  }

  tiltDeg() {
    rot(this.bodies.chest, _q1);
    // Gait.update 가 driveBalance 의 앞 방향 축(_v1)을 든 채로 이 함수를 부른다 — 같은 임시 벡터를 쓰면 앞 축이 덮여 걸음 균형이 틀어진다
    //  (샛별 팀 A-001 7da5f3f 발견, 사장님 10/2 01:10 "복사해와"; 회귀 검사 tools/sim/balance_axes.test.mjs)
    const up = _tiltUp.set(0, 1, 0).applyQuaternion(_q1);
    return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(up.dot(UP), -1, 1)));
  }

  /** 이 자리의 땅 높이 (지형 무대만 — 평지 무대는 늘 0. 걸음·효과·소리가 같이 쓴다) */
  groundHeightAt(x, z) {
    return this.terrain ? this.terrain.heightAt(x, z) : 0;
  }

  /** 수평 속도 v 로 이 자리를 지날 때 땅 높이가 바뀌는 빠르기(m/s) — 비탈을 따라 오르내리는 몫. 평지 무대는 0 */
  groundVelocityAt(x, z, v) {
    if (!this.terrain) return 0;
    const n = this.terrain.normalAt(x, z);
    return -(n.x * v.x + n.z * v.z) / n.y;
  }

  // 가려는 속도 · 균형 걸음 · 걸음 장치를 돌리고, 다리가 낼 힘의 뜻(골반 높이 · 가려는 속도 · 바라볼 쪽)을 적는다. 힘은 여기서 걸지 않는다 (src/legs_vmc.js).
  driveBalance(dt) {
    const pelvis = this.bodies.pelvis;
    const p = pelvis.translation();
    const v = pelvis.linvel();
    const fwd = this.forward(_v1);
    const rgt = this.right(_v2);
    // 내가 가려는 속도 (입력 + 균형 잡으려는 발걸음)
    // 다리가 체중을 싣는 걸음: 서 있는 동안만 (쓰러짐·일어남·무릎 꿇기는 예전 방식)
    const G = this.gait;
    const hybrid = !!G && this.state === 'stand';
    const speed = (hybrid ? GAIT.moveSpeed : BODY.moveSpeed) * (0.45 + 0.55 * this.legHealth) * (this.weapon.moveMul ?? 1) * (this.wearsPlate() ? ARMOR.moveMul : 1); // moveMul: 권총은 발이 빠르다 (weapons.js), 판금은 느리다 (config.js ARMOR)
    cnStepTick(this, dt); // 동방 보법 회피 편섬 (11/15 · src/cn_step.js): 꺾음
    let mvIn = this.feetHeld ? HELD_MOVE : this.move; // 시작 정지: 조종 입력(플레이어·AI·기술 내딛기)만 0, 받아 딛는 걸음(캡처 점이 받침 밖 — gait.js)은 그대로
    // 독일 간격 잡기의 잡기 (10/15 — gait.js holdTick · docs/strike/german_hold_2026-10-15.md): 플레이어(AI 가 몰지 않는 몸)만 — 조종 입력을 읽기 전에 걸고·풀고·시간을 센다.
    //  잡는 동안 조종 입력의 앞(상대 쪽 — 몸은 늘 상대를 본다) 몫만 0 — 옆·뒤 몫·균형 걸음(stumble)·기술 걸음(gait req)은 그대로, 몸이 가진 빠르기는 물리대로(아래 가속 한도).
    //  끄면(0)·AI 는 부르지도 읽지도 않는다(바이트 같음)
    if (hybrid && !this.aiControlled && G.active) G.holdTick(dt);
    if (hybrid && G.hold && mvIn.y > 0) {
      HOLD_MOVE.x = mvIn.x;
      mvIn = HOLD_MOVE;
    }
    // 진흙(잠든 습지 웅덩이)은 조종 입력만 줄인다 — 균형 잡는 걸음(stumble)·중력·공격은 그대로. 다른 무대는 정확히 1 (샛별 저장소 325a5c38 의 한 줄을 옮김)
    const terrainScale = fighterWetlandMoveScale(this, p.x, p.z);
    this.surfaceSpeedScale = terrainScale;
    const mv = this.state === 'stand' ? { x: mvIn.x * terrainScale * this.stamina.speed, y: mvIn.y * terrainScale * this.stamina.speed } : { x: 0, y: 0 };
    if (this.state === 'stand' && this.daze > 0.2) {
      // 멍하면 발이 제멋대로 움찔거린다
      mv.x += Math.sin(this.stateTime * 3.1) * this.daze * 0.5;
      mv.y += Math.sin(this.stateTime * 2.3 + 1) * this.daze * 0.4;
    }
    // 느려짐 배율이 걷는 한도 뒤에도 듣게 (N-057 · 12/16 사장님 '권하는 대로 진행하마.' · 12/29 '넣어' · '그래'): 지침 · 판금 배율(slowK)을 적어 두면 걸음 장치가 다리 한도에 곱한다(gait.js capTick · legV).
    //  가려는 속도에만 곱하던 때는 걷는 한도(1.1 m/s)가 그 위에서 잘라 지친 몸 · 판금이 성한 몸과 같은 빠르기로 걸었다. 힘 아님 · 사람 · AI 같음 · 탈진(배율 0)은 스틱이 죽으므로 1.
    if (hybrid) this.slowK = (this.stamina.speed > 0 ? this.stamina.speed : 1) * (this.wearsPlate() ? ARMOR.moveMul : 1);
    this.walkTop = speed; // 스틱 1 의 걷는 빠르기 (skill.js 다가가기가 멈출 곳까지의 빠르기를 스틱 몫으로 바꿀 때 읽음)
    const along = mv.y * speed * (mv.y < 0 ? (hybrid ? GAIT.backFactor : 0.75) : 1);
    const side = mv.x * speed * (hybrid ? GAIT.sideFactor : 0.8);
    const want = _v4.set(fwd.x * along + rgt.x * side, 0, fwd.z * along + rgt.z * side);
    if (this.run && hybrid) runWant(this, want, fwd, dt); // 뛰기 (11/18 — src/run.js): 몸 앞 몫 × RUN.mul (뛰는 쪽을 볼수록 · 명령은 RUN.accel 로만 오르내림)
    if (hybrid) {
      // 조종 속도는 다리가 따라갈 수 있는 빠르기로만 바뀐다: 빨라지거나 방향을 바꿀 때 GAIT.goAccel · 줄어들 때 GAIT.stopDecel —
      //  걷던 몸을 그 자리에 세워 주거나 한 번에 끌고 갈 밖 힘이 없으니, 걸음을 늘리고 줄여 가며(한두 걸음) 빨라지고 멈춘다(디딜 자리 셈 stepVel 과 같은 뜻). 조종 입력이 없던 몸(서 있기 · 밀림 · 베기)은 건드리지 않는다
      const c = (this.cmdVel ||= new THREE.Vector3());
      const tx = want.x;
      const tz = want.z;
      if (AID.brakeMax > 0 || AID.goMax > 0) (this.aidGoal ||= new THREE.Vector3()).set(tx, 0, tz); // 스틱이 달라는 속도(조종 속도로 다듬기 앞 — driveAid ⓒ 가 읽음 · 힘 아님)
      const t2 = tx * tx + tz * tz;
      const c2 = c.x * c.x + c.z * c.z;
      if (c2 > 1e-8 || t2 > 1e-8) {
        const dx = tx - c.x;
        const dz = tz - c.z;
        const d = Math.hypot(dx, dz);
        const ai = this.aiControlled ? this.aiCtl?.mode : 'attack'; // 사람의 새 휘두르기는 늘 벨 뜻 · AI 는 손을 빨리 옮기는 막기 · 거둠도 휘두르기로 읽히므로 공격 · 비기일 때만
        const cutIn = SKILL.lungeGo > 0 && this.skill?.lunge > 0 && mvIn.y > 0 && t2 >= c2 && (ai === 'attack' || ai === 'secret'); // 베며 내딛기(skill.js 3) — SKILL.lungeTime 동안만 · 물러나는 스틱 · 줄어드는 쪽은 걷기 그대로
        const lim = G.kickNow() || cutIn ? Infinity : (t2 < c2 ? GAIT.stopDecel : GAIT.goAccel) * dt; // 독일 박찬 걸음(파고들기 · 뒤 박차기)이 걸린 동안은 조종 속도가 곧바로 바뀐다 (gait.js kickNow — 천천히 바뀌면 '스틱이 거꾸로면 박차기 끝' 규칙이 박찬 걸음을 지운다)
        this.cmdGoalK = c2 > 1e-8 ? Math.sqrt(t2 / c2) : t2 > 1e-8 ? Infinity : 1; // 조종 속도가 가고 있는 값 ÷ 지금 값 (걸음이 디딜 때의 속도를 내다볼 때 읽는다)
        if (d > lim) {
          c.x += (dx / d) * lim;
          c.z += (dz / d) * lim;
          want.set(c.x, 0, c.z);
        } else c.set(t2 > 1e-8 ? tx : 0, 0, t2 > 1e-8 ? tz : 0);
      }
    } else this.cmdVel?.set(0, 0, 0);
    this.updateFooting(dt, fwd, rgt, want);
    if (hybrid) {
      // (균형이 무너졌을 때 가려는 속도에 '넘어지는 쪽 걸음'을 섞던 몫은 없다 — 넘어지는 몸은 걸음 장치가 캡처 점으로 받아 딛는다: gait.js 받아 딛기 · target)
      G.update(dt, want, fwd, rgt);
    } else if (G?.active) G.exit();
    const kn = this.kneelAmount;
    this.crouch = kn * 0.43;
    // 서 있는 동안: 뜻(가려는 속도 · 가속 한도 · 골반 높이 · 바라볼 쪽)만 적는다 — 힘은 딛은 다리의 관절 토크 쌍이 낸다 (src/legs_vmc.js · driveJoints 가 부름).
    //  골반을 위로 미는 받침 힘 · 골반과 가슴을 미는 걷기 밀기 · 닻 회전 모터는 없다. 두 발이 모두 뜨면(날며 뛰기 포함) 몸은 중력만 받는다 —
    //  딛은 발이 없는 스텝에는 '발이 못 낸 나머지'(driveAid ⓑ)도 0 이다(src/legs_vmc.js drive). 남는 밖 도움은 막 일어선 몸의 선 뒤 AID.after s (driveAid ⓐ — 창 끝에 0 으로 줄어듦)뿐.
    //  쓰러짐 · 일어서기 · 무릎 꿇기 동안에는 다리 관절 모터의 자세 따라가기만 있다(몸 밖 받침 없음)
    if (hybrid) {
      // 가속 한도: 빠른 걸음(간격 잡기 빠른 디딤 chase.accel) · 첫 걸음 박차기 뒤 세게 멈춤 · 간격 잡기 세게 멈춤 · 런지 걸음은 × burstAccel, 동방 '가벼운 발' × light, 뛰기 RUN.accel (예전 걷기 밀기의 한도와 같은 표 —
      //  이제는 '바라는 땅 반력'의 한도이고, 실제로 나는 힘은 마찰 원뿔과 발바닥 안의 압력 중심이 정한다)
      let aLim = GAIT.maxAccel * (G.fastK > 1 ? G.fastAcc : G.burstBrake || G.holdBrake || G.lungeBrake ? GAIT.burstAccel : !this.aiLightHold ? (G.P.light ?? 1) : 1);
      if (this.run?.fast) aLim = Math.max(aLim, RUN.accel * (G.fly && this.run.on && !this.run.brake ? RUN.flyPush : 1));
      const psi = this.pelvisYawOffset ? this.heading + this.pelvisYawOffset : this.heading;
      const rate = this.legYawPrev == null ? 0 : THREE.MathUtils.clamp(Math.atan2(Math.sin(psi - this.legYawPrev), Math.cos(psi - this.legYawPrev)) / dt, -6, 6);
      this.legYawPrev = psi;
      const it = (this.legIntent ||= { want: new THREE.Vector3(), aLim: 0, h: 0, yaw: 0, yawRate: 0 });
      it.want.copy(want);
      it.aLim = aLim;
      it.h = G.h;
      it.yaw = psi;
      it.yawRate = rate;
      this.legDrive.intent = it;
    } else this.legYawPrev = null;
    const vFwd = v.x * fwd.x + v.z * fwd.z;
    this.localVel.set(vFwd, v.x * rgt.x + v.z * rgt.z);
    // 걷는 방향으로 상체를 살짝 숙인다 (골반-가슴 관절 목표)
    this.lean = this.state === 'stand' ? THREE.MathUtils.clamp(-vFwd * 0.05, -0.12, 0.12) : 0;
  }

  // ── 진짜 균형 ──
  // 무게중심(CoM)의 속도까지 고려한 "캡처 포인트"(= 지금 속도로 몸이 멈추려면 발을 디뎌야 할 곳)를 구해서,
  // 그 점이 발 주변을 벗어나면 그쪽으로 발을 딛게 하고, 너무 멀면 넘어지게 한다.
  updateFooting(dt, fwd, rgt, want) {
    let M = 0;
    const com = _c1.set(0, 0, 0);
    const vel = _c2.set(0, 0, 0);
    const G = this.gait;
    for (const name in this.bodies) {
      if (this.detachedParts?.has(name)) continue; // 잘려 떨어진 토막은 내 몸이 아니다 — 무게중심 · 그 속도 셈에서 뺀다 (물리 2.0 넷째 판: 땅에 남은 팔이 셈에 남으면 걸어갈수록 무게중심이 뒤에 있다고 읽혀 몸이 앞으로 달아난다)
      const b = this.bodies[name];
      const m = b.mass();
      const c = b.worldCom();
      const v = b.linvel();
      com.x += c.x * m;
      com.y += c.y * m;
      com.z += c.z * m;
      vel.x += v.x * m;
      vel.y += v.y * m;
      vel.z += v.z * m;
      M += m;
    }
    com.multiplyScalar(1 / M);
    vel.multiplyScalar(1 / M);
    this.com = this.com || new THREE.Vector3();
    this.com.copy(com);
    this.comVel = this.comVel || new THREE.Vector3(); // 무게중심 속도 (다리 구동 · 걸음의 캡처 점이 읽음)
    this.comVel.copy(vel);
    this.capW = Math.sqrt(9.81 / Math.max(0.5, this.terrain ? com.y - this.terrain.heightAt(com.x, com.z) : com.y)); // 거꾸로 선 진자의 고유 빠르기 √(g / 높이)
    const w0 = Math.sqrt(9.81 / Math.max(0.5, this.terrain ? com.y - this.terrain.heightAt(com.x, com.z) : com.y)); // 지형 무대: 무게중심 높이는 그 밑 땅 위로
    const cpx = com.x + vel.x / w0;
    const cpz = com.z + vel.z / w0;
    // 걷는 중엔 무게중심이 발보다 앞서는 게 정상이다(다음 발로 받는다).
    // 그래서 가려는 방향으로 "다음 발을 디딜 자리"까지는 안전하다고 본다.
    const planX = (want.x / w0) * 1.3;
    const planZ = (want.z / w0) * 1.3;
    // 발바닥 위치 (땅에 닿은 발만)
    const a = this.solePoint('footF', _c3);
    const b = this.solePoint('footB', _c4);
    const T = this.terrain; // 지형 무대: 발 높이는 그 발 밑 땅 위로 (평지 무대는 원래 식 그대로)
    const ga = T ? a.y - T.heightAt(a.x, a.z) < 0.09 : a.y < 0.09;
    const gb = T ? b.y - T.heightAt(b.x, b.z) < 0.09 : b.y < 0.09;
    // 발마다 "체중을 받을 수 있는 정도": 땅에 닿아 있고(높이) 몸 아래에 있을수록(수평 거리) 크다
    const pp = this.bodies.pelvis.translation();
    const loadOf = (f) => {
      const grounded = THREE.MathUtils.clamp((0.16 - (T ? f.y - T.heightAt(f.x, f.z) : f.y)) / 0.08, 0, 1);
      const under = THREE.MathUtils.clamp(1.3 - Math.hypot(f.x - pp.x, f.z - pp.z) / 0.7, 0, 1);
      return grounded * under;
    };
    const k = Math.min(1, dt * 25);
    this.footLoad.F += (loadOf(a) - this.footLoad.F) * k;
    this.footLoad.B += (loadOf(b) - this.footLoad.B) * k;
    const offFrom = (x, z) => {
      if (ga && gb) return distToSegment2D(x, z, a.x, a.z, b.x, b.z);
      if (ga || gb) {
        const f = ga ? a : b;
        return Math.hypot(x - f.x, z - f.z);
      }
      // 두 발 모두 떠 있으면 (걷는 중 잠깐) 골반 아래를 기준으로
      return Math.hypot(x - pp.x, z - pp.z) + 0.05;
    };
    // 지금 발 위치 기준과, 계획한 다음 발 위치 기준 중 더 가까운 쪽
    let off = Math.min(offFrom(cpx, cpz), offFrom(cpx - planX, cpz - planZ));
    // 날며 뛰기 (11/20 — 뛰는 몸만 · gait.fly): 몸이 늘 딛은 발을 넘어 나가는 걸음이라 발 둘레 대신 가려는 속도에서 벗어난 몫(캡처 점 차이 = 속도 차 ÷ w0)으로 잰다
    //  (맞아 밀리거나 발이 걸려 몸 빠르기가 가려는 속도에서 벗어나면 그만큼 — 휘청 · 붙잡기 반사 · 넘어짐 문턱은 그대로).
    //  가려는 속도보다 앞으로 빠른 몫은 RUN.flyOver 까지 셈하지 않는다 — 멈추거나 칼을 내 줄어드는 동안은 다음 발을 앞에 딛어 줄인다(뛰는 사람이 서는 꼴)
    if (G?.fly) {
      const sm = G.P?.speedMul || 1; // (유파 걸음 빠르기 — 일본 0.70: 가려는 속도는 걸음 장치가 이 몫을 곱한 뒤의 값)
      const dx = vel.x - want.x * sm;
      const dz = vel.z - want.z * sm;
      const da = dx * fwd.x + dz * fwd.z;
      off = Math.hypot(dx * rgt.x + dz * rgt.z, da > 0 ? Math.max(0, da - RUN.flyOver) : da) / w0;
    }
    this.offBalance = this.state === 'stand' ? Math.max(0, off - BALANCE.footMargin) : 0;
    // 유파 버티기 (swayScale ①): 발 둘레 여유(footMargin) 밖으로 벗어난 몫에만 곱한다 — 여유 안에서는 그대로 0, 아래 문턱(fallRange·stumbleRange)과
    //  걸음 쪽 문턱(hurryFrom·catchOff)은 그대로라 같은 밀림에 덜 휘청이고 덜 붙잡고 덜 넘어진다. 칸 없는 유파는 1 이라 건너뜀
    const sway = this.swayScale;
    if (sway !== 1) this.offBalance *= sway;
    if (this.offBalance > BALANCE.fallRange) this.offBalanceTime += dt;
    else this.offBalanceTime = Math.max(0, this.offBalanceTime - dt * 2);
  }

  /** 발바닥 한가운데의 월드 좌표 */
  solePoint(foot, out) {
    const t = this.bodies[foot].translation();
    rot(this.bodies[foot], _q1);
    return out.set(0, -0.035, 0).applyQuaternion(_q1).add(_v3.set(t.x, t.y, t.z));
  }

  // 관절 목표 자세 정하기 (걷기 사이클, 방패 없는 손 가드)
  //
  // 걷기: 다리 흔드는 속도를 "실제로 이동한 거리"에 묶는다.
  //  - 보폭(stepLength)만큼 이동할 때마다 발이 한 번씩 번갈아 나간다 → 발이 미끄러지지 않는다.
  //  - 다리는 실제 이동 방향(앞/뒤/옆/대각선)으로 흔든다.
  //  - 멈추면 부드럽게 원래 서 있는 자세로 돌아온다.
  applyPose(dt = 0) {
    const J = this.jointByName;
    const lv = this.localVel;
    const speed = lv.length();
    const moving = this.state === 'stand' && speed > 0.12 ? 1 : 0;
    this.gaitWeight += (moving - this.gaitWeight) * Math.min(1, dt * 6);
    if (speed > 0.12) this.gaitDir.lerp(_v2d.set(lv.x / speed, lv.y / speed), Math.min(1, dt * 8)).normalize();
    // 한 주기(왼발+오른발) = 보폭 2개
    this.gaitPhase += (speed / (2 * BODY.stepLength)) * Math.PI * 2 * dt;

    const w = this.gaitWeight;
    const d = this.gaitDir;
    // (0,-1,0)으로 늘어진 다리를 방향 d(몸 기준 x=앞, z=오른쪽)로 보내는 회전축
    _axis.set(-d.y, 0, d.x);
    // 실제 걸음처럼: 한 주기의 60%는 발이 땅을 딛고(몸이 앞으로 가는 만큼 발이 뒤로 일정하게 밀림),
    // 나머지 40%는 발을 들어 앞으로 빠르게 가져온다. 딛는 동안 몸은 보폭의 1.2배를 가므로 발도 그만큼 쓸어준다.
    const STANCE = 0.6;
    const reach = 0.6 * BODY.stepLength; // 발이 몸 중심에서 앞뒤로 나가는 최대 거리
    let drop = 0;
    const legPose = (thigh, shin, foot, phase, stanceHip, stanceKnee) => {
      const u = (((phase / (Math.PI * 2)) % 1) + 1) % 1;
      // 발을 막 디딘 순간(u가 1→0으로 넘어감) → 발소리/카메라 흔들림용 신호
      const prevU = this.prevU[thigh] ?? u;
      if (w > 0.5 && prevU > 0.8 && u < 0.2) this.footstep = Math.min(1, this.localVel.length() / BODY.moveSpeed);
      this.prevU[thigh] = u;
      let x; // 몸 기준 발의 앞뒤 위치(m)
      let lift = 0;
      if (u < STANCE) {
        x = reach - 2 * reach * (u / STANCE);
      } else {
        const t = (u - STANCE) / (1 - STANCE);
        x = -reach + 2 * reach * (0.5 - 0.5 * Math.cos(Math.PI * t));
        lift = Math.sin(Math.PI * t);
      }
      // 무릎을 굽히면 발이 몸 뒤쪽으로 빠지므로, 그만큼 허벅지를 더 앞으로 보내 상쇄한다
      const knee = 0.08 + 1.0 * lift;
      const hip = Math.atan2(x + 0.42 * Math.sin(knee) * d.x, 0.85) * w;
      const base = _qa.setFromAxisAngle(Z_AXIS, stanceHip * (1 - w));
      J[thigh].target.setFromAxisAngle(_axis, hip).multiply(base);
      // 딛고 있는 다리는 발이 땅에 붙어 있어서, 엉덩이 관절이 목표 각도를 맞추려 하면
      // 허벅지 대신 골반이 돌아간다 → 몸통을 세우는 힘의 반작용이 다리를 타고 땅으로 간다.
      const kneeAng = stanceKnee * (1 - w) - w * knee;
      J[shin].target.setFromAxisAngle(Z_AXIS, kneeAng);
      // 발목: 발바닥이 땅과 나란하도록 (엉덩이·무릎 굽힘을 되돌린다). 발을 들 땐 발끝을 살짝 든다
      const hipPitch = hip * d.x + stanceHip * (1 - 0.7 * w);
      J[foot].target.setFromAxisAngle(Z_AXIS, THREE.MathUtils.clamp(-(hipPitch + kneeAng) + 0.15 * lift, -0.6, 0.8));
      // 딛고 있는 다리: 비스듬할수록 엉덩이가 낮아진다 (다리 길이 0.85m)
      if (u < STANCE) drop = Math.max(drop, 0.85 * (1 - Math.cos(hip)) + 0.02 * w);
    };
    if (this.gait?.active && this.state === 'stand') {
      // 다리가 체중을 싣는 걸음: 딛은 발은 제자리, 내딛는 발은 딛을 자리로 (gait.js)
      this.gait.poseLegs();
    } else {
      // 가만히 있을 때는 펜싱 자세(앞발/뒷발), 걸을 때는 번갈아 걷기
      legPose('thighF', 'shinF', 'footF', this.gaitPhase, 0.24, -0.22);
      legPose('thighB', 'shinB', 'footB', this.gaitPhase + Math.PI, -0.18, -0.14);
      // 절뚝거림: 다친 다리로 디딜 때 골반이 더 내려앉는다
      const uF = this.prevU.thighF ?? 0;
      const bad = uF < STANCE ? 1 - this.limbs.legF : 1 - this.limbs.legB;
      drop += bad * 0.08 * w;
    }
    this.stanceDrop += (drop - this.stanceDrop) * Math.min(1, dt * 20);
    // 무릎 꿇기 자세 (앞다리는 세워 발을 딛고, 뒷다리는 무릎을 땅에)
    const kn = this.kneelAmount;
    const knB = this.kneelAmountB; // 뒷다리 차례
    if (kn > 0 || knB > 0) {
      const K = (name, a, w) => J[name].target.slerp(_qk.setFromAxisAngle(Z_AXIS, a), w);
      K('thighF', 1.25, kn);
      K('shinF', -1.45, kn);
      K('footF', 0.2, kn);
      K('thighB', -0.15, knB);
      K('shinB', -1.75, knB);
      K('footB', 0.8, knB); // 뒷발은 발끝으로 땅을 짚는다
    }
    // 지형 무대(화산섬)만: 걸음(gait)이 발을 맡지 않는 동안(쓰러짐·무릎 꿇기·일어서기) 발목 목표를 그 발 밑 땅 기울기만큼 돌린다 —
    //  정강이 목표 자세 기준으로 월드 기울기를 표현해 발바닥이 비탈과 나란해진다. 무릎·엉덩이 목표와 뒷발 발끝 굽힘은 그대로 (샛별 0116047c 그대로)
    if (this.terrain && !(this.gait?.active && this.state === 'stand')) {
      for (const k of ['F', 'B']) {
        const fp = this.bodies['foot' + k].translation();
        const n = this.terrain.normalAt(fp.x, fp.z);
        const tilt = _terrainTilt.setFromUnitVectors(UP, _terrainNormal.set(n.x, n.y, n.z));
        rot(this.bodies.pelvis, _terrainShin).multiply(J['thigh' + k].target).multiply(J['shin' + k].target);
        _terrainFoot.copy(_terrainShin).multiply(J['foot' + k].target).premultiply(tilt);
        J['foot' + k].target.copy(_terrainShin.invert()).multiply(_terrainFoot);
      }
    }
    const setZ = (name, a) => J[name].target.setFromAxisAngle(Z_AXIS, a);
    // 빈 손은 앞으로 들어 균형을 잡는다 (다친 팔은 힘없이 늘어진다)
    const armO = this.limbs.armO;
    const OA = this.swordArt?.offArm; // 유파 빈팔 (10/10 고증 — schools.js offArm: 이탈리아만). 없으면 아래 두 줄 그대로
    if ((this.iai?.oneHand || this.iaiOneHold) && this.state === 'stand') this.offArmSchool({ guard: SECRET.iaiSayaHip ? sayaGuard(this) : SECRET.iaiSayaHand }, armO); // 고노센 한 손 발도 (10/12 03:2x — secret_instant.js startIai): 빈손은 배 앞 (10/14 — 전 칼집을 뒤로 당기는 꼴 鞘引き, 뒷짐처럼 보여 몸통 앞으로)
    //  → 11/13 사장님 '욍손자리 원전대로' (SECRET.iaiSaya 1): 칼집 입을 쥐고 왼 허리(左帯)로 당긴 자리 iaiSayaHip — 골반 틀(칼집은 허리띠에 참)을 가슴 틀로 옮겨 넘김 (sayaGuard · 다시 쥐기 시작 점 regripFrom 과 같은 점)
    else if (OA && this.armed && this.state === 'stand') this.offArmSchool(OA, armO);
    else {
      setZ('uarmO', (this.secretStance?.offArm ?? 0.5) * armO); // 비기 런지: 빈팔을 뒤로 뻗어 균형 (secretStance.offArm, 없으면 오늘 그대로)
      setZ('farmO', 1.0 * armO);
    }
    // (칼 든 팔은 driveSword의 역운동학이 정한다)
    // 척추: 걷는 방향으로 살짝 숙이고, 몸통을 다치면 웅크리고, 칼 든 손 쪽으로 허리를 튼다
    this.daze = Math.max(0, (this.daze || 0) - dt * 0.12);
    const gut = this.wounds.reduce((a, wd) => a + (wd.part === 'chest' || wd.part === 'abdomen' || wd.part === 'pelvis' ? wd.severity : 0), 0);
    const sk = this.skill;
    const bp = this.bodyPose;
    const gw = this.guardWeight();
    const breathBend = this.stamina.pose * (0.07 + 0.025 * Math.sin(this.stamina.time * Math.PI * 2 / 0.85));
    const bend = (this.lean || 0) - breathBend - Math.min(0.45, gut * 0.3) - 0.2 * kn - bp.pitch - (this.secretStance?.pitch ?? 0); // secretStance: 비기 자세(발도 웅크림·런지 — secret_instant.js stanceTick) 몸통 숙임
    this.hunch = Math.max(0, -bend); // 일부러 앞으로 숙인 각도(라디안): 넘어짐 판정에서 뺀다
    // 가슴을 트는 각도(정면 기준): 검술 자세 지도 + (보정이 약할수록) 손이 있는 쪽으로.
    // 허리(척추)는 그중 골반이 이미 튼 만큼을 뺀 나머지만 튼다
    // 보정 v2 (s > 0): 몸 돌림의 s 몫은 이미 bodyPose(aimRaw) 에 있다 → 걸러진 손 쪽 몫은 (1 − s)
    //  (쉼 무게 bodyPose.idle 만큼 옛 몫 (1 − gw) 쪽으로 — updateBodyPose v2 가지의 몸 목표 섞기와 같은 무게)
    const chestYaw = sk.corr === 'v2' && sk.level > 0 ? bp.chestYaw + (1 - sk.level + (sk.level - gw) * THREE.MathUtils.clamp(bp.idle, 0, 1)) * -sk.aim.x * BODY_TURN : bp.chestYaw + (1 - gw) * -sk.aim.x * BODY_TURN;
    const twist = THREE.MathUtils.clamp(chestYaw - (this.state === 'stand' ? bp.pelvisYaw : 0), -0.8, 0.8);
    const spine = (name, pitch, yaw) => J[name].target.setFromEuler(_eu.set(0, yaw, pitch, 'YXZ'));
    spine('abdomen', bend * 0.5, twist * 0.45);
    spine('chest', bend * 0.5, twist * 0.55);
    // 머리: 몸통이 틀어져도 상대를 본다. 멍하면 고개가 떨어진다
    spine('head', -0.35 * this.daze, -THREE.MathUtils.clamp(chestYaw, -0.8, 0.8)); // 몸의 호가 가슴 명령을 키워도 머리 목표는 비틀기 한도(±0.8)와 같은 범위 (검토 2-6; 오늘 값은 이 안이라 바이트 동일)
  }

  // 근육: 목표 자세로 관절을 돌린다. 모터는 물리 엔진이 한꺼번에 풀어서 떨리지 않는다.
  // 근력 한계: 목표를 "지금 자세 + (최대 회전력 / 강도)" 이내로만 잡는다 → 낼 수 있는 힘이 사람 수준으로 제한된다.
  driveJoints() {
    const legsMus = Math.max(0.15, this.legMuscle);
    const inv = this.lastDt > 0 ? 1 / this.lastDt : 0;
    const placed = this.armsPlaced(); // 풍차 베기 감기 (10/29 20:0x 휘청 고침): 대본이 놓은 두 팔은 목표 빠르기 0 — 아래 armsPlaced
    const armBoost = (this.armBoost = plungeBoost(this, 'strikeArm')); // 10/13 내려찍기 동작 (finish.js) — 중력 보상(manualMuscle)은 이 배율을 빼고 그대로
    const fcArm = fingerCutK(this, 'arm') * (this.ibBoostK ?? 1); // 손가락 긋기 팔 힘 (11/06 — 긋는 동안만 칼 팔 근육 × arm · 끔 = 1) · 11/15 사슬 칼 빠르기 시제품 (iberian_link.js linkBoost — 끔이면 1)
    this.legDrive.drive(); // 딛은 다리로 몸을 받치고 옮기고 돌리는 관절 토크 쌍 · 내딛는 다리 이끌기 (src/legs_vmc.js)
    for (const j of this.joints) {
      const n = j.name;
      const isLeg = n.startsWith('thigh') || n.startsWith('shin') || n.startsWith('foot');
      let mus = isLeg ? legsMus * (0.6 + 0.4 * this.legHealth) : Math.max(0.1, this.muscle);
      if (n === 'uarmO' || n === 'farmO') mus *= 0.15 + 0.85 * this.limbs.armO; // 다친 팔은 힘이 없다
      if (n === 'uarmS' || n === 'farmS') mus *= (0.3 + 0.7 * this.limbs.armS) * this.strength * fcArm;
      if (n === 'uarmS' || n === 'farmS' || n === 'uarmO' || n === 'farmO') mus *= armBoost; // 10/13 내려찍기: 찍는 동안만 두 팔 근육 × FINISH.strikeArm (그 밖엔 1)
      if (n === 'uarmS' || n === 'farmS' || n === 'uarmO' || n === 'farmO') mus *= this.stamina.power;
      if (n === 'uarmS' || n === 'farmS' || n === 'uarmO' || n === 'farmO') mus *= this.flowArmScale ?? 1; // 흘림당한 뒤 팔 늦춤 (두 팔만 — 걸음 · 몸통 그대로)
      if (n.endsWith('F') && isLeg) mus *= 0.4 + 0.6 * this.limbs.legF;
      if (n.endsWith('B') && isLeg) mus *= 0.4 + 0.6 * this.limbs.legB;
      // gain: 다리가 체중을 싣는 걸음에서 딛은 다리는 근육을 더 단단히 쓴다 (gait.js)
      const k = j.k * mus * (j.gain || 1);
      const d = j.d * Math.sqrt(Math.max(0.05, mus)) * (j.gainD ?? j.gain ?? 1);
      const maxErr = (j.max * mus * (j.cap ?? 1)) / Math.max(1, k); // 이 이상 벌어진 목표는 근력으로 못 따라간다 (cap: 딛은 다리는 자세 몫만 — 나머지 근력은 명시 토크)
      if (j.manual) {
        this.manualMuscle(j, k, d, j.max * mus);
        continue;
      }
      // 목표와 현재 자세를 "관절 기준 자세"에서 잰 회전으로 바꾼다
      toRotVec(_qt2.copy(j.restInv).multiply(j.target), _rv);
      rot(j.parent, _qp);
      rot(j.child, _qc);
      toRotVec(_qt2.copy(j.restInv).multiply(_qp.invert().multiply(_qc)), _cur);
      // 목표가 움직이는 속도 (걸음처럼 계속 움직이는 목표를 뒤처지지 않게)
      const prev = j.prevRV || (j.prevRV = _rv.clone());
      const raw = j.joint.rawSet;
      if (j.type === 'hinge') {
        let mErr = maxErr;
        if (n === 'farmS') {
          // 칼 든 팔꿈치: 빨리 펴거나 굽힐수록 힘이 빠진다 (힘-속도 관계). 엔진 모터의 "강도" 몫만 제한된다
          rot(j.parent, _qg);
          const ax = _gA.set(0, 0, 1).applyQuaternion(_qg);
          const wc = j.child.angvel();
          const wp = j.parent.angvel();
          const wRel = (wc.x - wp.x) * ax.x + (wc.y - wp.y) * ax.y + (wc.z - wp.z) * ax.z;
          mErr *= hill(Math.sign(_rv.z - _cur.z || 1) * wRel, this.weaponCfg.elbowVmax * (this.stamina.exhausted ? 1 : this.stamina.motorSpeed));
        }
        const tz = _cur.z + THREE.MathUtils.clamp(_rv.z - _cur.z, -mErr, mErr);
        const vz = placed && ARM_JOINT.has(n) ? 0 : THREE.MathUtils.clamp((_rv.z - prev.z) * inv, -15, 15);
        raw.jointConfigureMotor(j.joint.handle, HINGE_AXIS, tz, vz, k, d);
      } else {
        for (const [i, ax] of [[0, 'x'], [1, 'y'], [2, 'z']]) {
          const t = _cur[ax] + THREE.MathUtils.clamp(_rv[ax] - _cur[ax], -maxErr, maxErr);
          const v = placed && ARM_JOINT.has(n) ? 0 : THREE.MathUtils.clamp((_rv[ax] - prev[ax]) * inv, -15, 15);
          raw.jointConfigureMotor(j.joint.handle, MOTOR_AXES[i], t, v, k, d);
        }
      }
      prev.copy(_rv);
    }
  }

  /**
   * bodies의 무게가 한 점(pivotBody의 로컬 x = localX 지점) 둘레에 만드는 회전력 (월드). out에 담아 돌려준다.
   */
  gravityTorque(bodies, pivotBody, localX, out) {
    const t = pivotBody.translation();
    rot(pivotBody, _qg);
    const A = _gA.set(localX, 0, 0).applyQuaternion(_qg).add(_gB.set(t.x, t.y, t.z));
    out.set(0, 0, 0);
    for (const b of bodies) {
      if (!b) continue;
      const c = b.worldCom();
      const m = b.mass();
      // (c − A) × (0, −m·g, 0)
      const rx = c.x - A.x;
      const rz = c.z - A.z;
      out.x += rz * m * 9.81;
      out.z += -rx * m * 9.81;
    }
    return out;
  }

  /** 팔꿈치 중력 보상: 아래팔과 칼의 무게를 팔꿈치 근육이 미리 버틴다 (엔진 모터는 목표 각도만 쫓으므로 따로 건다) */
  elbowGravity() {
    if (this.muscle < BODY.wristMuscle || this.state === 'dead' || this.detachedParts?.has('farmS')) return; // 팔꿈치가 잘렸으면 보상 토크 없음 (잔해에 힘 0)
    const up = this.bodies.uarmS;
    this.gravityTorque([this.bodies.farmS, this.armed ? this.sword : null], up, 0.15, _mG);
    rot(up, _qg);
    const axis = _gA.set(0, 0, 1).applyQuaternion(_qg); // 팔꿈치 경첩 축
    const mus = Math.min(1, Math.max(0.1, this.muscle) * (0.3 + 0.7 * this.limbs.armS) * this.strength);
    const t = -_mG.dot(axis) * mus;
    this.bodies.farmS.addTorque({ x: axis.x * t, y: axis.y * t, z: axis.z * t }, true);
    up.addTorque({ x: -axis.x * t, y: -axis.y * t, z: -axis.z * t }, true);
  }

  /**
   * 직접 계산하는 근육 (큰 각도에서도 정확): 목표 자세와의 차이(쿼터니언)로 회전력을 만든다.
   * 뼈 길이 방향으로 비트는 축은 관성이 작아 세게 걸면 팽이처럼 돌기 때문에 약하게 따로 다룬다.
   */
  manualMuscle(j, k, d, maxT) {
    rot(j.parent, _qp);
    rot(j.child, _qc);
    _qt2.copy(_qp).multiply(j.target); // 목표 (월드)
    _qt2.multiply(_qc.clone().invert()); // 목표 × 현재⁻¹ = 남은 회전
    toRotVec(_qt2, _mE);
    const wc = j.child.angvel();
    const wp = j.parent.angvel();
    _mW.set(wc.x - wp.x, wc.y - wp.y, wc.z - wp.z);
    const boneAxis = _mA.set(1, 0, 0).applyQuaternion(_qc); // 위팔 뼈 방향 (x)
    const eTw = _mE.dot(boneAxis);
    const wTw = _mW.dot(boneAxis);
    const wSw = _mS.copy(_mW).addScaledVector(boneAxis, -wTw); // 휘두르는 방향의 실제 각속도 (힘-속도 관계용)
    // 목표 자세가 움직이는 속도 (가슴 기준 → 월드). 감쇠는 "멈춤"이 아니라 이 속도를 향한다
    //  → 감쇠를 넉넉히 줘도 휘두르는 속도가 줄지 않는다
    const wT = _mV.set(0, 0, 0);
    if (j.prevTarget && this.lastDt > 0) {
      toRotVec(_qt3.copy(j.target).multiply(_qt4.copy(j.prevTarget).invert()), wT).multiplyScalar(1 / this.lastDt).applyQuaternion(_qp);
      if (wT.length() > 20) wT.setLength(20);
    }
    (j.prevTarget || (j.prevTarget = new THREE.Quaternion())).copy(j.target);
    // 스프링 몫(자세 차이 × 강성)은 지금 자세로 센다. 감쇠 몫만 '한 스텝에 빠르기를 뒤집지 못하는' 꼴로 바꾼다 (아래 stableTorque).
    //  감쇠를 지금 빠르기로 그대로 걸면 관성이 작은 방향(팔꿈치가 어깨–손 축 둘레를 도는 쪽 · 편 팔의 위팔 비틀기)에서 한 스텝의 감쇠가 빠르기를 뒤집어
    //  스텝마다 떤다 — 근육이 가만히 서서도 제 상한을 다 쓰고 위팔이 겨눈 자리에서 벗어난다 (11/26 재기: 어깨 108 ~ 127 N·m · 3.9 ~ 10.2°)
    const twR = JOINTS.twistK / 25;
    const dTw = 0.8 * twR;
    const wErr = _mW.sub(wT);
    wErr.addScaledVector(boneAxis, -wErr.dot(boneAxis));
    const damp = _mD.copy(wErr).multiplyScalar(-d).addScaledVector(boneAxis, -dTw * wTw);
    this.stableTorque(boneAxis, d, dTw, damp);
    const dampTw = damp.dot(boneAxis);
    // 휘두르는 방향(뼈에 수직)
    _mT.copy(_mE).addScaledVector(boneAxis, -eTw).multiplyScalar(k).add(damp).addScaledVector(boneAxis, -dampTw);
    const tTw = 25 * twR * eTw + dampTw;
    // 중력 보상: 팔과 칼의 무게를 미리 알고 버틴다 (사람도 무게를 예상하고 힘을 준다 → 처지지 않는다)
    const mus = k / j.k / (this.armBoost ?? 1) / (!this.stamina.guarding ? this.stamina.power : 1); // 10/13: 찍기 근육 배율(armBoost)은 무게를 더 버티는 데 쓰지 않는다 (1 이면 같은 float)
    this.gravityTorque([this.bodies.uarmS, this.bodies.farmS, this.armed ? this.sword : null], j.child, -0.15, _mG).multiplyScalar(-mus);
    // 팔꿈치를 굽히면 아래팔과 칼의 무게가 위팔을 길이 방향으로 비튼다 → 그 몫도 미리 버틴다
    //  (되먹임이 아닌 고정 보정이라 비틀기 축이 가벼워도 불안정해지지 않는다)
    const twistFF = THREE.MathUtils.clamp(_mG.dot(boneAxis), -10, 10);
    const tempoGravity = !this.stamina.guarding && this.stamina.power < 1;
    _mG.addScaledVector(boneAxis, -_mG.dot(boneAxis));
    if (!tempoGravity) _mT.add(_mG);
    // 힘-속도 관계: 팔을 빨리 휘두를수록 어깨 힘이 빠진다
    const tlen = _mT.length();
    const cap = maxT * hill(tlen > 1e-6 ? wSw.dot(_mT) / tlen : 0, this.weaponCfg.shoulderVmax * (this.stamina.exhausted ? 1 : this.stamina.motorSpeed));
    if (tlen > cap) _mT.setLength(cap);
    if (tempoGravity) {
      _mT.add(_mG);
      const fullCap = maxT / this.stamina.power;
      if (_mT.length() > fullCap) _mT.setLength(fullCap);
    }
    // 비틀기: 위팔 자체의 비틀림 관성은 ≈0.003kg·m²로 아주 작다 → 안정 한계(강도 ≤10, 감쇠 ≤0.2) 안에서만
    //  (엔진 쪽 회전 감쇠(팔 몸체 1.5)가 함께 잡아줘서 조금 더 세게 걸 수 있다)
    //  관절 가동 범위 교정 (JOINTS twistK, 10/9 2차): 강성 25 → twistK 로 올리면 감쇠 0.8·상한 20 도 같은 배율
    _mT.addScaledVector(boneAxis, THREE.MathUtils.clamp(tTw, -20 * twR, 20 * twR) + twistFF);
    j.child.addTorque(vecArg(_mT), true);
    j.parent.addTorque({ x: -_mT.x, y: -_mT.y, z: -_mT.z }, true);
  }

  /**
   * 어깨 감쇠 토크 t (세계 · 지금 빠르기로 센 값 −D w)를 한 스텝에 빠르기를 뒤집지 못하는 꼴로 바꾼다:
   *   t ← (1 + X)(1 + X + X²)⁻¹ t ,  X = h · D · M⁻¹   (h = 물리 스텝 · D = 감쇠 d 를 뼈에 수직인 쪽 · dAx 를 뼈 방향에 · M = 어깨 둘레로 본 팔의 관성)
   *  이 토크가 걸린 뒤의 빠르기는 w ← (1 + Z + Z²)⁻¹ w (Z = h M⁻¹ D) — 관성이 큰 방향(Z 작음)은 지금 빠르기로 센 값과 둘째 차수까지 같고(1 − Z),
   *  관성이 작은 방향(Z 큼)은 0 으로 갈 뿐 부호가 바뀌지 않는다. 스프링 몫 · 가만히 있을 때의 힘은 손대지 않는다.
   *  M = 위팔 + 아래팔 + 손목 공 관절 너머의 칼이 손에 거는 몫 (armDyn). 팔 · 칼이 물리 몸이 아닌 스텝(대본이 놓는 동안)은 그대로 돌려준다.
   */
  stableTorque(a, d, dAx, t) {
    const D = this.armDyn();
    if (!D.ok) return t;
    const h = this.world.timestep;
    return noFlip(axial(_stS, a, h * d, h * dAx).multiply(D.Minv), t);
  }

  /**
   * 손목 겨눔 감쇠 토크 t (칼에 +t — 세계 · 칼의 지금 각속도로 센 값)를 같은 꼴로: X = h · D · Ys , D = 감쇠 d 를 칼날에 수직인 쪽에만.
   *  Ys = 그 토크 1 이 만드는 **칼의** 각가속도 (감쇠가 읽는 빠르기가 칼의 것이므로):  Ys = I_s⁻¹ + I_s⁻¹ [r] W⁻¹ B
   *   B = [r] I_s⁻¹ + [R] I_A⁻¹ (1 − f fᵀ) ,  W = 1/m + [r]ᵀ I_s⁻¹ [r] + [R]ᵀ I_A⁻¹ [R]
   *   (칼 = 손목 공 관절에 달린 몸 · 팔 = 어깨 둘레로 도는 위팔 + 아래팔 · r = 손 − 칼 무게중심 · R = 손 − 어깨 · f = 아래팔 뼈 방향:
   *    반작용 가운데 아래팔 길이 방향 몫은 가슴으로 가므로(driveSword 끝) 팔이 받는 것은 (1 − f fᵀ) 몫뿐)
   *  날 세우기 쪽 감쇠(0.12 × twistScale)는 칼날 축 관성에 맞춰 둔 값이라(스텝마다 거의 0 으로 — 뒤집히지 않음) 그대로 지금 빠르기로 센다.
   */
  stableWrist(blade, d, f, t) {
    const D = this.armDyn();
    if (!D.ok || !D.sword) return t;
    const rX = skew(_stX, D.r.x, D.r.y, D.r.z);
    const RX = skew(_stR, D.R.x, D.R.y, D.R.z);
    // [R] I_A⁻¹ (1 − f fᵀ)
    const P = _stT.set(1 - f.x * f.x, -f.x * f.y, -f.x * f.z, -f.x * f.y, 1 - f.y * f.y, -f.y * f.z, -f.x * f.z, -f.y * f.z, 1 - f.z * f.z);
    const B = _stB.copy(RX).multiply(D.IAinv).multiply(P);
    _stY.copy(rX).multiply(D.Is);
    for (let i = 0; i < 9; i++) B.elements[i] += _stY.elements[i];
    // W = (1/m + [r]ᵀ I_s⁻¹ [r]) + [R]ᵀ I_A⁻¹ [R]
    const W = _stW.copy(D.IAinv).multiply(RX).premultiply(_stT.copy(RX).transpose());
    for (let i = 0; i < 9; i++) W.elements[i] += D.Ws.elements[i];
    // Ys = I_s⁻¹ + I_s⁻¹ [r] W⁻¹ B
    const Ys = _stY.copy(B).premultiply(W.invert()).premultiply(rX).premultiply(D.Is);
    for (let i = 0; i < 9; i++) Ys.elements[i] += D.Is.elements[i];
    return noFlip(axial(_stS, blade, this.world.timestep * d, 0).multiply(Ys), t);
  }

  /**
   * 이 스텝의 칼 팔 셈 바탕 — driveSword(손목)와 manualMuscle(어깨)이 한 번 세어 함께 쓴다 (step 마다 _armTick 이 오름):
   *  어깨 점 · 어깨 둘레 팔 관성의 역(IAinv — 위팔 + 아래팔 · 아래팔이 잘렸으면 위팔만) · 칼의 손 점까지 r · R 과 역관성 Is · Ws = 1/m + [r]ᵀ I_s⁻¹ [r] ·
   *  Minv = (팔 관성 + [R]ᵀ Ws⁻¹ [R])⁻¹ (칼은 손목 공 관절로 달려 힘만 건넨다 — 손에서 본 칼의 관성 Ws⁻¹ 을 어깨 둘레로 옮겨 더함).
   *  ok = 팔 몸이 물리 몸이고 값이 유한함 · sword = 칼을 쥐었고 칼도 물리 몸.
   */
  armDyn() {
    const D = (this._armDyn ||= { tick: -1, ok: false, sword: false, A: new THREE.Vector3(), r: new THREE.Vector3(), R: new THREE.Vector3(), IAinv: new THREE.Matrix3(), Is: new THREE.Matrix3(), Ws: new THREE.Matrix3(), Minv: new THREE.Matrix3() });
    if (D.tick === this._armTick) return D;
    D.tick = this._armTick;
    D.ok = D.sword = false;
    const up = this.bodies.uarmS;
    const fo = this.bodies.farmS;
    const cut = !!this.detachedParts?.has('farmS'); // 아래팔이 잘려 나갔으면 남은 위팔만
    if (!up.isDynamic() || (!cut && !fo.isDynamic())) return D;
    const p = up.translation();
    const A = D.A.set(-0.15, 0, 0).applyQuaternion(rot(up, _stQ));
    A.set(A.x + p.x, A.y + p.y, A.z + p.z);
    const M = _stM.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
    addInertiaAbout(M, up, A);
    if (!cut) addInertiaAbout(M, fo, A);
    D.IAinv.copy(M).invert();
    const s = this.sword;
    if (!cut && this.armed && s && this.gripJoint && s.isDynamic() && s.mass() > 0) {
      const g = s.translation(); // 손목 관절 점 = 칼 몸의 원점 (gripJoint — 여기와 revive.js 둘 다 칼 쪽 닻 (0, 0, 0))
      const c = s.worldCom();
      const Ii = s.effectiveWorldInvInertia();
      D.r.set(g.x - c.x, g.y - c.y, g.z - c.z);
      D.R.set(g.x - A.x, g.y - A.y, g.z - A.z);
      D.Is.set(Ii.m11, Ii.m12, Ii.m13, Ii.m12, Ii.m22, Ii.m23, Ii.m13, Ii.m23, Ii.m33);
      const rX = skew(_stX, D.r.x, D.r.y, D.r.z);
      const Ws = D.Ws.copy(D.Is).multiply(rX).premultiply(_stT.copy(rX).transpose());
      const im = 1 / s.mass();
      Ws.elements[0] += im;
      Ws.elements[4] += im;
      Ws.elements[8] += im;
      const RX = skew(_stX, D.R.x, D.R.y, D.R.z);
      const L = _stL.copy(Ws).invert().multiply(RX).premultiply(_stT.copy(RX).transpose()); // [R]ᵀ Ws⁻¹ [R]
      for (let i = 0; i < 9; i++) M.elements[i] += L.elements[i];
      D.sword = true;
    }
    D.Minv.copy(M).invert();
    D.ok = finite9(D.Minv) && finite9(D.IAinv) && (!D.sword || (finite9(D.Is) && finite9(D.Ws)));
    return D;
  }

  /**
   * 관절 가동 범위 교정 ⓑ (JOINTS soft, 시제품): 범위 끝 zone 안에서만 되돌리는 스프링·감쇠 — 가운데 범위는 힘 0 이라 휘두르는 속도에 손대지 않는다.
   *  인대·관절낭이 끝에서 버티는 몫이라 근육 상한(j.max·손목 서보 상한) 밖이다. 각 정의는 tools/sim/joint_range.mjs 와 같다.
   *   (1) 칼 팔꿈치: 굽힘 < elbowSoft 이면 굽히는 쪽으로 kElbow·(elbowSoft − 굽힘) + 펴지는 속도 감쇠(kElbow·0.05). 축 = 위팔 z(경첩)
   *   (2) 위팔 돌림 (들림 120° 아래): 늘어뜨린 팔 기준 최단 호로 옮긴 옆 축과 경첩 축 사이 각이 [안쪽 + zone, 바깥 − zone] 밖이면 위팔 축 둘레로 되돌림 (반작용 = 가슴)
   *   (3) 손목 굽힘·폄: |asin(칼날·z_아래팔)| > wristFE − zone 이면 칼날을 경첩 면 쪽으로 (반작용 = 아래팔)
   */
  anatSoft() {
    if (this.state === 'dead' || this.detachedParts?.has('farmS') || this.detachedParts?.has('uarmS')) return;
    const up = this.bodies.uarmS;
    const fa = this.bodies.farmS;
    const chest = this.bodies.chest;
    const u = _ja1.set(1, 0, 0).applyQuaternion(rot(up, _jq1));
    const zU = _ja2.set(0, 0, 1).applyQuaternion(_jq1);
    const fx = _ja3.set(1, 0, 0).applyQuaternion(rot(fa, _jq2));
    const wu = up.angvel();
    const wf = fa.angvel();
    const torque = (b, ax, t) => b.addTorque({ x: ax.x * t, y: ax.y * t, z: ax.z * t }, true);
    // (1) 팔꿈치
    const flex = Math.atan2(_ja4.crossVectors(u, fx).dot(zU), u.dot(fx));
    const e0 = JOINTS.elbowSoft * HD;
    if (flex < e0) {
      const wRel = (wf.x - wu.x) * zU.x + (wf.y - wu.y) * zU.y + (wf.z - wu.z) * zU.z; // + = 굽히는 쪽
      const t = JOINTS.kElbow * (e0 - flex) + JOINTS.kElbow * 0.05 * Math.max(0, -wRel);
      torque(fa, zU, t);
      torque(up, zU, -t);
    }
    // (2) 위팔 돌림
    rot(chest, _jq3);
    const down = _ja4.set(0, -1, 0).applyQuaternion(_jq3);
    if (u.dot(down) > Math.cos(120 * HD)) {
      const r = _ja5.set(0, 0, this.side).applyQuaternion(_jq3).applyQuaternion(_jq4.setFromUnitVectors(down, u));
      const tw = this.side * Math.atan2(_ja6.crossVectors(r, zU).dot(u), r.dot(zU));
      const lo = (JOINTS.twist[0] + JOINTS.zone) * HD;
      const hi = (JOINTS.twist[1] - JOINTS.zone) * HD;
      const ex = tw < lo ? lo - tw : tw > hi ? hi - tw : 0;
      if (ex !== 0) {
        const wc = chest.angvel();
        const wTw = this.side * ((wu.x - wc.x) * u.x + (wu.y - wc.y) * u.y + (wu.z - wc.z) * u.z);
        const t = this.side * (JOINTS.kTwist * ex - (Math.sign(wTw) === -Math.sign(ex) ? JOINTS.dTwist * wTw : 0));
        torque(up, u, t);
        torque(chest, u, -t);
      }
    }
    // (3) 손목 굽힘·폄
    if (this.armed && this.sword) {
      const b = _ja4.set(0, 1, 0).applyQuaternion(rot(this.sword, _jq3));
      const zF = _ja5.set(0, 0, 1).applyQuaternion(_jq2);
      const fe = Math.asin(THREE.MathUtils.clamp(b.dot(zF), -1, 1));
      const w0 = (JOINTS.wristFE - JOINTS.zone) * HD;
      if (Math.abs(fe) > w0) {
        const ax = _ja6.crossVectors(zF, b).multiplyScalar(Math.sign(fe));
        if (ax.lengthSq() > 1e-9) {
          ax.normalize();
          const ws = this.sword.angvel();
          const wOut = -((ws.x - wf.x) * ax.x + (ws.y - wf.y) * ax.y + (ws.z - wf.z) * ax.z); // + = 범위 밖으로
          const t = JOINTS.kWrist * (Math.abs(fe) - w0) + JOINTS.dWrist * Math.max(0, wOut);
          torque(this.sword, ax, t);
          torque(fa, ax, -t);
        }
      }
    }
  }

  // ── 칼 조종: 팔 근육(어깨·팔꿈치)이 손을 목표로 옮기고, 손목 근육이 칼끝 방향을 맞춘다 ──
  //  예전처럼 손을 보이지 않는 줄로 끌지 않는다. 손이 갈 곳 → 어깨·팔꿈치 각도(역운동학, IK)를 계산해서
  //  관절 근육의 목표로 준다. 칼의 무게와 관성은 팔과 몸통이 그대로 버틴다.
  driveSword() {
    const sword = this.sword;
    const chest = this.bodies.chest;
    const mus = this.muscle;
    this._swGeoOk = false; // 두 팔 엇갈림 막기 ② 가 읽는 칼 팔 IK 자세 — 이 스텝 armIK 가 다시 남김 (SKILL.armClear)

    // 손 목표 위치: 가슴 앞 평면의 (좌우, 위아래) + 자동 깊이 (몸이 바라보는 방향 기준)
    const off = this.skill.aim; // 손 목표 (입력 + 검술 층의 이어 베기, 부드럽게 걸러진 값) — 자세 지도·겨눔·찌르기 출발점은 늘 이것을 본다
    const offH = off; // 손 자리 목표 (손 follow-through 는 10/8 17:20 지움 — 자리를 깨서 기각)
    // ① 날것의 매핑: 가운데로 모을수록 팔을 앞으로 뻗는다 (rawHand: corrScale·padHand 와 같은 식 하나)
    const handLocal = rawHand(offH.x, offH.y, _v2);
    // ② 검술 자세 지도: 손가락 위치 → 실제 롱소드 자세의 손 위치(앞뒤 깊이 포함)와 칼끝 방향
    //  검술 보정이 셀수록 ②를 따른다 (끔 = ①만)
    const gw = this.guardWeight();
    const G = guardAt(off.x, off.y, this.guardPose, this.finish); // v2 도 부른다: nearest → ai_sense.js·HUD
    const sv = this.skill.level;
    const v2 = this.skill.corr === 'v2' && sv > 0;
    // 보정 v2 쉼 무게 wi (updateBodyPose 가 쫓는 bodyPose.idle, 사장님 탐색판 2차 10/1 14:30): 쉼·되돌아옴은 자세 지도, 휘두르는 동안만 날것.
    //  손 목표와 칼끝 방향을 옛 보정의 명령(날것.lerp(G, gw), 아래 옛 줄과 같은 식)쪽으로 wi 만큼 섞는다 → wi = 1 이면 옛 보정 쉼과 같다
    const wi = v2 ? THREE.MathUtils.clamp(this.bodyPose.idle, 0, 1) : 0;
    if (v2) {
      const oldHand = wi > 0 ? _wi1.copy(handLocal).lerp(_v6.set(G.hand[0], G.hand[1], G.hand[2]), gw) : null;
      // 보정 v2: 손 당김 없음(한손 자세표도 함께). 날것 매핑은 어깨 둘레 한 배수 k(s) 로 (fix2 B, corrScale: 쉼 손이 옛 쉼과 같은 어깨 거리)
      const cs = this.corrScale(sv);
      if (cs.stC) handLocal.applyAxisAngle(UP, cs.stC); // 한손: 옆으로 선 가슴 틀에서 읽는다 (corrScale, padHand 와 같은 식)
      corrMap(this, handLocal, cs, offH.x, offH.y);
      // 마무리만 예외(사장님 9/30 23:40): FINISH_GUARDS 몫만(finishAt) s·몫 으로 명령
      if (this.finish.amt > 0) {
        const F = finishAt(off.x, off.y, _finH, this.finish, this.guardPose);
        const kf = sv * F.share;
        if (kf > 0) handLocal.lerp(_v6.set(F.hand[0], F.hand[1], F.hand[2]), kf);
      }
      if (oldHand) handLocal.lerp(oldHand, wi);
    } else if (gw > 0) handLocal.lerp(_v6.set(G.hand[0], G.hand[1], G.hand[2]), gw);
    // 탭 찌르기(skill.thrustPose)는 보정이 아니라 명령이라 검술 보정 세기(gw)와 무관하게 덧씌운다 — 보정 0 에서도 찌른다.
    //  찌르기는 지금 손 목표(handBase, 덧씌우기 전)에서 뻗어 나간다 (skill.thrust)
    const hb = (this.handBase ||= [0, 0, 0]);
    hb[0] = handLocal.x;
    hb[1] = handLocal.y;
    hb[2] = handLocal.z;
    const th = this.skill.thrustPose;
    if (th.w > 0) handLocal.lerp(_v6.set(th.hand[0], th.hand[1], th.hand[2]), th.w);
    // 기술 길 덧칸 (10/25 08:0x 사장님 '셸하우 3번' — ai.js techPlanStep · 지금은 AI 곁눈 베기만 · 없으면 null): 손 뻗기 = 손 목표를 앞(몸 틀 x)으로 — 팔이 펴져 아래팔이 눕는다.
    //  바짝 붙음 접기(아래 closeReach) 앞이라 붙은 거리에서는 그대로 접힌다
    const tplan = this.techPlan;
    if (tplan?.reach) handLocal.x += tplan.reach;
    // 바짝 붙으면 손을 접는다 (closeReach). 근접 밀치기 중엔 접기를 lift 만큼 푼다: x' = 접은 x + (x − 접은 x)·lift.
    //  lift 0 이면 오늘 줄 그대로 (같은 float). 손이 자세 깊이에 남아 코등이·칼 팔뚝이 상대 몸통에 닿는다
    //  손잡이 찍기(skill.pom, 시제품) 동안은 덧씌운 정도(th.w)만큼도 푼다 — 붙은 거리에서 폼멜을 앞으로 내지르는 동작이라. 찍기가 없으면 오늘 줄 그대로
    const foldX = Math.min(handLocal.x, this.closeReach());
    handLocal.x = foldX + (handLocal.x - foldX) * (this.skill.pom ? Math.max(this.lift, th.w) : this.lift);
    // 누르기: 손 목표 앞뒤를 상대 가슴 앞면(d − 0.11, 가슴 반두께 partDefs chest)으로 closeW 만큼. 높이·옆은 손가락이 둔 그대로
    //  (손잡이 찍기 동안은 덧씌운 정도만큼 덜 — 밀치기 끝에 곧장 찍으면 남은 누르기가 손을 상대 가슴 앞면에 붙잡지 않게)
    if (this.closeW > 0 && this.foe) handLocal.x += (this.foeDistance() - 0.11 - handLocal.x) * (this.skill.pom ? this.closeW * (1 - th.w) : this.closeW);
    // 시험 (SECRET.holdDepth — 기본 끔): 맞힌 겨눈 찌름의 굳음 동안(holdGhost — 내 칼 ↔ 상대 몸 안 부딪힘) 몸이 런지 앞발을 따라 더 나가도
    //  칼끝이 겨눈 곳(상대 몸통 가운데 — 옛 길 thrustArm 0 의 칼끝 자리)을 넘지 않게 손을 칼 줄을 따라 거둔다 — 칼이 상대 몸을 뚫고 등 뒤로 나가 보이는 몫을 줄임 (기록 §9-9)
    this.holdDepth = null;
    const c = chest.translation();
    // 공통 탈진 덧씌움: 유파 자세표를 바꾸지 않고 손을 내리며 어깨/팔이 호흡을 따라간다.
    if (this.stamina.pose > 0) {
      const breath = Math.sin(this.stamina.time * Math.PI * 2 / 0.85) * 0.025;
      handLocal.lerp(_v6.set(0.23, -0.26 + breath, this.side * 0.17), this.stamina.pose);
    }
    // 두손 칼 빈팔 닿는 곳 (11/12 사장님 '셋 다 진행해.' · docs/strike/arm_reach_audit_2026-11-12.md): 패드 오른쪽 끝의 손 목표는 빈손이 쥘 칼자루 끝(손 + 칼 겨눔 × gripAlong)을
    //  빈팔 길이 밖(빈 어깨에서 0.7 m 남짓)에 둬서, 빈팔 · 쥠 용수철이 칼 손을 몸 뒤로 끌어당기고 칼 팔꿈치가 앞으로 꺾임(뻗음 0.57 · 위팔 돌림 115°).
    //  칼자루 끝이 빈팔 길이(offArmIK 와 같은 0.3 + 0.275 − 0.005) 안에 오도록 손 목표를 빈 어깨 쪽으로 그 넘친 만큼 옮긴다 — 사람 손가락 칼 · 빈손이 쥘 때만 (AI · 한손 칼 그대로)
    //  사람 발도 원전 꼴(11/13 SECRET.iaiReal — secret_instant.js f.iaiReal: 뽑기 · 굳음 · 풀기 동안) 동안은 빠짐 — 두 손 발도(모노호시자오 · 틀 'heavy')의 굳음 손 목표를 칼자루 끝이 빈팔 길이 안에 오게 끌어
    //   굳음 팔꿈치가 71 → 87° 로 더 굽었다(11/12 A 뒤 — docs/strike/iai_real_2026-11-13.md §1)
    //  11/19 보정 v2 묶음 A6: AI 도 같은 길 · 같은 조건(빈팔 닿는 곳 A + 앞 바닥 — 전 AI 는 두 팔 엇갈림 막기를 받는 동안 앞 바닥만 aiOnly)
    if (bodyArm(this) && this.weaponCfg.twoHand && GRIP.on && this.limbs.armO > 0.3 && !(this.iai?.oneHand || this.iaiOneHold) && !this.iaiReal) twoHandReach(this, handLocal, off);
    else this.thReach = false;
    const target = this.handTarget.copy(handLocal).applyQuaternion(this.yaw).add(_v1.set(c.x, c.y, c.z));
    if (this.pickup) pickupHand(this, target); // 떨어진 칼 줍기: 칼 손을 칼자루로 (src/pickup.js)
    // 두 팔 엇갈림 막기 (SKILL.armClear — armGap 머리말): ① 두손 칼 두 팔이 붙었나(armClearNear — 이 스텝 armIK 가 읽음) · ② 가 읽는 칼 팔 IK 자세를 이 스텝 것으로
    const clr = armClearOn(this);
    this._clrOn = clr && this.weaponCfg.twoHand && armClearNear(this, rot(chest, _acQ).invert(), chest.translation());
    if (!clr) this.armClrT = 0;
    if (mus >= BODY.wristMuscle && this.state !== 'dead') {
      this._ikMain = true;
      this.armIK(target);
      this._ikMain = false;
      if (clr && this._ikGeo) {
        const g = (this._swGeo ||= { S: new THREE.Vector3(), E: new THREE.Vector3(), W: new THREE.Vector3() });
        g.S.copy(this._ikGeo.S);
        g.E.copy(this._ikGeo.E);
        g.W.copy(this._ikGeo.W);
        this._swGeoOk = true;
      }
    } else this.armFull = false;
    this.rollTgtOk = false; // 굴림 목표는 armIK 가 지난 스텝 것을 읽은 뒤 아래에서 새로 남김 (이 스텝 거기까지 못 가면 다음 스텝 돌림은 굴림 어림 없이)
    if (mus < BODY.wristMuscle || !this.armed) {
      this.aimLagBehind = 0;
      this.aimLagMap = 0; // follow-through 의 뒤처짐도 0 (쓰러짐·무장 해제 동안 낡은 값으로 몸을 더 틀지 않게 — 검토 2-5)
      // (손목 hold 상태 리셋은 10/8 17:20 hold 삭제와 함께 지움)
      this.aimOff = true; // 측정용: 다음 재개 스텝을 표시
      this.prevAim = null; // 손목 제어가 멈춘 동안의 묵은 목표를 버린다 — 안 버리면 재개 첫 스텝에 지난 목표와의 차를 한 스텝 각속도(최대 120 rad/s)로 읽는다 (10/7; 샛별 A-021 뒤 injury_followup 과 같은 결함)
      return; // 쓰러지거나 칼을 놓치면 손목에 힘을 쓰지 않는다
    }
    const fcArm = fingerCutK(this, 'arm') * (this.ibBoostK ?? 1); // 손가락 긋기 팔 힘 (11/06 — 긋는 동안만 손목 힘 · 손목 빠르기 한계 √ 에 × arm · 끔 = 1) · 11/15 사슬 칼 빠르기 시제품 (iberian_link.js linkBoost — 끔이면 1)
    const str = this.strength * fcArm * (this.powerMul ?? 1) * plungeBoost(this, 'strikeWrist') * mus * (0.35 + 0.65 * this.armHealth) * this.stamina.power * (this.flowArmScale ?? 1); // 기력 지침의 공통 힘 배율 · 흘림당한 뒤 팔 늦춤(nagashi_recovery.js). 유파 목표는 유지
    const forearm = this.bodies.farmS;

    // 칼끝 방향: 손 위치가 곧 검술의 자세(가드)다.
    //  가슴 높이 가운데 → 칼끝이 상대를 겨눔(찌르기 자세)
    //  머리 위로 올리면 → 칼이 서고 조금 뒤로 누움(위에서 내려베기 준비, "지붕 자세")
    //  옆으로 빼면     → 칼이 그쪽으로 누움(가로베기 준비)
    //  허리 아래로     → 칼끝이 내려감(아래 자세)
    // 자세에서 자세로 손을 옮기면 칼이 크게(최대 100° 넘게) 돌며 베기가 된다.
    const aim = _v3.set(...guardDir(off.x, off.y, !!this.guardPose?.oneHand));
    if (v2) {
      // 쉼 무게 wi 의 섞을 곳 = 옛 보정 칼끝 방향 (아래 옛 줄과 같은 식)
      let oldAim = null;
      if (wi > 0) {
        oldAim = _wi2.copy(aim).lerp(_v6.set(G.dir[0], G.dir[1], G.dir[2]), gw);
        if (oldAim.lengthSq() < 0.04) oldAim.set(G.dir[0], G.dir[1], G.dir[2]);
        oldAim.normalize();
      }
      // 보정 v2: 칼끝 방향 당김 없음. 마무리만 FINISH_GUARDS 몫 s·몫 (위와 같은 예외, 같은 _finH)
      const kf = this.finish.amt > 0 ? sv * _finH.share : 0;
      if (kf > 0) {
        aim.lerp(_v6.set(_finH.dir[0], _finH.dir[1], _finH.dir[2]), kf);
        if (aim.lengthSq() < 0.04) aim.set(_finH.dir[0], _finH.dir[1], _finH.dir[2]);
        aim.normalize();
      }
      if (oldAim) {
        aim.lerp(oldAim, wi);
        if (aim.lengthSq() < 0.04) aim.copy(oldAim);
        aim.normalize();
      }
    } else if (gw > 0) {
      aim.lerp(_v6.set(G.dir[0], G.dir[1], G.dir[2]), gw);
      if (aim.lengthSq() < 0.04) aim.set(G.dir[0], G.dir[1], G.dir[2]);
      aim.normalize();
    }
    if (tplan?.tilt) {
      // 기술 길 덧칸 칼끝 들기 (+ 들기 · − 내리기): 칼 겨눔의 높이각만 (수평 방향 그대로 — 아래 vertLead 와 같은 식). 손이 먼저 내려 뻗는 동안 칼끝을 들고 있다가 끝 점에서 떨어뜨린다
      const h = Math.hypot(aim.x, aim.z);
      if (h > 1e-3) {
        const el = Math.atan2(aim.y, h) + tplan.tilt;
        const c = Math.cos(el);
        aim.set((aim.x / h) * c, Math.sin(el), (aim.z / h) * c);
      }
    }
    if (th.w > 0) {
      aim.lerp(_v6.set(th.dir[0], th.dir[1], th.dir[2]), th.w);
      if (aim.lengthSq() < 1e-6) aim.set(th.dir[0], th.dir[1], th.dir[2]);
      aim.normalize();
    }
    if (this.schoolPassive?.school === 'italian') this.schoolPassive.tipAim(aim, this.lastDt || 0); // 이탈리아 곧은 선 (10/21 — 찌르는 동안 칼끝이 상대 쪽으로 · 12° · 60°/s, school_passive.js)
    // 죽음의 일격 (사람 독일 비기 — src/mordschlag.js): 칼자루로 치는 동안(mordAim) 겨눔을 뒤집는다 — 자세 지도 · 길이 칼끝에 정한 쪽으로 칼자루(칼 축 −y)가 간다.
    //  지나는 패드 대신 시작 자세의 겨눔으로(칼자루가 상대 쪽을 거쳐 서지 않게). 없으면 오늘 줄 그대로
    if (this.mordAim) {
      if (this.mordHold) aim.set(this.mordHold[0], this.mordHold[1], this.mordHold[2]);
      aim.negate();
    }
    aim.applyQuaternion(this.yaw);
    // 보정 v2 (s > 0): 마지막 궤적 탐지기 (corr.js, 제 scratch 로 살아 있는 몸을 읽는다). 이 뒤 wAim·prevAim·aimDirW 가 같은 aim 을 본다
    if (v2) corrStep(this, aim, sv);
    if (ARM.vertLead > 0) {
      // 세로 follow-through(10/8 16:10, ARM.vertLead): 빠른 내려긋기 동안 서보 목표를 더 아래로 — 짧은 손가락 획도 칼끝은 몸통까지 내려가게. 손가락이 멈추면 τ 0.15 s 로 풀린다
      // 2 판(16:12): 긋는 내내가 아니라 **빠른 내려긋기가 가운데 위에서 짧게 멈췄을 때만** — 긋는 중엔 최고 하강 속도를 기억하고, 손가락이 그 30 % 아래로 느려졌는데 아직 패드 가운데 위(y > −0.15)면
      //  칼끝을 기억한 속도 × 값 만큼 더 내려 보낸다(관성 이월). 끝까지 그은 획(y < −0.15)엔 걸지 않는다 — 1 판은 전 구간에 걸어 끝까지 그은 세로가 몸 아래로 지나갔다
      const vy = this.skill.vel.y, ay = this.skill.aim.y, dtl = this.lastDt || 1 / 120;
      if (vy < -0.3 && this.skill.swinging) this.vertPeakDown = Math.max(this.vertPeakDown || 0, -vy);
      const stoppedShort = (this.vertPeakDown || 0) > 1 && -vy < 0.3 * this.vertPeakDown && ay > -0.15;
      const want = stoppedShort ? Math.min(0.5, this.vertPeakDown * ARM.vertLead) : 0;
      this.vertLeadAmt = want > (this.vertLeadAmt || 0) ? want : (this.vertLeadAmt || 0) * Math.max(0, 1 - dtl / 0.25);
      if (!this.skill.swinging && this.skill.activity < 0.05) this.vertPeakDown = 0; // 쉬면 기억 지움
      else if (vy > 0.3) this.vertPeakDown = 0; // 올리기 시작하면 지움
      if (this.vertLeadAmt > 1e-3) {
        const h = Math.hypot(aim.x, aim.z);
        if (h > 1e-3) { const ang = Math.atan2(aim.y, h) - this.vertLeadAmt; const c = Math.cos(ang); aim.set((aim.x / h) * c, Math.sin(ang), (aim.z / h) * c); }
      }
    } else this.vertLeadAmt = 0;
    if (this.stamina.pose > 0) aim.lerp(_v6.set(0.28, -0.93, this.side * 0.08).applyQuaternion(this.yaw).normalize(), this.stamina.pose).normalize();
    else if (this.stamina.level === 2 && this.stamina.speed < 1 && !this.skill.swinging && !this.skill.tap && !((this.handHeld || this.skill.pom || this.skill.sec || this.iai || this.stamina.attacking))) { aim.y -= 0.12; aim.normalize(); }
    // 비정상 손목 교정 (JOINTS.wristGuard — 사장님 10/24 17:2x '비정상적인 손목이나 팔 움직임을 교정'): 이 스텝 팔 명령(armIK)의 아래팔과 칼 겨눔이 이루는
    //  손 면(굴림 0) 안 각이 사람 범위 [−HUMAN.ulnarDev, HUMAN.wristThumb] 밖이면 손 면 축 둘레로 가까운 범위 끝까지만 당긴다 — 손 자리 · 팔 그대로, 칼끝만 (아래 wristGuardAim · wristClamp).
    //  aimRawW = 교정 전 겨눔 (팔꿈치 돌림이 다음 스텝 읽는다 — 교정된 겨눔을 읽으면 돌림과 교정이 서로를 따라 돈다). 칼날 거꾸로 쥠(죽음의 일격) 동안은 걸지 않는다
    (this.aimRawW ||= new THREE.Vector3()).copy(aim);
    this.wristFixDeg = 0;
    this.wristPlaneOk = false; // 엎친 손 길이 손 면을 골랐나 (아래 쉬는 칼 면 목표)
    if (JOINTS.wristGuard && !this.mordAim) this.wristFixDeg = wristGuardAim(this, aim);
    const mapAim = _mapAim.copy(aim); // 자세 지도 방향(빈손 짝힘·보정은 늘 이것을 본다)
    if (BODY.trunkFollow > 0) { // WA2-2 follow-through 가 읽는 '칼이 겨눔보다 뒤처진 각'(rad): 칼날 축 ↔ 자세 지도 방향 (hold 와 무관하게 지도 기준)
      rot(sword, _q1);
      const bl = _lagB.set(0, 1, 0).applyQuaternion(_q1);
      this.aimLagMap = Math.atan2(_lagC.crossVectors(bl, mapAim).length(), bl.dot(mapAim));
      // 부호 있는 가로 뒤처짐(10/8 WA5): 위에서 봐서 지도가 칼의 왼쪽(반시계, y 성분 +)에 있으면 +. 왼쪽 획(swingDir < 0)에선 + 가 뒤처짐, 오른쪽 획에선 − 가 뒤처짐 → 획 방향으로 뒤처진 몫만(앞서 넘어갔으면 0). 몸 follow-through 가 읽는다
      const sd = this.swingDir || 0;
      this.aimLagBehind = sd ? Math.max(0, -Math.sign(sd) * Math.atan2(_lagC.y, bl.dot(mapAim))) : 0;
    }
    // 목표 방향이 도는 속도: 손목 감쇠는 이 속도를 향한다 (멈추려는 게 아니라 목표를 따라가는 감쇠)
    const wAim = _v5.set(0, 0, 0);
    if (this.prevAim && this.lastDt > 0) {
      wAim.crossVectors(this.prevAim, aim).multiplyScalar(1 / this.lastDt);
      const wRaw = wAim.length(); // 측정용(동작 무관): 상한 전 목표 각속도 최고·상한에 걸린 횟수 (tools/sim 탐침이 읽는다)
      if (wRaw > (this.aimRateMax || 0)) this.aimRateMax = wRaw;
      if (this.aimOff) { this.aimOff = false; this.aimReactN = (this.aimReactN || 0) + 1; if (wRaw > (this.aimReactMax || 0)) this.aimReactMax = wRaw; } // 측정용: 재개 첫 스텝의 raw 목표 각속도
      if (wRaw > 25) { wAim.setLength(25); this.aimRateClamps = (this.aimRateClamps || 0) + 1; }
    }
    (this.prevAim || (this.prevAim = new THREE.Vector3())).copy(aim);
    this.aimDirW.copy(aim); // 빈손이 칼자루를 어디로 밀고 당길지 (offHand) — 서보 목표와 같은 방향(손목 hold 가지는 10/8 17:20 지움)(두 손 짝힘이 회전을 만든다)
    rot(sword, _q1);
    const blade = new THREE.Vector3(0, 1, 0).applyQuaternion(_q1);
    const axis = new THREE.Vector3().crossVectors(blade, aim);
    const sinA = axis.length();
    const angle = Math.atan2(sinA, blade.dot(aim));
    const torque = new THREE.Vector3();
    const oneHandR2p = !this.weaponCfg.twoHand; // 실험 길(서보 풀어주기·겨눔 앞세움)은 한손 무기·R2′ 범위 안에서만
    const leadK = ARM.servoLead > 0 && oneHandR2p ? 1 + ARM.servoLead : 1; // 실험(T2 길 (c)): 서보 목표 각을 (1 + servoLead) 배로 앞세움(스프링·제동 판단 모두). 1 = 오늘
    if (sinA > 1e-5) torque.copy(axis).multiplyScalar((this.weaponCfg.aimStiffness * angle) / sinA);
    if (leadK !== 1) torque.multiplyScalar(leadK);
    // 칼날(날 선 쪽)이 휘두르는 방향을 향하도록 비틀림 유지.
    // 칼이 거의 멈춰 있으면 칼 면이 몸 오른쪽을 보게 둔다.
    const flat = new THREE.Vector3(0, 0, 1).applyQuaternion(_q1);
    // 칼날 가운데쯤이 실제로 움직이는 방향 (손잡이 속도와 다르다: 칼은 손을 축으로 돈다)
    const bv = this.hitPointVel;
    const edgeDir = new THREE.Vector3(bv.x, bv.y, bv.z);
    // 플레이어 입력 미리 돌리기 (10/10 플레이어 칼 면 — docs/motion/player_edge_2026-10-10.md · 'goal' 늘 켬): 사람 손가락 칼(playerArm)만.
    //  거른 손 목표가 아직 따라갈 몫으로 겨눔이 곧 돌 빠르기를 칼날 70 % 지점 속도로 바꿔 날 방향에 더한다 — 칼이 실제로 빨라지기 전에 날이 먼저 그쪽을 본다
    if (bodyArm(this)) this.inputEdgeLead(edgeDir, blade); // 11/19 A5: AI 도 (같은 거름 aimFilter 뒤처짐 — 몸의 일)
    edgeDir.addScaledVector(blade, -edgeDir.dot(blade));
    const mv0 = 0.5, mv1 = 2.5; // 날을 세우기 시작하는 칼날 빠르기 (m/s)
    // 가만히 있을 때: 칼 면이 몸 오른쪽을 본다 / 움직일 때: 날이 움직이는 쪽을 향한다.
    // 속도에 따라 둘을 부드럽게 섞는다 (딱 잘라 바꾸면 경계 속도에서 칼이 매 순간 90°씩 비틀리며 떤다)
    const flatTarget = RIGHT_LOCAL.clone().applyQuaternion(this.yaw);
    flatTarget.addScaledVector(blade, -flatTarget.dot(blade));
    if (flatTarget.lengthSq() < 1e-4) flatTarget.copy(flat);
    flatTarget.normalize();
    if (flatTarget.dot(flat) < 0) flatTarget.negate();
    // 엎친 손 길 (JOINTS.wristPronate · wristGuardAim): 손목이 사람 범위 안이 되는 손 면을 골랐으면 쉬는 칼 면 = 그 손 면(쪽까지 — 손에 붙은 칼 면이라 뒤집지 않음)
    //  그동안은 움직이는 쪽 날 세우기를 섞지 않고 그 손 면 그대로(베는 토막은 wristGuardAim 이 이 길을 안 탐 — 날 세우기가 칼 면을 정함). 섞으면 엎친 손이
    //  움직일 때 풀려 손목이 거꾸로 꺾인다(AI 끼리 거꾸로 7.4 → 4.2 % · 탭 찌르기 · 자세 사이 옮김)
    let planeHold = false;
    if (this.wristPlaneOk) {
      const wp = _wpT.copy(this.wristPlaneW).addScaledVector(blade, -this.wristPlaneW.dot(blade));
      if (wp.lengthSq() > 1e-4) {
        flatTarget.copy(wp.normalize());
        planeHold = true;
      }
    }
    // 사람 관절 범위: 가까운 쪽 칼 면이 아래팔 돌림 범위(HUMAN.forearmRoll, 손목 밧줄) 밖이고 반대쪽은 안이면 반대쪽 날을 쓴다 (양날)
    const zf = _cr2.set(0, 0, 1).applyQuaternion(rot(forearm, _cq));
    rollSide(flatTarget, zf);
    const ev = edgeDir.length();
    if (v2 && this.corr?.win) {
      // 보정 v2 ① 날 맞춤 (창 안에서만, corr.js): 굴림 목표만 바꾼다. 판정(combat.js:179-181)이 쓸 상대 기준 속도 rel⊥ 로
      //  mfRel = b × rel⊥ 를 양날 규칙으로 mf 쪽에 부호 맞춘 뒤 방향끼리 섞는다(속도 벡터는 섞지 않는다: 반대여도 납작이 되지 않음).
      //  섞기 세기는 기존 smoothstep 0.5~2.5 m/s 를 max(|제 칼⊥|, |rel⊥|) 에 (여쭘 9). 이득 4 / 0.12·twistScale 그대로
      const rp = this.corr.relPerp;
      const moving = planeHold ? 0 : THREE.MathUtils.smoothstep(Math.max(ev, rp.length()), mv0, mv1);
      this.edgeMoving = moving; // 측정용 (joint_range 칼 면 계기가 맞는 순간 읽는다)
      if (moving > 0) {
        const mfRel = _cr1.crossVectors(blade, rp);
        const mf = edgeDir.crossVectors(blade, edgeDir);
        if (mf.lengthSq() < 1e-4) mf.copy(mfRel);
        if (mfRel.lengthSq() < 1e-4) mfRel.copy(mf);
        mf.normalize();
        mfRel.normalize();
        if (mf.dot(flat) < 0) mf.negate();
        rollSide(mf, zf);
        if (mfRel.dot(mf) < 0) mfRel.negate();
        mf.lerp(mfRel, sv).normalize();
        flatTarget.lerp(mf, moving);
        if (flatTarget.lengthSq() < 1e-4) flatTarget.copy(mf);
        flatTarget.normalize();
      }
      this.corr.rollTarget.copy(flatTarget);
    } else {
      const moving = planeHold ? 0 : THREE.MathUtils.smoothstep(ev, mv0, mv1);
      this.edgeMoving = moving; // 측정용 (joint_range 칼 면 계기가 맞는 순간 읽는다)
      if (moving > 0) {
        const mf = edgeDir.crossVectors(blade, edgeDir).normalize();
        if (mf.dot(flat) < 0) mf.negate();
        rollSide(mf, zf);
        flatTarget.lerp(mf, moving);
        if (flatTarget.lengthSq() < 1e-4) flatTarget.copy(mf);
        flatTarget.normalize();
      }
      if (v2 && this.corr) this.corr.rollTarget.copy(flatTarget);
    }
    if (tplan?.turn) {
      // 기술 길 덧칸 손 돌리기: 날 세우기가 고른 칼 면을 칼 축 둘레로 (칼 든 쪽 + = 엎침 — 곁눈 베기 '손을 뒤집어 뒷날로'). 날 세우기 판정 문턱(STRIKE.edgeAlign 0.6) 안에서
      //  칼 면을 아래팔 굴림 쪽으로 미리 돌려, 아래팔이 선 채 맞는 때 손목 치우침이 굽힘 몫으로 간다 (아래팔 굴림 한도는 손목 밧줄 HUMAN.forearmRoll 그대로)
      flatTarget.applyAxisAngle(blade, this.side * tplan.turn).normalize();
      if (v2 && this.corr) this.corr.rollTarget.copy(flatTarget);
    }
    // 막기 자리 몸꼴의 칼 면 (10/12 독일 왕관 — frames.js installCover 의 face, schools.js GERMAN_KRON): 덮개가 덧씌우기 칸을 쥔 동안 날 세우기 목표를 덮는 무게만큼
    //  그 쪽(왕관 = 칼 면이 상대 쪽, 날·코등이가 좌우)으로. 고르는 법은 위와 같다(가까운 칼 면 → 아래팔 돌림 범위). face 없는 덮개(중국 셋)·덮지 않는 때는 지나치기만 한다
    const cv = this.skill?._cover;
    if (cv?.own && cv.face && this.skill.thrustPose.w > 0) {
      const fw = _cvFace.set(cv.face[0], cv.face[1], this.side * cv.face[2]).applyQuaternion(this.yaw);
      fw.addScaledVector(blade, -fw.dot(blade));
      if (fw.lengthSq() > 1e-4) {
        fw.normalize();
        if (fw.dot(flat) < 0) fw.negate();
        rollSide(fw, zf);
        if (flatTarget.dot(fw) < 0) flatTarget.negate();
        flatTarget.lerp(fw, this.skill.thrustPose.w);
        if (flatTarget.lengthSq() < 1e-4) flatTarget.copy(fw);
        flatTarget.normalize();
        if (v2 && this.corr) this.corr.rollTarget.copy(flatTarget);
      }
    }
    // 쪼개 내려치기 (10/22 대검 마무리 — skill.cleavePose 의 tp.face, 몸 기준): 드는 때부터 칼 면이 내려치는 수직 면의 법선을 보게 덮는다 — 날이 그 면 안(칼이 돌아 내려갈 쪽)에 선다.
    //  칼이 그 면 안에서 돌아 내려오므로 내려치는 내내 날이 선 채다 (움직임만 따라 세우면 앞무게 칼은 날이 늦게 돌아 칼 면으로 맞았다 — 문서 §4). 고르는 법은 위 덮개와 같다.
    //  쪼개 내려치기 탭이 아니면 지나치기만 한다
    const ctp = this.skill.tap;
    if (ctp?.cleave && ctp.face && !ctp.abort && this.skill.thrustPose.w > 0) {
      const fw = _cvFace.set(ctp.face[0], ctp.face[1], ctp.face[2]).applyQuaternion(this.yaw);
      fw.addScaledVector(blade, -fw.dot(blade));
      if (fw.lengthSq() > 1e-4) {
        fw.normalize();
        if (fw.dot(flat) < 0) fw.negate();
        rollSide(fw, zf);
        if (flatTarget.dot(fw) < 0) flatTarget.negate();
        flatTarget.lerp(fw, this.skill.thrustPose.w);
        if (flatTarget.lengthSq() < 1e-4) flatTarget.copy(fw);
        flatTarget.normalize();
        if (v2 && this.corr) this.corr.rollTarget.copy(flatTarget);
      }
    }
    // 칼날 축(길쭉한 방향)으로 도는 회전은 관성이 아주 작아서, 큰 힘을 주면
    // 계산이 폭주해 칼이 팽이처럼 돈다. 그래서 비틀림은 아주 약하게 따로 다룬다.
    const w = angvel(sword, new THREE.Vector3());
    this.edgeLag = Math.acos(THREE.MathUtils.clamp(Math.abs(flat.dot(flatTarget)), 0, 1)); // 측정용: 칼 면 ↔ 굴림 목표 어긋남 (rad, 양날이라 0~π/2)
    (this.rollTgtW ??= new THREE.Vector3()).copy(flatTarget); // 굴림 목표 칼 면 법선 (세계 — 다음 스텝 팔꿈치 돌림이 아래팔 굴림 한도를 어림)
    this.rollTgtOk = true;
    const wTwist = blade.clone().multiplyScalar(w.dot(blade));
    const wSwing = w.clone().sub(wTwist);
    wAim.addScaledVector(blade, -wAim.dot(blade));
    // 손목(두 손)의 힘은 사람 수준으로 제한된다 → 칼을 순식간에 돌리지 못하고, 칼의 무게와 관성이 느껴진다
    const flowK = this.wristK ?? 1; // 유파 패시브 손목 힘 (이베리아 — config SCHOOL_PASSIVE · 없으면 1)
    let cap = this.weaponCfg.maxAimTorque * str * flowK;
    // 놓아주기: 칼이 목표를 향해 날아가는 동안엔 붙잡지 않는다(관성으로 간다). 남은 각도가 "멈출 수 있는 거리"
    //  (각속도² / (2 × 최대 제동 각가속도)) 안으로 들어오면 그때부터 제동한다. 한 번 제동을 시작하면 이어 간다.
    let damp = this.weaponCfg.aimDamping;
    if (sinA > 1e-5) {
      const toward = wSwing.dot(axis) / sinA; // 목표 쪽으로 도는 빠르기 (rad/s)
      const tgtSp = wAim.dot(axis) / sinA;
      if (this.wristBrake && (toward < 1 || angle > this.wristBrakeAng + 0.35)) this.wristBrake = false;
      if (!this.wristBrake && toward > 3 && toward > tgtSp && angle > 0.25) {
        const brakeAcc = (cap * this.weaponCfg.brakeEcc) / this.swordIhand;
        const stopAngle = (toward * toward) / (2 * brakeAcc);
        // 쓰러진 상대를 내려찍을 때는 늦게 세운다 (finish.js). 마무리 찌르기가 겨눔으로 칼을 옮기는 동안(skill.plungePose)은 치는 게 아니라 예전대로 세운다
        const tap = this.skill.tap;
        const fr = (this.finish.amt > 0 && aim.y < blade.y && !(tap?.down && !tap.go) ? 1 - FINISH.brakeRelief * this.finish.amt : 1) * (this.ibFlowOn ? 1 - IB_FLOW.brake : 1); // 이베리아 흐르는 긋기: 제동을 늦게 (IB_FLOW.brake — 10/28 0.8 · 확인표 2723)
        if (angle * leadK > stopAngle * this.weaponCfg.releaseMargin * fr) damp = this.weaponCfg.releaseDamping;
        else {
          this.wristBrake = true;
          this.wristBrakeAng = angle;
        }
      }
    }
    if (!this.stamina.guarding && this.stamina.speed > 0) damp *= this.stamina.motorSpeed;
    // 겨눔 쪽 감쇠는 한 스텝에 칼의 빠르기를 뒤집지 못하는 꼴로 (stableWrist — 어깨 manualMuscle 과 같은 까닭: 가벼운 칼 · 가벼운 방향에서 스텝마다 떨지 않게)
    rot(forearm, _q2);
    torque.add(this.stableWrist(blade, damp, _v4.set(1, 0, 0).applyQuaternion(_q2), wSwing.sub(wAim).multiplyScalar(-damp)));
    const placed = this.armsPlaced(); // 풍차 베기 감기 (10/29 20:0x 휘청 고침): 대본이 놓은 칼 — 겨눔 · 감쇠 · 날 비틀기 힘 없음 (칼 무게 버팀만 — 아래 _mG) · armsPlaced
    if (placed) torque.set(0, 0, 0);
    // 칼 무게도 같은 힘 안에서 버틴다 (칼끝이 처지지 않게)
    this.gravityTorque([sword], forearm, 0.13, _mG).multiplyScalar(-Math.min(1, !this.stamina.guarding ? str / this.stamina.power : str));
    const tempoGravity = !this.stamina.guarding && this.stamina.power < 1;
    if (!tempoGravity) torque.add(_mG);
    // 힘-속도 관계: 손목이 빨리 돌수록 힘이 빠진다 (근육 활성화 지연 30ms로 부드럽게)
    const fw = forearm.angvel();
    const tl = torque.length();
    const vAlong = tl > 1e-6 ? ((w.x - fw.x) * torque.x + (w.y - fw.y) * torque.y + (w.z - fw.z) * torque.z) / tl : 0;
    // 손목 각속도 한계는 힘(strength)의 제곱근에 비례한다 (감독 확정 V1, docs/characters.md "관절 각속도 한계를 힘에 묶는 실험"):
    //  힘이 세면 더 빠른 칼끝까지 힘이 실려 한 방이 실제로 세진다. 힘 1.0이면 예전과 같다 (기본 AI 회귀 동일)
    const h = hill(vAlong, this.weaponCfg.wristVmax * Math.sqrt(this.strength * fcArm) * (this.stamina.exhausted ? 1 : this.stamina.motorSpeed), 0.25, this.weaponCfg.brakeEcc);
    this.wristHill = (this.wristHill ?? h) + (h - (this.wristHill ?? h)) * Math.min(1, (this.lastDt || 1 / 120) / 0.03);
    cap *= this.wristHill;
    if (tl > cap) torque.setLength(cap);
    if (tempoGravity) {
      torque.add(_mG);
      const fullCap = this.weaponCfg.maxAimTorque * str * flowK / this.stamina.power;
      if (torque.length() > fullCap) torque.setLength(fullCap);
    }
    // 측정용 (테스트 도구가 읽는다)
    this.debug.aim.copy(aim);
    this.debug.wristTorque.copy(torque);
    this.debug.wristCap = cap;
    // 날 세우기(손목 비틀기). 칼날 축 관성이 매우 작아 안정 한계(≈5) 안에서 최대한 세게.
    // 이 축 관성이 롱소드보다 작은/큰 무기는 twistScale만큼 힘도 같이 줄이거나 늘려서
    // (관성이 작을수록 같은 힘에도 더 빨리 도니까) 안정성을 맞춘다.
    const tsE = this.twistScale;
    const twist = new THREE.Vector3().crossVectors(flat, flatTarget).projectOnVector(blade).multiplyScalar(4 * tsE);
    twist.addScaledVector(wTwist, -0.12 * tsE);
    if (!placed) torque.add(twist);
    // 사람 손목 한도: 위 합(겨눔 · 감쇠 · 무게 버팀 · 날 세우기)의 크기를 config ARM.wristLimit 에서 자른다 — 심판의 칼 관절 한도와 한 값 (확인표 18 · 노트 r37 §6)
    if (torque.length() > ARM.wristLimit) torque.setLength(ARM.wristLimit);
    sword.addTorque(vecArg(torque), true);
    // 손목 근육의 반작용은 아래팔로 간다. 단, 아래팔 길이 방향으로 비트는 몫은
    // 아래팔이 너무 가늘어(관성이 작아) 받으면 팽이처럼 돈다 → 팔뚝 뼈(요골·척골)가 그러듯
    // 팔을 따라 몸통으로 넘긴다. 전체 반작용의 합은 그대로다.
    rot(forearm, _q2);
    const fa = _v4.set(1, 0, 0).applyQuaternion(_q2);
    const along = torque.dot(fa);
    forearm.addTorque({ x: -(torque.x - fa.x * along), y: -(torque.y - fa.y * along), z: -(torque.z - fa.z * along) }, true);
    chest.addTorque({ x: -fa.x * along, y: -fa.y * along, z: -fa.z * along }, true);
  }

  /**
   * 플레이어 입력 미리 돌리기 (10/10 — docs/motion/player_edge_2026-10-10.md · 'goal' 판 늘 켬). 칼은 읽기만, out(날 방향 속도)에 더한다.
   *  거른 손 목표가 아직 따라갈 몫((aimRaw − aim) × 거르기 빠르기)의 패드 빠르기로 겨눔(guardDir)이 도는 각속도 × 칼날 70 % 반지름 = 곧 낼 칼날 속도, 무게 JOINTS.playerEdgeLead
   */
  inputEdgeLead(out, blade) {
    const sk = this.skill;
    let vx = 0, vy = 0;
    const fw = sk.filterW ?? 0;
    vx += (sk.aimRaw.x - sk.aim.x) * fw;
    vy += (sk.aimRaw.y - sk.aim.y) * fw;
    // 덧씌우기 자세(skill.thrustPose — 찌르기·손잡이 찍기·비기 길목 한 칼 등)가 칼끝 방향을 명령하는 동안은 패드 → guardDir 이 겨눔이 아니라 그 몫(1 − th.w)만 (10/11 v6 §19):
    //  길목 한 칼은 패드 손 목표가 빠르게 옮겨 가는데 칼끝 방향은 덧씌우기(th.dir)가 쥔다 — 패드 길로 읽은 '곧 돌 쪽'이 날 방향에 더해져 높이 겨눔(머리)에서 칼이 위로 솟았다
    //  (탐침 tools/sim/gilmok_pair_probe.mjs — 정리 6g 커밋 84c6a85d 에서 지움: 플레이어 +1.06 m 헛침 → 이 몫을 빼면 AI 와 같은 +0.2~0.3 m). AI 는 이 앞당김이 없다(playerArm 만). 지움 몫 = 지도 몸 돌림 호(arcO)와 같은 (1 − th.w)
    const kw = 1 - (sk.thrustPose?.w ?? 0);
    vx *= kw;
    vy *= kw;
    // 고유 동작 강화의 몸 돌림 (10/14 — skill.uniqBody.yawRate · 11/19 A7 부터 AI 도 · 없으면 그대로): 덧씌운 가슴 돌림이 바뀌는 빠르기(가슴 명령 cT 에 − 로 더함 → 위축 둘레 −yawRate)로
    //  칼날 70 % 지점이 곧 낼 속도를 날 방향에 더한다 — 손가락 몫(위)만 읽으면 몸이 더 도는 몫을 날이 늦게 따라간다 (탐침 unique_enhance_measure feel: 날 각 23.4 → 22.2°, 부호를 뒤집으면 더 나빠짐 — 문서 §7)
    const ub = sk.uniqBody;
    if (ub?.yawRate) {
      const w = -ub.yawRate;
      const p = this.bladePoint(0.7, _pe0);
      const c = this.bodies.chest.translation();
      out.x += w * (p.z - c.z) * JOINTS.playerEdgeLead;
      out.z += -w * (p.x - c.x) * JOINTS.playerEdgeLead;
    }
    if (Math.hypot(vx, vy) < 1e-3) return;
    const oneHand = !!this.guardPose?.oneHand;
    const h = 0.02;
    const a0 = _pe0.set(...guardDir(sk.aim.x, sk.aim.y, oneHand));
    const a1 = _pe1.set(...guardDir(sk.aim.x + vx * h, sk.aim.y + vy * h, oneHand));
    const wIn = _pe1.crossVectors(a0, a1).multiplyScalar(1 / h).applyQuaternion(this.yaw);
    out.addScaledVector(_pe0.crossVectors(wIn, blade), (this.weaponCfg.hiltLength + 0.7 * this.weaponCfg.bladeLength) * JOINTS.playerEdgeLead);
  }

  /**
   * 두 마디 팔 역운동학: 손(칼자루)이 target(월드)에 가도록 어깨·팔꿈치 목표 각도를 정한다.
   * 가슴 기준 좌표에서 계산하므로, 허리가 틀어져도 손은 목표를 향한다.
   */
  /** 비기를 실행하는 중인가 (경직 빼고) — 그동안 칼 팔 역운동학이 팔 끝까지 편다 (SECRET.secretReach, 10/12). 플레이어 = skill.sec · AI = ai.js 가 스텝마다 적는 secretActing · 발도·연환·휩쓸기 = iai */
  /**
   * 대본이 두 팔 · 칼을 스텝마다 놓는 중인가 (풍차 베기 감기 f.rdWind — iberian_redondo.js windStep · UNIQUE_ASSIST.rdSteady · 사장님 10/29 20:0x '처음 발동을 시작할 때 캐릭터가 크게 휘청거려 … 반드시 고쳐야'):
   *  놓인 팔 · 칼은 빠르기가 가슴 빠르기로 되돌려진다(secret_instant.js placeIai — 놓은 자리의 차로 두면 팔 · 칼 운동량이 몸을 밀어 넘어뜨림 · 기록 §2).
   *  그런데 관절 근육(driveJoints)은 목표가 도는 빠르기(감는 길 · 팔꿈치 돌림)를, 손목(driveSword)은 겨눔이 도는 빠르기 · 날 비틀기를 따라가려고 힘을 내 —
   *  그 힘에 팔 · 칼이 얻은 빠르기는 다음 스텝 놓기에 지워지고 반작용만 가슴에 남는다(감는 칼을 따라 도는 헛힘 → 몸이 원을 그리며 흔들리고 걸으면 발 밖으로 벗어남 · 기록 §8).
   *  빈손(offHand)도 겨눔(aimDirW) 쪽으로 빈팔 목표를 다시 풀어 놓인 빈팔과 어긋난 근육 힘(어긋남 최대 80° 넘음 — 손이 원을 그리는 고리)을 냈다.
   *  손목 교정(wristGuardAim)도 이 몸의 겨눔을 놓인 칼에서 최대 20° 비켜 겨눔 힘(aimStiffness)이 칼을 놓인 자리에서 끌어냈다(안 A 고리 — 칼이 뒤로 누운 자리에서 몸이 뒤로 21° 젖혀짐).
   *  켠 동안: 두 팔 관절 목표 빠르기 0 · 손목 겨눔 · 감쇠 · 날 비틀기 힘 없음(칼 무게 버팀만) · 빈팔 목표 = 놓인 칼자루 끝 (자리 · 빈손 쥠 · 몸 · 다리 그대로)
   */
  armsPlaced() {
    return !!this.rdWind || (!!this.ibLink && !this.ibLink.bridge); // 11/14 이어 돌리기 원 판 (iberian_link.js — 감기와 같은 놓기) · 11/15 넘기기 판은 서보가 몲(놓지 않음)
  }

  secretReaching() {
    const sec = this.skill?.sec;
    return !!this.iai || !!(sec && sec.stage !== 'stiff') || !!this.secretActing;
  }

  /** 탭 찌르기를 찌르는 중인가 (겨눔 · 뻗음 · 머묾 — 쓰러진 상대 내려찍기 · 쪼개기 · 그만둔 찌르기 빼고). 그 skill.tap 또는 null (JOINTS.swivelThrust 끄면 늘 null) */
  thrustingTap() {
    const tp = this.skill?.tap;
    if (!JOINTS.swivelThrust || !tp || tp.down || tp.cleave || tp.abort || !tp.K) return null;
    return tp.t < tp.K.aim + tp.K.extend + tp.K.hold ? tp : null;
  }

  /**
   * 탭 찌르기 당김이 팔이 할 수 있는 곳 안에 드는 가장 깊은 몫 (m · r28 A — physics-2 가지의 docs/strike/physics2_notes/r28_thrust.md): 손 목표 h0(몸 yaw 틀 · 가슴 기준 — skill.updateThrust 의 손)에서
   *  칼 선 dir 반대로 depth 까지 당기는 길을 armIK 와 같은 풀이(어깨 ARM.shoulder · 팔 길이 · 닿는 한 ikReach · 기본 팔꿈치 IK_POLE)로 DRAW_FIT_DX 마다 풀어 (팔 풀이 · 돌림 재기는 armIK · armTwistOk 와 같은 함수 ikPoleDir · ikAlpha · ikUpper · ikElbowY · armTwistRad — 한쪽만 바뀌지 않게),
   *  명령 위팔 돌림이 범위 끝 띠(JOINTS.twist ± zone — anatSoft 되돌림 스프링이 걸지 않는 곳) 안에 머무는 데까지만. 처음부터 밖이면 0 (더 당기지 않음).
   *  까닭 (r28 trace_whip): 레이피어 쟁기 탭의 0.3 m 당김 자리는 어깨에서 본 방향이 팔꿈치 극(IK_POLE) 축과 거의 겹쳐(sin 0.08 → 0.02) 기본 팔꿈치 방향이 정해지지 않고,
   *  명령 위팔 돌림이 83 → 107 → 180° 로 뒤집혀 위팔이 돌고 칼끝이 옆으로 1.3 m 휘둘린 뒤 뻗을 때 되돌아왔다. 탭마다 한 번 (지금 가슴 틀) · 남기는 상태 없음
   */
  drawFit(h0, dir, depth) {
    if (!(depth > 0)) return 0;
    const Rc = rot(this.bodies.chest, _df0).invert().multiply(this.yaw); // 몸 yaw 틀 → 가슴 틀 (driveSword 손 목표 → armIK 와 같은 두 돌림)
    const S = _df2.set(ARM.shoulder[0], ARM.shoulder[1], this.side * ARM.shoulder[2]);
    const a = ARM.upper, b = ARM.fore, dMax = ikReach(a, b, bodyArm(this));
    const lo = (JOINTS.twist[0] + JOINTS.zone) * HD, hi = (JOINTS.twist[1] - JOINTS.zone) * HD;
    const n = Math.ceil(depth / DRAW_FIT_DX);
    let fit = 0;
    for (let k = 0; k <= n; k++) {
      const e = (depth * k) / n;
      const D = _df3.set(h0[0] - dir.x * e, h0[1] - dir.y * e, h0[2] - dir.z * e).applyQuaternion(Rc).sub(S);
      const d = THREE.MathUtils.clamp(D.length(), IK_DMIN, dMax);
      const Dn = D.normalize();
      const u = ikUpper(Dn, ikPoleDir(Dn, this.side, _df4), ikAlpha(a, b, d), _df5); // 위팔 (armIK 의 돌림 0 — 같은 함수)
      if (!(u.y > 0.5)) { // 들림 120° 위는 돌림 기준이 방위에 따라 크게 돎 — armTwistOk 와 같은 문턱으로 재지 않음
        const y = ikElbowY(u, Dn, d, a, _df6);
        if (y.lengthSq() > 1e-9) {
          const z = _df7.crossVectors(u, y.normalize()).normalize(); // 팔꿈치 경첩 축 (armIK zA)
          const tw = armTwistRad(u, z, this.side); // armTwistOk 와 같은 함수
          if (tw < lo || tw > hi) break;
        }
      }
      fit = e;
    }
    return fit;
  }

  armIK(target, alignDir = null) {
    const J = this.jointByName;
    const chest = this.bodies.chest;
    rot(chest, _q1);
    const c = chest.translation();
    const T = _ik1.set(target.x - c.x, target.y - c.y, target.z - c.z).applyQuaternion(_q2.copy(_q1).invert());
    const S = _ik2.set(ARM.shoulder[0], ARM.shoulder[1], this.side * ARM.shoulder[2]); // 어깨 (가슴 기준)
    const a = ARM.upper; // 위팔
    const b = ARM.fore; // 아래팔 + 손목까지
    const D = T.sub(S);
    const Dl = D.length();
    // 끔 = 위팔 + 아래팔 − 여유 (JOINTS reach ⓒ 면 팔 길이 × reachFrac — 팔이 늘 살짝 굽은 채로 뻗는다).
    //  비기 실행 동안(secretReaching — 경직 빼고, SECRET.secretReach)은 위팔 + 아래팔 그대로: 팔꿈치가 곧게(0°)까지 펴진다 (평소 여유 0.005 m 는 팔꿈치 15° · 플레이어 × 0.975 는 26°) — 사장님 10/12 03:0x
    const dMax = this.secretReaching() ? a + b : ikReach(a, b, bodyArm(this));
    this.armFull = Dl >= dMax; // 팔이 다 펴짐 = 목표가 팔 길이 밖 (근접 밀치기 누르기 끝을 읽는다)
    const d = THREE.MathUtils.clamp(Dl, IK_DMIN, dMax);
    const Dn = D.normalize();
    // 팔꿈치는 아래·뒤·바깥쪽을 향한다
    const pDir = ikPoleDir(Dn, this.side, _ik3);
    const alpha = ikAlpha(a, b, d);
    // 팔꿈치 돌림 (기본 켬 — 사장님 10/24 17:2x): 손목이 새끼 쪽으로 꺾이면 팔꿈치를 돌려 세움 — 아래 elbowSwivel. 돌림 각(swivelTh)은 스텝마다 이어서 (JOINTS.swivelTau 로 따라감)
    if (alignDir) {
      // 아래팔을 칼 줄에 맞춤 (운동학 칼끝 돌려 빼기 — secret_instant.js iaiSolve · 10/28): 팔꿈치를 칼이 손 줄(어깨 → 손)에서 비킨 쪽의 반대로 두면 아래팔이 칼 쪽으로 눕는다 —
      //  다만 팔꿈치는 어깨 → 손 줄 위로 들지 않게(가슴 틀 위 몫 ≤ 0 — 머리 곁으로 꺾여 든 팔꿈치 막음 · wrist_audit §10) 그 끝(옆으로 벌린 팔꿈치)까지. 새 수 없음
      const dW = _ik8.copy(alignDir).applyQuaternion(_q2);
      const pd = dW.addScaledVector(Dn, -dW.dot(Dn)).negate();
      if (pd.lengthSq() > 1e-8) {
        pd.normalize();
        const up = _ik9.set(0, 1, 0).addScaledVector(Dn, -Dn.y);
        if (up.lengthSq() > 1e-8 && pd.dot(up.normalize()) > 0) {
          pd.addScaledVector(up, -pd.dot(up));
          if (pd.lengthSq() < 1e-8) pd.copy(pDir).addScaledVector(up, -pDir.dot(up));
        }
        if (pd.lengthSq() > 1e-8) pDir.copy(pd.normalize());
      }
    } else if (JOINTS.elbowSwivel && this.armed && this.aimDirW) {
      const tau = JOINTS.swivelTau;
      const dt = this.lastDt || 1 / 120;
      let k = tau > 0 ? 1 - Math.exp(-dt / tau) : 1;
      const th = this.thrustingTap();
      if (th) k = th.t < th.K.aim ? Math.min(1, dt / Math.max(dt, th.K.aim - th.t)) : 1; // 찌르는 돌림까지 겨누는 동안(K.aim) 고르게 · 뻗는 동안은 곧장
      _swAligned = false;
      // 사람 팔 범위 (JOINTS.swivelHuman): 한손 무기만 (보통 길 · 찌르는 맞춤 길 둘 다). 두손 무기는 빈손이 칼자루 끝을 쥐어 팔이 덜 돌고, 황소처럼 두 손이 머리 곁 칼자루를 쥔
      //  자세는 칼 팔꿈치가 드는 꼴이 제 자세라 그대로 — 두손에도 켜면 롱소드 황소 탭 찌름이 무너짐(맞춤 길까지 0/5 · 보통 길만 켜도 서 있는 상대 2 → 0/3 · 기록 wrist_audit §10).
      //  굴림 목표 = 지난 스텝 driveSword 칼 면 목표(가슴 틀)
      // 두 팔 엇갈림 막기 ① (SKILL.armClear — 위 armGap 머리말): 두손 칼 두 팔(지금 몸)이 near m 안으로 붙으면 hold 초 동안 — 그동안만 칼 팔꿈치 돌림을 사람 팔 범위로 · 빈팔을 뚫는 돌림은 안 고름.
      //  두손 칼 팔꿈치 돌림이 사람 범위 밖으로(팔꿈치를 가슴 앞 가운데 · 어깨 위로) 돌아 빈 아래팔과 엇갈린 것이 두 팔 엇갈림의 큰 몫 (docs/strike/arm_real_2026-11-12.md §4).
      //  두 팔이 떨어져 있으면 전 판 그대로(팔꿈치 돌림 · 탭 찌르기 · 고유 공격 길이 안 바뀜)
      const clrOn = !!this._clrOn && !!this._ikMain; // driveSword 가 이 스텝 armIK 앞에서 정하고 그 부름에만 (armClearNear) — 다른 곳의 armIK(길을 짤 때 시험 셈 secret_instant armTurnAt · 발도 iaiSolve · 싱지르)는 전 판 그대로
      // 두손 칼은 빈팔 닿는 곳으로 옮긴 스텝(twoHandReach) · 두 팔이 붙은 동안(clrOn)만 사람 팔 범위
      const human = !!JOINTS.swivelHuman && (!this.weaponCfg.twoHand || !!this.thReach || clrOn);
      const nF = human && this.rollTgtOk ? _ik9.copy(this.rollTgtW).applyQuaternion(_q2) : null;
      // 두 팔 엇갈림 막기 ① (SKILL.armClear — 위 armGap 머리말): 두손 칼 — 빈팔(지금 몸)을 뚫는 돌림은 고르지 않음. 한손 칼은 빈손이 비킴(② — 칼 팔은 그대로). 끄면 null (전 판 그대로)
      const cx = clrOn ? ((_acX.gap = SKILL.armClear.gap), _acX) : null;
      this.swivelTh = elbowSwivel(pDir, Dn, S, d, alpha, _ik8.copy(this.aimRawW ?? this.aimDirW).applyQuaternion(_q2), a, tau > 0 ? this.swivelTh || 0 : 0, k, th ? (th.swAlign ? 2 : 1) : 0, this.side, human, nF, !JOINTS.cutPronate || pronateRest(this), cx, !!this.shoulderRopes?.length);
      if (th && _swAligned) th.swAlign = true; // 한 번 맞추기 시작하면 이 찌르기 끝까지 (뻗어 한도 안이 되어도 0 으로 튀지 않게)
    } else this.swivelTh = 0;
    const u = ikUpper(Dn, pDir, alpha, _ik4); // 위팔 방향
    const flex = Math.PI - Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
    // 위팔 몸체 좌표축: x = 위팔 방향(어깨→팔꿈치), y = 아래팔이 접히는 쪽, z = x × y (팔꿈치 경첩 축)
    const xA = _ik5.copy(u);
    const yA = ikElbowY(u, Dn, d, a, _ik6); // 팔꿈치 → 손을 위팔에 수직으로
    if (yA.lengthSq() < 1e-6) yA.set(0, 1, 0).addScaledVector(u, -u.y);
    yA.normalize();
    const zA = _ik7.crossVectors(xA, yA).normalize();
    _ikM.makeBasis(xA, yA, zA);
    J.uarmS.target.setFromRotationMatrix(_ikM);
    J.farmS.target.setFromAxisAngle(Z_AXIS, flex);
    // 두 팔 엇갈림 막기 ② 가 읽는 칼 팔 IK 자세 (가슴 틀 — 어깨 · 팔꿈치 · 손목). driveSword 가 이 스텝 것으로 옮김(_swGeo) — 다른 곳에서 부른 armIK 는 안 옮김
    if (this._ikMain) {
      const g = (this._ikGeo ||= { S: new THREE.Vector3(), E: new THREE.Vector3(), W: new THREE.Vector3() });
      g.S.copy(S);
      g.E.copy(S).addScaledVector(u, a);
      g.W.copy(S).addScaledVector(Dn, d);
    }
  }

  /**
   * 두 손 잡기: 빈손이 칼자루 끝(폼멜 바로 위)을 잡는다. 롱소드는 두 손 칼이다.
   *  - 빈팔은 역운동학으로 그 점을 향해 뻗고(근육 목표),
   *  - 손과 칼자루 사이는 부드러운 스프링으로 잇는다(같은 크기 반대 방향 힘). 딱딱한 관절로 고리를 만들면
   *    물리 엔진이 떨기 쉬워서 스프링을 쓴다. 두 손이 함께 칼을 받치고 휘두른다.
   *  - 빈팔을 크게 다치거나, 쓰러지거나, 칼을 놓치면 손을 놓는다.
   */
  offHand() {
    // 앞무게 두손 칼 한 손 발도 뒤 다시 쥐기 (11/13 사장님 결정 '한손으로' — SECRET.iaiOneHeavy · iaiRegrip · secret_instant.js startRegrip): 빈손 목표를 칼집 손 자리 → 칼자루 끝으로
    //  SECRET.iaiRegrip 초 동안 smoothstep 몫(rgK)으로 옮기고 쥐는 끈 힘도 그 몫으로 들임 — 곧장 쥐면 빈손 목표가 한 스텝에 0.4 ~ 0.5 m 튐. 시계는 쥐든 말든 흐름(넘어지면 그대로 끝남)
    let rgK = 1;
    if (this.iaiRegripT > 0) {
      this.iaiRegripT = Math.max(0, this.iaiRegripT - (this.lastDt || 1 / 120));
      const x = 1 - this.iaiRegripT / Math.max(1e-6, this.iaiRegripDur || 1);
      rgK = x * x * (3 - 2 * x);
    }
    // 발도 대기 왼손 칼집 입 (11/14 사장님 '원전과 다른 셋 이어서 맞춰' ① — SECRET.iaiSayaReady · secret_instant.js iaiReadyPose 가 몫 iaiSayaReadyW 를 둠):
    //  대기 무게만큼 왼손이 칼자루 끝을 놓고 칼집 입(코등이에서 칼날 쪽 SECRET.iaiSayaKoi m — 칼집째 칼을 쥠)을 쥠 (아래 koiOn — 쥐는 자리 · 곡선 · 끈 힘).
    //  대기가 풀리면(칼을 쥠 · 공격 · 막기) 몫이 대기 무게를 따라 줄며 칼자루로 돌아옴 — 한 스텝에 0 이 되는 사람(칼을 쥠)은 SECRET.iaiRegrip 초에 걸쳐(한 스텝에 튀지 않게) · 발도 · 굳음 · 풀기 동안은 0 (발도 길이 왼손을 가짐)
    let syK = 0;
    {
      const busy = !!this.iai || this.iaiHoldT > 0 || this.iaiFade > 0 || !!this.iaiOneHold; // 낸 스텝(iaiReq — 아직 발도 전)은 대기 몫을 그대로 줄여 감 (startIai 가 대기에서 낸 발도인지 읽음)
      const t = busy ? 0 : this.iaiSayaReadyW ?? 0;
      const s0 = busy ? 0 : this.iaiSayaW ?? 0;
      const RT = SECRET.iaiRegrip > 0 ? SECRET.iaiRegrip : 0;
      // 대기 무게가 고르게 줄면(AI 대기 풀림 0.12 s · 사람 웅크림 풀림) 그 무게를 그대로 따르고 · 한 스텝에 0 이 되면(사람이 칼을 쥠) RT 초에 걸쳐 줄임 (새 수 없음)
      const sw = t >= s0 || t > 0 ? t : RT > 0 ? Math.max(0, s0 - (this.lastDt || 1 / 120) / RT) : 0;
      this.iaiSayaW = sw;
      syK = sw * sw * (3 - 2 * sw);
    }
    const want =
      this.armed &&
      this.weaponCfg.twoHand && // 한손무기는 빈손이 칼자루를 잡지 않는다 (applyPose의 기본 손 자세를 그대로 쓴다)
      (this.state === 'stand' || this.state === 'kneel' || this.state === 'getup') &&
      this.muscle > 0.3 &&
      this.limbs.armO > 0.3 &&
      !(this.iai?.oneHand || this.iaiOneHold) && // 고노센 한 손 발도 동안(10/12 08:2x — 경직 붙잡기·풀기까지)은 빈손이 칼자루를 놓는다 (10/12 03:2x — 발도가 끝나면 다시 쥔다)
      GRIP.on;
    this.gripping = false;
    if (!want) return;
    const along0 = this.weaponCfg.gripAlong;
    // 발도 대기 칼집 입 (위 syK — 11/14 ①): 쥐는 자리를 칼자루 끝 → 칼집 입(칼 축 코등이 + SECRET.iaiSayaKoi — 칼집에 든 칼을 칼집 입째 쥠)으로 옮김 —
    //  몫 0.5 까지 칼자루 끝을 놓고(끈 힘 1 → 0) · 0.5 부터 칼집 입을 쥠(0 → 1) · 그 사이 손은 칼 아래로 돌아 칼 든 손을 비킴(아래 곡선)
    const koiOn = syK > 0;
    // 11/14 납도 (SECRET.iaiSheathe — iai_obi.js notoPlan): ③ 칼끝이 들어가는 동안 쥐는 칼집 입 = 칼 위 칼집 입 자리(칼끝 → 칼날 시작) · ① ② 는 아래 K 를 칼집 입으로(칼은 쥐지 않음 — 몫 0.45)
    const notoAlong = this.noto?.w > 0 && this.noto.phase >= 2 ? this.noto.ym : null;
    // 납도 동안 왼손 (몫 = 납도 왼손 몫 iaiSayaW — iai_obi.js notoPlan left): 목표는 0.45 에 칼집 입 K 까지 다 · ① ② (칼끝이 아직 칼집 밖)는 칼을 쥐지 않음(칼집만) ·
    //  ③ 칼끝이 들면 칼 위 칼집 입 자리(ym)를 쥐는 끈 힘이 몫 0.45 → 1 에 0 → 1 (두 손으로 밀어 넣음) · 납도가 도중에 끊기면 목표 몫을 iaiRegrip 초에 보통 몫으로 (한 스텝에 튀지 않게)
    const nOn = koiOn && this.noto?.w > 0; // 선 채 · 웅크린 대기 같음 (11/14 '허공에 붕 떠보이는데' 뒤 칼집이 허리띠 곁이라 웅크림에도 칼끝이 서지 않음)
    const nGrip = nOn ? (this.noto.phase >= 2 ? THREE.MathUtils.clamp((this.iaiSayaW - 0.45) / 0.55, 0, 1) : 0) : null;
    let uAim = syK;
    if (nOn) uAim = this.notoAimU = THREE.MathUtils.smoothstep(this.iaiSayaW, 0, 0.45);
    else if (this.notoAimU > syK && koiOn) uAim = this.notoAimU = Math.max(syK, this.notoAimU - (this.lastDt || 1 / 120) / (SECRET.iaiRegrip > 0 ? SECRET.iaiRegrip : 0.2));
    else this.notoAimU = 0;
    const alongK = (notoAlong ?? this.weaponCfg.hiltLength) + (SECRET.iaiSayaKoi ?? 0.05);
    const along = koiOn && (nOn ? this.noto.phase >= 2 : syK >= 0.5) ? alongK : along0;
    const sword = this.sword;
    rot(sword, _q1);
    const st = sword.translation();
    const pommel = _gp.set(0, along, 0).applyQuaternion(_q1).add(_v7.set(st.x, st.y, st.z));
    // 빈손은 칼자루가 "있어야 할 곳"(칼끝이 향해야 할 방향 기준)을 향해 뻗는다 → 두 손이 칼자루를 밀고 당겨
    //  (손 사이 지렛대) 칼을 돌린다. 손목 힘이 사람 수준이라도 칼끝이 흔들리지 않는 이유
    const gripAim = _gw.copy(this.aimDirW).multiplyScalar(along).add(_v7.set(st.x, st.y, st.z));
    if (koiOn) {
      // 칼자루 끝 겨눔 자리 A(보통 두 손 쥠 목표) → 지금 칼집 입 K(칼 축 위 — 칼집에 든 칼을 칼집째 쥠: 겨눔이 아니라 지금 칼을 따름) 를 2 차 곡선으로 —
      //  가운데 점 = 둘의 가운데 + 칼 축에 곧은 아래 × SECRET.iaiSayaKoiAround (곡선은 그 반만큼 칼 든 손을 비킴) · 몫 1 = K
      //  (대기가 풀리는 순간 사람 칼 겨눔이 한 스텝에 바뀌어도 A 의 몫이 0 에서 시작해 빈손 목표가 튀지 않음)
      const K = _gk2.set(0, alongK, 0).applyQuaternion(_q1).add(_v7.set(st.x, st.y, st.z));
      if (notoKoiW(this, _gkN)) K.copy(_gkN); // 납도: 왼손은 칼자루 끝을 놓고 납도 길의 칼집 입으로 (앞 몫 — 쥐는 끈 힘은 몫 0.5 에서 0 · 뒤 몫 — 칼 위 칼집 입 자리를 쥐고 이끎 · 끝에 칼 위 자리로)
      if (uAim >= 1) gripAim.copy(K);
      else {
        const A = _gk.copy(this.aimDirW).multiplyScalar(along0).add(_v7.set(st.x, st.y, st.z));
        const ax = _gc.set(0, 1, 0).applyQuaternion(_q1);
        const n = _gk3.set(0, -1, 0).addScaledVector(ax, ax.y);
        if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
        const C = n.normalize().multiplyScalar(SECRET.iaiSayaKoiAround ?? 0.16).add(_gv.copy(A).add(K).multiplyScalar(0.5));
        const u = uAim;
        gripAim.copy(A).multiplyScalar((1 - u) * (1 - u)).addScaledVector(C, 2 * u * (1 - u)).addScaledVector(K, u * u);
      }
    }
    // 납도 동안 빈손 목표는 한 스텝에 3.5 cm 까지 (칼집 입이 물리 칼을 따라 빨리 옮는 몇 스텝 — 긴 칼 — 손 목표가 튀지 않게 · 칼집 그림은 그대로)
    if (nOn && this._notoAim) {
      const d = gripAim.distanceTo(this._notoAim);
      if (d > 0.035) gripAim.lerpVectors(this._notoAim, gripAim, 0.035 / d);
    }
    if (nOn) (this._notoAim ??= new THREE.Vector3()).copy(gripAim);
    else if (this._notoAim) this._notoAim = null;
    // 두 팔 엇갈림 막기 — 빈손 비킴 (SKILL.armClear.grip — gripClear 머리말): 두 팔이 붙은 동안(① 켜짐) 지금 몸 겉 틈이 gap 안이면
    if (this._clrOn && !this.armsPlaced() && SKILL.armClear.grip > 0 && this.armClrGap < SKILL.armClear.gap) gripClear(this, gripAim, SKILL.armClear.grip);
    if (rgK < 1) {
      // 다시 쥐기 (위 rgK): 칼집 손 자리(한 손 발도 동안 빈손 목표와 같은 점) → 칼자루 끝
      //  11/14 ③ (SECRET.iaiSayaModoshi — startRegrip iaiRegripVia): 원전 鞘戻し — 칼집 입을 배꼽 앞(SECRET.iaiSayaMouth · 골반 틀)으로 돌려 놓고 칼자루로:
      //  그 점을 몫 0.5 에 지나는 2 차 곡선(가운데 점 C = 2V − (A + B) / 2) — 점에서 멈추지 않고 지나감
      if (this.iaiRegripVia && SECRET.iaiSayaMouth) {
        const A = regripFrom(this, _gr);
        const V = sayaMouthW(this, _gv);
        const C = _gc.copy(V).multiplyScalar(2).addScaledVector(A, -0.5).addScaledVector(gripAim, -0.5);
        const u = rgK;
        gripAim.multiplyScalar(u * u).addScaledVector(C, 2 * u * (1 - u)).addScaledVector(A, (1 - u) * (1 - u));
        // 앞 반(왼 허리 → 鞘戻し 점 — 칼집을 쥔 손이 칼집 입을 배꼽 앞으로 돌려 놓는 몫)은 빈팔을 그 길에 놓음(두 손 발도 빈팔 · 鞘引き 와 같은 놓기 — 근육 뒤처짐으로 점을 질러가지 않게) ·
        //  뒤 반(→ 칼자루)은 근육 그대로(쥐는 끈 힘이 같은 몫으로 들어옴)
        if (u <= 0.5 && this.limbs.armO > 0.3 && (this.state === 'stand' || this.state === 'kneel' || this.state === 'getup')) {
          this.offArmIK(gripAim);
          placeOffArm(this);
        }
      } else gripAim.lerpVectors(regripFrom(this, _gr), gripAim, rgK);
    } else this.iaiRegripVia = false;
    this.offArmIK(this.armsPlaced() ? pommel : gripAim); // 대본이 놓은 칼(풍차 베기 감기 — armsPlaced)은 놓인 칼자루 끝으로 (놓은 빈팔과 같은 풀이 — 겨눔 쪽 gripAim 으로 풀면 놓인 팔과 어긋난 근육 힘이 가슴에 남음 · 10/29 20:0x)
    // 빈손 위치 (아래팔 끝)
    const fo = this.bodies.farmO;
    rot(fo, _q2);
    const ft = fo.translation();
    const hand = _gh.set(0, -0.135, 0).applyQuaternion(_q2).add(_v7.set(ft.x, ft.y, ft.z));
    const dist = hand.distanceTo(pommel);
    if (dist > GRIP.reach || nGrip === 0) return; // 아직 손이 멀면 뻗기만 한다 (납도 ① ② — 칼집만 쥠)
    this.gripping = true;
    // 스프링: 멀수록 약하게 시작해 손이 닿으면 단단히 쥔다
    const grab = THREE.MathUtils.clamp((GRIP.reach - dist) / (GRIP.reach * 0.5), 0, 1) * Math.min(1, this.muscle) * (0.5 + 0.5 * this.limbs.armO) * rgK * (nGrip != null ? nGrip : koiOn ? Math.abs(1 - 2 * syK) : 1); // rgK: 다시 쥐는 동안 끈 힘도 같은 몫으로 (끝나면 1 — 그대로) · koiOn: 칼자루 끝을 놓고 칼집 입을 쥐는 동안 (11/14 — 대기 아니면 그대로)
    const vp = sword.velocityAtPoint(pommel);
    const vh = fo.velocityAtPoint(hand);
    const F = _gf.set(pommel.x - hand.x, pommel.y - hand.y, pommel.z - hand.z).multiplyScalar(GRIP.k);
    F.x += (vp.x - vh.x) * GRIP.d;
    F.y += (vp.y - vh.y) * GRIP.d;
    F.z += (vp.z - vh.z) * GRIP.d;
    F.multiplyScalar(grab);
    if (F.length() > GRIP.maxForce) F.setLength(GRIP.maxForce);
    fo.addForceAtPoint(vecArg(F), vecArg(hand), true);
    sword.addForceAtPoint({ x: -F.x, y: -F.y, z: -F.z }, vecArg(pommel), true);
  }

  /** 빈팔 역운동학 (팔이 아래로 늘어진 몸체 기준: 뼈 방향 −y, 팔꿈치는 앞(+x)으로 접힌다) */
  offArmIK(target) {
    const J = this.jointByName;
    const chest = this.bodies.chest;
    rot(chest, _q1);
    const c = chest.translation();
    const T = _ik1.set(target.x - c.x, target.y - c.y, target.z - c.z).applyQuaternion(_q2.copy(_q1).invert());
    const S = _ik2.set(0, 0.1, -this.side * 0.2); // 빈손 쪽 어깨 (가슴 기준)
    const a = 0.3;
    const b = 0.275;
    const D = T.sub(S);
    const d = THREE.MathUtils.clamp(D.length(), 0.08, a + b - 0.005);
    const Dn = D.normalize();
    const pole = _ik3.set(-0.25, -1, -this.side * 0.5).normalize(); // 팔꿈치는 아래·뒤·바깥
    const pDir = pole.addScaledVector(Dn, -pole.dot(Dn));
    if (pDir.lengthSq() < 1e-6) pDir.set(0, -1, 0);
    pDir.normalize();
    const alpha = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const u = _ik4.copy(Dn).multiplyScalar(Math.cos(alpha)).addScaledVector(pDir, Math.sin(alpha));
    const flex = Math.PI - Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
    // 몸체 축: y = −(위팔 방향), x = 아래팔이 접히는 쪽, z = x × y
    const fore = _ik6.copy(Dn).multiplyScalar(d).sub(_ik7.copy(u).multiplyScalar(a));
    const xA = _ik5.copy(fore).addScaledVector(u, -fore.dot(u));
    if (xA.lengthSq() < 1e-6) xA.set(1, 0, 0).addScaledVector(u, -u.x);
    xA.normalize();
    const yA = _ik6.copy(u).negate();
    const zA = _ik7.crossVectors(xA, yA).normalize();
    _ikM.makeBasis(xA, yA, zA);
    J.uarmO.target.setFromRotationMatrix(_ikM);
    J.farmO.target.setFromAxisAngle(Z_AXIS, flex);
  }

  /**
   * 유파 빈팔 (10/10 고증 — schools.js offArm): 빈손을 가슴 몸체 기준 자리 [앞, 위, 바깥]로 보낸다(offArmIK).
   *  런지 자세(secret_instant.js stanceTick 의 _stance 무게) 동안 guard → lunge 로 옮긴다. 다친 팔은 오늘처럼 그만큼 늘어진다
   */
  offArmSchool(OA, armO) {
    const J = this.jointByName;
    const st = this._stance;
    const w = st?.key === 'lunge' && OA.lunge ? st.w : 0;
    const g = OA.guard, l = OA.lunge ?? g;
    const P = _oaP.set(g[0] + (l[0] - g[0]) * w, g[1] + (l[1] - g[1]) * w, -this.side * (g[2] + (l[2] - g[2]) * w));
    // 두 팔 엇갈림 막기 ② (SKILL.armClear — armGap 머리말): 칼 팔(지난 스텝 IK 자세)이 빈팔 자리를 지나면 빈손을 비킨다 — 가장 짧게 (아래 · 아래 뒤 · 뒤 · 위 · 바깥 차례 · yield m 까지).
    //  비킴은 칼 팔꿈치 돌림과 같은 빠르기로 따라감(JOINTS.swivelTau). 끄면 그대로(전 판)
    if (armClearOn(this) && this._swGeoOk) {
      const want = offYieldWant(this._swGeo, P, this.side, SKILL.armClear, _oaY);
      const y = (this._offYield ||= new THREE.Vector3());
      const tau = JOINTS.swivelTau;
      y.lerp(want, tau > 0 ? 1 - Math.exp(-(this.lastDt || 1 / 120) / tau) : 1);
      //  여는 쪽은 곧장: 따라간 옮김이 틈 gap 을 못 열고 바란 옮김은 열면 바란 옮김으로 (돌아오는 쪽만 swivelTau). 칼 팔이 빈팔 쪽으로 0.26 m/s 로 다가오면
      //  swivelTau 0.2 초 따라감이 바란 옮김(많아야 2 cm 씩 늚)을 3 ~ 5 cm 뒤처져 명령 두 팔이 2 ~ 2.9 cm 겹쳤다 (arm_real D 왼쪽 한손 칼 — 기록 physics2_notes/r17_offhand.md)
      if (offPoseGap(this._swGeo, _oaT.copy(P).add(y), this.side) < SKILL.armClear.gap && offPoseGap(this._swGeo, _oaT.copy(P).add(want), this.side) >= SKILL.armClear.gap) y.copy(want);
      P.add(y);
    } else if (this._offYield) this._offYield.set(0, 0, 0);
    const chest = this.bodies.chest;
    const c = chest.translation();
    P.applyQuaternion(rot(chest, _oaQ)).add(_oaC.set(c.x, c.y, c.z));
    this.offArmIK(P);
    if (armO < 1) {
      J.uarmO.target.slerp(_oaI, 1 - armO);
      J.farmO.target.slerp(_oaI, 1 - armO);
    }
  }

  // 칼끝/타격 지점 속도 추적 (데미지 계산용)
  trackBlade(dt) {
    const tip = this.bladePoint(1, new THREE.Vector3());
    const mid = this.bladePoint(0.7, new THREE.Vector3());
    if (this.tipPrev) {
      this.tipVel.subVectors(tip, this.tipPrev).divideScalar(dt);
      this.hitPointVel.subVectors(mid, this.hitPointPrev).divideScalar(dt);
    }
    this.tipPrev = tip;
    this.hitPointPrev = mid;
  }

  /** 물리 스텝 직전의 상태를 JS 쪽에 복사해 둔다 (충돌 훅이 엔진을 건드리지 않고 계산하도록).
   *  읽기는 이 스텝에 이미 읽은 몸 값을 다시 쓴다 (src/body_reads.js — 11/21 감사 N-010 (c)) · 담는 객체는 판 내내 같은 것 */
  cacheState() {
    const c = (this.cache = this.cache || { parts: {} });
    c.sword = putState(this.sword, c.sword);
    this.flexWeapon?.cache(putState); // 휘는 마디 무기: 마디마다 스텝 전 상태 (combat.js 가 그 마디 접촉에 쓴다)
    for (const name in this.bodies) c.parts[name] = putState(this.bodies[name], c.parts[name]);
  }

  syncMeshes() {
    // 피를 많이 흘리면 얼굴이 창백해진다
    if (this.faceMat) {
      const pale = THREE.MathUtils.clamp((1 - this.blood) / 0.5, 0, 1) * 0.7;
      this.faceMat.color.copy(this.skinColor).lerp(_paleColor, pale);
    }
    for (const { rb, group } of this.meshes) {
      const t = rb.translation();
      const r = rb.rotation();
      group.position.set(t.x, t.y, t.z);
      group.quaternion.set(r.x, r.y, r.z, r.w);
    }
    this.flexWeapon?.sync(); // 휘는 마디 무기: 덩굴 메쉬를 마디 자리대로 휜다
    if (obiOn(this)) syncObiEdge(this); // 날 위 (11/14 帯刀 — 그림만: 칼 그림을 칼 축 둘레로 · SECRET.iaiObiEdge)
    if (this.obiSaya) syncObiSaya(this); // 빈 칼집 (11/14 帯刀 ② — 그림만): 鞘引き · 대기 칼 감쌈 · 사게오
  }
}

// ── 도우미 함수들 ──

/**
 * 제대로 된 타격의 문턱(J): 방어구가 없었으면 그 부위(누비옷·맨머리)가 베였을 에너지 — ARMOR.solidJ(누비옷 가슴 45J)와
 *  그 부위 베기 문턱(ANATOMY) 가운데 작은 쪽. 가슴 45J · 배·골반 40J · 머리 30J · 다리 28J · 팔 22J.
 *  (팔다리 판을 가슴 기준 45J 로 재면, 맨팔이면 베였을 22~45J 타격을 판이 닳지도 않고 끝없이 막아 하인리히 v2 처럼 팔다리까지
 *  덮은 판금이 과한 어드밴티지가 됐다 — tools/sim/armor_eval.mjs)
 */
export function solidHitJ(zone) {
  return Math.min(ARMOR.solidJ, ANATOMY[zone]?.cut ?? ARMOR.solidJ);
}

/**
 * 방어구 한 번 맞을 때 닳는 양: 에너지(J) ÷ wear, 그리고 제대로 된 타격(solidHitJ 이상)이면 한 번마다 perHit 더.
 *  맨몸·누비옷으로도 괜찮았을 가벼운 타격은 거의 닳지 않고, 제대로 된 타격 몇 번에 부서진다 (케틀햇은 perHit 0 → 예전 ÷450 그대로)
 */
function armorWear(spec, energy, zone) {
  const per = spec.perHit ?? 0;
  return per > 0 && energy >= solidHitJ(zone) ? energy / spec.wear + per : energy / spec.wear;
}

/**
 * 판금 메쉬마다 그 부위 몸 좌표(= 겉모습 그룹 좌표, combat.js 가 맞은 점을 재는 좌표)의 상자.
 *  partial 이면 판은 이 상자(± ARMOR.plate.coverMargin)가 덮은 곳만 막는다 — 견갑·손목 보호대·정강이받이는 팔다리 일부,
 *  골반 자락(하인리히 앞 자락 두 장, 마르그레테 갑주 치마)은 골반 아래 허벅지께에 늘어져 골반은 아랫단만 덮는다.
 *  몸통을 감싸는 가슴판·배 판띠는 부위 전체를 덮는 것으로 친다
 */
function armorBoxes(group, dressTo, partial) {
  const list = [];
  // 금 메쉬(outfits.js plateCrack — 숨겨 두었다가 많이 닳으면 보인다)는 판이 아니다: 덮은 곳·본판 고르기에서 빼고,
  //  금이 붙은 판(host, 첫 판금 메쉬)이 떨어질 때 같이 떨어지게 한다
  const cracks = new Set(dressTo.userData.armorCracks || []);
  for (const mesh of dressTo.userData.armor) {
    if (cracks.has(mesh)) continue;
    const M = new THREE.Matrix4();
    for (let o = mesh; o && o !== group; o = o.parent) {
      o.updateMatrix();
      M.premultiply(o.matrix);
    }
    if (!mesh.geometry) continue;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    list.push({ box: mesh.geometry.boundingBox.clone().applyMatrix4(M), mesh });
  }
  return { list, partial, shed: false, host: list[0]?.mesh ?? null };
}

const _bs = new THREE.Vector3();
/** 상자 부피 (본판 = 부위에서 가장 큰 판금 메쉬를 고를 때) */
function boxVolume(box) {
  box.getSize(_bs);
  return _bs.x * _bs.y * _bs.z;
}

/** 맞은 쪽 뿔 (머리 몸 좌표 local 의 z 와 같은 쪽). 한쪽만 남았으면 그 뿔, 둘 다 없으면 null */
function nearHorn(P, local) {
  if (!P.hornR || !P.hornL) return P.hornR ? 'hornR' : P.hornL ? 'hornL' : null;
  return (local?.z ?? 0) * P.hornR.position.z >= 0 ? 'hornR' : 'hornL';
}

function vecQ(q) {
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

// (파손) 칼날 질량이 길이를 따라 곧게 변한다고 본 밀도 ρ(u) = 1 + k·u (u: 자루 쪽 0 ~ 칼끝 1) 에서, 무게중심 비율 c 를 맞추는 k.
//  롱소드처럼 무게가 자루 쪽에 몰린 칼(c≈0.34)은 k<0 이라, 절반이 부러지면 질량은 절반보다 많이 남는다.
function linearDensityK(c) {
  const den = 1 / 3 - c / 2;
  return den > 1e-3 ? THREE.MathUtils.clamp((c - 0.5) / den, -0.95, 6) : 6;
}
/** 밀도 1 + k·u 인 막대의 [0, f] 구간: 질량 m, 무게중심 com(칼날 길이 비율), 무게중심 둘레 2차 모멘트 var(길이² 비율, 질량당) */
function barMoments(f, k) {
  const m = f + (k * f * f) / 2;
  const s1 = (f * f) / 2 + (k * f ** 3) / 3;
  const s2 = f ** 3 / 3 + (k * f ** 4) / 4;
  const com = s1 / m;
  return { m, com, var: s2 / m - com * com };
}

function shapeDesc(RAPIER, s) {
  if (s[0] === 'box') return RAPIER.ColliderDesc.cuboid(s[1], s[2], s[3]);
  if (s[0] === 'ball') return RAPIER.ColliderDesc.ball(s[1]);
  return RAPIER.ColliderDesc.capsule(s[1], s[2]);
}

// 무기 겉모습은 전역 난수(Math.random)를 건드리지 않는다. three.js 는 지오메트리·재질·메쉬를 만들 때마다 UUID 를 위해
//  Math.random 을 4번 부르는데, 시드를 고정한 시뮬(fights12·무기 배터리)은 그 난수 흐름에 결과가 걸려 있어 칼 장식 하나만
//  늘려도 결과가 바뀌었다(물리는 그대로인데). 겉모습을 만드는 동안만 따로 된 난수를 쓰고, 전역 난수는 옛 "부품당 상자
//  메쉬 하나"(지오메트리·재질·메쉬 UUID 3개 = 12번)만큼만 소비해 기존 시드 기준선을 그대로 지킨다. decorate 는 소비 0.
const VISUAL_DRAWS_PER_PART = 12;
let _visualSeed = 0x2545f491;
function visualRandom() {
  _visualSeed = (Math.imul(_visualSeed, 1664525) + 1013904223) >>> 0;
  return _visualSeed / 4294967296;
}
function isolatedVisual(build, globalDraws) {
  const real = Math.random;
  Math.random = visualRandom;
  try {
    return build();
  } finally {
    Math.random = real;
    for (let i = 0; i < globalDraws; i++) real();
  }
}

function shapeMesh(s, color, matOpts) {
  let geo;
  if (s[0] === 'box') geo = new THREE.BoxGeometry(s[1] * 2, s[2] * 2, s[3] * 2);
  else if (s[0] === 'ball') geo = new THREE.SphereGeometry(s[1], 16, 12);
  else geo = new THREE.CapsuleGeometry(s[2], s[1] * 2, 4, 10);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...(matOpts || {}) });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function mat(color, opts) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.02, ...(opts || {}) });
}

function addMesh(group, geo, material, pos, rotEuler) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (rotEuler) m.rotation.set(...rotEuler);
  m.castShadow = true;
  group.add(m);
  return m;
}

/**
 * 부위 하나에 옷을 입힌다. 반환값은 "맞으면 붉어지는" 대표 메쉬.
 * 모든 좌표는 그 부위 몸체 기준 (+x 앞, +y 위, +z 오른쪽).
 */
function dressPart(group, d, look) {
  const s = d.shape;
  switch (d.name) {
    case 'pelvis': {
      const main = addMesh(group, new THREE.BoxGeometry(0.21, 0.18, 0.33), mat(look.tunic));
      // 상의 치마 자락 (허벅지 위를 덮음)
      addMesh(group, new THREE.CylinderGeometry(0.17, 0.215, 0.26, 14, 1, true), mat(look.tunic, { side: THREE.DoubleSide }), [0, -0.12, 0]);
      return main;
    }
    case 'abdomen': {
      const main = addMesh(group, new THREE.BoxGeometry(0.22, 0.155, 0.32), mat(look.tunic));
      addMesh(group, new THREE.BoxGeometry(0.235, 0.04, 0.335), mat(look.belt), [0, -0.05, 0]);
      for (const x of [0.111, -0.111]) for (const z of [-0.1, 0, 0.1]) addMesh(group, new THREE.BoxGeometry(0.004, 0.15, 0.012), mat(look.quilt), [x, 0, z]);
      return main;
    }
    case 'chest': {
      const main = addMesh(group, new THREE.BoxGeometry(0.24, 0.28, 0.37), mat(look.tunic));
      // 누빔 줄무늬 (앞/뒤)
      for (const x of [0.121, -0.121]) {
        for (const z of [-0.11, 0, 0.11]) addMesh(group, new THREE.BoxGeometry(0.004, 0.27, 0.012), mat(look.quilt), [x, 0, z]);
      }
      // 옷깃
      addMesh(group, new THREE.CylinderGeometry(0.07, 0.085, 0.05, 12), mat(look.quilt), [0, 0.15, 0]);
      // 가죽 끈 X자 (앞/뒤)
      if (look.straps) {
        for (const x of [0.126, -0.126]) {
          for (const a of [0.7, -0.7]) addMesh(group, new THREE.BoxGeometry(0.006, 0.36, 0.035), mat(look.straps), [x, 0, 0], [a, 0, 0]);
        }
      }
      return main;
    }
    case 'footF':
    case 'footB':
      return addMesh(group, new THREE.BoxGeometry(0.25, 0.075, 0.11), mat(look.shoes));
    case 'head': {
      const face = addMesh(group, new THREE.SphereGeometry(s[1], 18, 14), mat(look.skin));
      const dark = new THREE.MeshBasicMaterial({ color: 0x1a1210 });
      for (const z of [-0.035, 0.035]) addMesh(group, new THREE.BoxGeometry(0.012, 0.015, 0.02), dark, [0.093, 0.016, z]);
      addMesh(group, new THREE.BoxGeometry(0.028, 0.032, 0.02), mat(look.skin), [0.102, -0.01, 0]);
      if (look.hair) {
        // 머리카락: 뒤통수와 정수리를 덮는 반구
        addMesh(group, new THREE.SphereGeometry(0.107, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(look.hair, { roughness: 1 }), [-0.011, 0.004, 0], [0, 0, 0.35]);
      }
      if (look.headband) addMesh(group, new THREE.CylinderGeometry(0.108, 0.108, 0.026, 18, 1, true), mat(look.headband), [0, 0.028, 0], [0, 0, 0.15]);
      if (look.helmet === 'kettle') {
        // 투구는 따로 묶어 둔다 → 세게 맞으면 통째로 벗겨져 날아간다
        const helm = new THREE.Group();
        const steel = mat(look.metal, { metalness: 0.75, roughness: 0.3 });
        addMesh(helm, new THREE.SphereGeometry(0.117, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), steel, [0, 0.018, 0]);
        // 넓은 챙 (아래로 살짝 퍼짐)
        addMesh(helm, new THREE.CylinderGeometry(0.123, 0.215, 0.046, 28, 1, true), new THREE.MeshStandardMaterial({ color: look.metal, metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide }), [0, 0.0, 0]);
        // 정수리 능선
        addMesh(helm, new THREE.BoxGeometry(0.18, 0.023, 0.011), steel, [0, 0.128, 0], [0, 0, 0]);
        group.add(helm);
        group.userData.helmet = helm;
      }
      return face;
    }
    case 'uarmS':
    case 'uarmO':
      return addMesh(group, new THREE.CapsuleGeometry(s[2] + 0.008, s[1] * 2, 4, 10), mat(look.sleeve));
    case 'farmS':
    case 'farmO': {
      const m = addMesh(group, new THREE.CapsuleGeometry(s[2] + 0.004, s[1] * 2, 4, 10), mat(look.sleeve));
      addMesh(group, new THREE.SphereGeometry(0.042, 12, 8), mat(look.hands), [0, -0.135, 0]);
      return m;
    }
    case 'thighF':
    case 'thighB':
      return addMesh(group, new THREE.CapsuleGeometry(s[2], s[1] * 2, 4, 10), mat(look.hoseUpper));
    default:
      return addMesh(group, new THREE.CapsuleGeometry(s[2], s[1] * 2, 4, 10), mat(look.hoseLower));
  }
}

const _rv = new THREE.Vector3();
const MOTOR_AXES = [3, 4, 5]; // 회전 x, y, z (RawJointAxis.AngX/AngY/AngZ)
const HINGE_AXIS = 3; // 경첩 관절의 회전축은 엔진 안에서 첫 번째 회전축(AngX)으로 다룬다
const _cur = new THREE.Vector3();
const _q2 = new THREE.Quaternion();
const _qt3 = new THREE.Quaternion();
const _qt5 = new THREE.Quaternion();
const _gp = new THREE.Vector3();
const _gw = new THREE.Vector3();
const _gh = new THREE.Vector3();
const _gf = new THREE.Vector3();
const _v7 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _pcH = new THREE.Vector3(); // 막기 가로막기 padCommand (11/17)
const _pcD = new THREE.Vector3();
const _qt4 = new THREE.Quaternion();
const _qg = new THREE.Quaternion();
const _gA = new THREE.Vector3();
const _gB = new THREE.Vector3();
const _mG = new THREE.Vector3();
const _mV = new THREE.Vector3();
const _ik1 = new THREE.Vector3();
const _ik2 = new THREE.Vector3();
const _ik3 = new THREE.Vector3();
const _ik4 = new THREE.Vector3();
const _ik5 = new THREE.Vector3();
const _ik6 = new THREE.Vector3();
const _ik7 = new THREE.Vector3();
const _ik8 = new THREE.Vector3();
const _ik9 = new THREE.Vector3();
const _wpT = new THREE.Vector3();
const _ikM = new THREE.Matrix4();
const _sw1 = new THREE.Vector3();
const _sw2 = new THREE.Vector3();
const _sw3 = new THREE.Vector3();
const _sw4 = new THREE.Vector3();
const _sw5 = new THREE.Vector3();
// 어깨 밧줄 두 면의 수평 법선 (가슴 틀 [앞 x, 바깥 z ÷ side] — shoulderOn rope(c) 와 같은 c = 면 끝 − 90 · 시작 + 90) · ropeOk 가 읽음
const ROPE_N = [HUMAN.shoulderPlane[1] - 90, HUMAN.shoulderPlane[0] + 90].map((c) => ({ x: Math.sin(c * HD), z: Math.cos(c * HD) }));
const ropeIn = (u, side) => ROPE_N[0].x * u.x + side * ROPE_N[0].z * u.z >= 0 && ROPE_N[1].x * u.x + side * ROPE_N[1].z * u.z >= 0;
/**
 * 팔꿈치 돌림 (JOINTS.elbowSwivel — 기본 켬 사장님 10/24 17:2x · 10/24 15:5x 손목 검사 docs/strike/wrist_audit_2026-10-24.md): 팔꿈치 겨냥(IK_POLE — 늘 아래 · 뒤 · 바깥)으로 손이 머리 곁 · 몸 가까이 있고
 *  칼이 앞 · 아래를 겨누면 아래팔이 서고 칼이 아래팔의 새끼 쪽으로 꺾인다(황소 · 프리마 · 세콘다 — 거꾸로 쥔 꼴). 같은 손 자리 · 같은 칼 방향에서 팔꿈치만 어깨 → 손 축 둘레로 돌려
 *  (위팔 · 아래팔 길이 · 손 자리 그대로 — 1 자유도) 칼이 아래팔 줄에서 새끼 쪽으로 사람 척측 편위 한도(HUMAN.ulnarDev 30 — AAOS) 안에 들게 하는 가장 작은 돌림을 고른다.
 *  이미 한도 안이고 기본 겨냥이 어깨 밧줄 안이면 아무것도 바꾸지 않는다(지금 팔과 같은 자세 — 기본 겨냥이 밧줄 밖이면 손목이 괜찮아도 밧줄 안 돌림을 찾는다). 한도 안이 없으면 가장 덜 꺾이는 자리. 손목 굴림(엎침 · 뒤침)은 0 으로 어림(아래팔 경첩 면 — joint_range wristDev).
 *  (지금 굴림을 넣은 어림 · 지금 칼 면 어림도 재 봤다 — 지금 자세가 돌림을 따라 되먹어 떨림이 늘고 범위 밖도 안 줄었으며, 굴림 어림은 탭 찌르기 황소를 다시 무너뜨려 버림 · 기록 §9-9)
 *  pDir(가슴 틀 · Dn 에 수직 단위)을 바꿔 쓴다. D = 바랄 칼 방향(가슴 틀 — 지난 스텝 aimRawW: 손목 교정 wristClamp 전 겨눔)
 */
let _swAligned = false; // elbowSwivel 이 이번에 찌르기 맞춤 길을 탔나 (armIK 가 읽음)
const _sw6 = new THREE.Vector3();
const _sw7 = new THREE.Vector3();
const _sw8 = new THREE.Vector3();
const _sw9 = new THREE.Vector3();
const _swQ = new THREE.Quaternion();
const _swDown = new THREE.Vector3(0, -1, 0);
const _swC1 = new THREE.Vector3(), _swC2 = new THREE.Vector3(), _swC3 = new THREE.Vector3(), _swC4 = new THREE.Vector3(), _swC5 = new THREE.Vector3(), _swC6 = new THREE.Vector3(); // elbowSwivel clr (두 팔 엇갈림 막기 ① · 지금 몸 손목)
/** 위팔 돌림이 사람 범위 안인가 (elbowSwivel armOk ③ — AAOS JOINTS.twist 안쪽 70 · 바깥 90, anatSoft 와 같은 정의): u = 위팔 방향 · z = 팔꿈치 경첩 축(아래팔 z) — 가슴 틀 단위 */
function armTwistOk(u, z, side) {
  if (u.y > 0.5) return true; // 들림 120° 위 — 돌림 기준이 방위에 따라 크게 돎(코드먼 역설 · joint_range ROT_ELEV)
  const tw = armTwistRad(u, z, side) / HD;
  return tw >= JOINTS.twist[0] && tw <= JOINTS.twist[1];
}
/** 위팔 돌림 (rad · 가슴 틀 단위 u · z): armTwistOk · drawFit 가 이 한 곳을 쓴다 */
function armTwistRad(u, z, side) {
  const r = _sw8.set(0, 0, side).applyQuaternion(_swQ.setFromUnitVectors(_swDown, u));
  return side * Math.atan2(_sw9.crossVectors(r, z).dot(u), r.dot(z));
}
function elbowSwivel(pDir, Dn, S, d, alpha, D, a, th0 = 0, k = 1, align = 0, side = 1, human = false, nF = null, pronOk = true, cx = null, rope = false) {
  // human: 사람 팔 범위를 봄(false = 10/24 17:2x 뒤 판). nF = 굴림 목표 칼 면 법선(가슴 틀 단위 · 없으면 null) · pronOk: 엎친 손 길을 셈에 넣나(손이 자세에 쉬는 동안만 — pronateRest · JOINTS.cutPronate)
  // cx: 두 팔 엇갈림 막기 ① (SKILL.armClear — armGap 머리말) — 빈팔 몸 선분(가슴 틀) · 겉 틈. null = 전 판 그대로
  if (alpha < 1e-3) return th0; // 팔이 곧으면 돌려도 같다
  const q = _sw1.crossVectors(Dn, pDir); // pDir 를 Dn 둘레로 90° 돌린 것
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  // 그 돌림의 칼 팔과 빈팔 겉 틈 (m — 손 자리 · 팔 길이 그대로, 팔꿈치만) · 틈이 cx.gap 이상인가
  // 지금 몸 손목에서도 (11/12 둘째): 같은 돌림 각의 팔을 칼 손목 지금 몸(cx.wb — 가슴 틀)에 둔 꼴 (어깨 → 그 손목 축 둘레 · 팔꿈치 겨냥 같은 식)과도 틈을 본다.
  //  손 목표와 몸이 15 ~ 20 cm 떨어진 동안(빈손에 끌린 칼 손 · 빠르게 긋는 동안 늦은 팔)은 목표 자세만 보면 틈 있는 돌림이 몸에서는 뚫음 (기록 §2)
  let bD = null, bq = null, bp = null, bca = 0, bsa = 0;
  if (cx?.wb) {
    bD = _swC4.copy(cx.wb).sub(S);
    const bb = ARM.fore;
    const bd = THREE.MathUtils.clamp(bD.length(), IK_DMIN, a + bb - IK_MARGIN);
    bD.normalize();
    const bal = Math.acos(THREE.MathUtils.clamp((a * a + bd * bd - bb * bb) / (2 * a * bd), -1, 1));
    bca = Math.cos(bal);
    bsa = Math.sin(bal);
    bp = _swC5.set(IK_POLE[0], IK_POLE[1], side * IK_POLE[2]).normalize();
    bp.addScaledVector(bD, -bp.dot(bD));
    if (bp.lengthSq() < 1e-6) bp.set(0, -1, 0);
    bp.normalize();
    bq = _swC6.crossVectors(bD, bp);
  }
  //  틈 ≥ cx.gap 인가만 본다 (11/21 감사 N-010 (e)): 목표 자세 틈이 모자라면 지금 몸 손목 틈은 재지 않고 · 틈마다 모자라는 첫 것에서 멈춤 (armGapAtLeast) —
  //   min(목표 틈, 지금 몸 틈) ≥ gap ⇔ 둘 다 ≥ gap 이라 예전 gapAt(th) ≥ cx.gap 과 답이 같다 (같은 식 · 같은 차례의 수 — 재지 않은 틈만 빠짐)
  const gapOk = (th) => {
    const p = _swC1.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th));
    const E = _swC2.copy(S).addScaledVector(Dn, a * ca).addScaledVector(p, a * sa);
    if (!armGapAtLeast(S, E, _swC3.copy(S).addScaledVector(Dn, d), cx.o, cx.gap)) return false;
    if (!bD) return true;
    const p2 = _swC1.copy(bp).multiplyScalar(Math.cos(th)).addScaledVector(bq, Math.sin(th));
    const E2 = _swC2.copy(S).addScaledVector(bD, a * bca).addScaledVector(p2, a * bsa);
    return armGapAtLeast(S, E2, cx.wb, cx.o, cx.gap);
  };
  const clrGap = cx ? gapOk : null;
  const lim = -HUMAN.ulnarDev * HD;
  // 사람 팔 범위 (JOINTS.swivelHuman — 사장님 10/25 01:2x '팔 관절이 비틀린 게 많아'): 돌린 팔이 ① 팔꿈치를 어깨 → 손 줄보다 위로 올리거나(가슴 틀 위 몫 > 0 — 기본 겨냥은 늘 아래)
  //  ② 칼 면을 굴림 목표에 세우려면 아래팔 굴림이 HUMAN.forearmRoll(80) 밖이거나 ③ 위팔 돌림이 AAOS 한도(JOINTS.twist 안쪽 70 · 바깥 90 — anatSoft 와 같은 정의, 들림 120° 아래만) 밖이면
  //  그 돌림은 쓰지 않는다. 돌림 0(기본 겨냥)은 사람 범위로는 늘 됨(어깨 밧줄 밖이면 아래 ropeOk 가 뺀다) — 손목을 범위 끝까지만 두는 쪽(wristGuard)이 팔 비틀림보다 낫다 (기록 wrist_audit §10)
  // 어깨 들림 면 밧줄 (rope — shoulderOn 과 같은 반공간 u·n ≥ 0, ROPE_N): 위팔이 밧줄 밖인 돌림은 몸이 못 가는 자세라 무기 · 사람 팔 범위와 상관없이 고르지 않는다
  const ropeOk = (th) => {
    if (!rope) return true;
    const p = _sw6.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th));
    const u = _sw7.copy(Dn).multiplyScalar(ca).addScaledVector(p, sa);
    return ropeIn(u, side);
  };
  const armOk = (th) => {
    if (!ropeOk(th)) return false;
    if (!human || th === 0) return true;
    const p = _sw6.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th)); // 팔꿈치가 줄에서 비킨 방향
    if (p.y > 0) return false;
    const u = _sw7.copy(Dn).multiplyScalar(ca).addScaledVector(p, sa); // 위팔
    const y = _sw8.copy(Dn).multiplyScalar(d).addScaledVector(u, -a);
    y.addScaledVector(u, -y.dot(u));
    if (y.lengthSq() < 1e-9) return true;
    const z = _sw6.crossVectors(u, y.normalize()).normalize(); // 경첩 축 (armIK zA) = 아래팔 z
    if (nF && z.dot(nF) < COS_ROLL) return false; // ② 칼 면(쪽까지 — 목표 칼 면은 driveSword 가 지금 칼 면 쪽으로 고른 것)
    return armTwistOk(u, z, side); // ③
  };
  // 엎친 손 길 (JOINTS.wristPronate): 그 돌림에서 손 면만 돌려(엎침 · 뒤침) 손목이 사람 범위 안이 되나 (wristPlane) — 기본 팔꿈치(0)에서 되면 팔꿈치를 돌리지 않는다(사람 꼴 먼저)
  const reach = (th) => {
    const pp = _sw2.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th));
    const u = _sw3.copy(Dn).multiplyScalar(ca).addScaledVector(pp, sa);
    const f = _sw4.copy(Dn).multiplyScalar(d).addScaledVector(u, -a).normalize();
    const y = _sw5.copy(f).addScaledVector(u, -f.dot(u));
    if (y.lengthSq() < 1e-9) return true;
    const z = _sw6.crossVectors(u, y.normalize()).normalize();
    return !!wristPlane(f, z, D, z, _sw7);
  };
  const dev = (th) => {
    const p = _sw2.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th));
    const u = _sw3.copy(Dn).multiplyScalar(ca).addScaledVector(p, sa); // 위팔 방향
    const f = _sw4.copy(Dn).multiplyScalar(d).addScaledVector(u, -a).normalize(); // 아래팔 방향 (팔꿈치 → 손)
    const y = _sw5.copy(u).negate().addScaledVector(f, u.dot(f)); // 아래팔이 접히는 쪽 (위팔 쪽 — 엄지 쪽 반)
    if (y.lengthSq() < 1e-9) return 0;
    y.normalize();
    return Math.atan2(D.dot(y), D.dot(f));
  };
  // 찌르는 동안(align — 탭 찌르기 겨눔 · 뻗음 · 머묾) 기본 팔꿈치가 한도 밖이면: 한도 안 가장 가까운 자리 대신 칼이 아래팔의 연장에 가장 가까운 돌림
  //  (아래팔 · 칼 방향 내적이 가장 큰 자리 — 2° 씩 한 바퀴, 같으면 지금 돌림에 가까운 쪽). 한도 안이면 아래 보통 길(0 으로) — 쟁기처럼 손목이 괜찮은 찌르기는 그대로
  const pron = human && JOINTS.wristPronate && pronOk; // 엎친 손으로 되면 안 돌림 — 손이 자세에 쉬는 동안만(움직이는 동안 손 면을 쥐면 칼이 명령을 0.15 ~ 0.2 s 늦게 따라감 — 기록 wrist_audit §15)
  if (!pron && (align === 2 || (align === 1 && dev(0) < lim))) { // 엎친 손 길이면 맞춤 안 함 — 팔꿈치는 사람 범위 그대로 두고 손을 엎친 채 뻗음(맞춤 돌림은 빠른 뻗음에서 팔꿈치를 60 ~ 80° 씩 오가게 했다)
    _swAligned = true;
    const fd = (th) => {
      const p = _sw2.copy(pDir).multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th));
      const u = _sw3.copy(Dn).multiplyScalar(ca).addScaledVector(p, sa);
      return _sw4.copy(Dn).multiplyScalar(d).addScaledVector(u, -a).normalize().dot(D);
    };
    // 지금 돌림이 사람 범위 · 밧줄 밖이면 기본 겨냥에서 — 기본 겨냥(0)도 밧줄 밖이면 시작 자리 없음(아래 찾기에서 밧줄 안 돌림만 · 하나도 없으면 지금 돌림 그대로)
    const base = armOk(th0) ? th0 : armOk(0) ? 0 : null;
    let want = base ?? th0;
    // 두 팔 엇갈림 막기 ① — 빈팔을 뚫는 돌림은 고르지 않음 (그런 돌림뿐이면 전 판 그대로)
    const clrW = base === null ? null : clrGap && !clrGap(base) ? (clrGap(th0) && armOk(th0) ? th0 : clrGap(0) && armOk(0) ? 0 : null) : base;
    let best = clrW === null ? -Infinity : fd(clrW) + 1e-6; // 같으면 지금 자리
    if (clrW !== null) want = clrW;
    const STEP = 2 * HD;
    for (let n = 1; n * STEP <= Math.PI; n++) {
      for (const s of [1, -1]) {
        const th = th0 + s * n * STEP;
        if (!armOk(th)) continue;
        if (clrGap && !clrGap(th)) continue;
        const v = fd(th);
        if (v > best) {
          best = v;
          want = th;
        }
      }
    }
    const dth = Math.atan2(Math.sin(want - th0), Math.cos(want - th0));
    let th = th0 + dth * k;
    th = Math.atan2(Math.sin(th), Math.cos(th));
    if (th !== 0) pDir.multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th)).normalize();
    return th;
  }
  // 바랄 돌림: 기본 팔꿈치(0)가 한도 안이고 어깨 밧줄 안이면 0. 아니면 지금 돌림 th0 에서 가장 가까운 한도 안 자리(양쪽으로 2° 씩) — 갈래를 건너뛰지 않게. 한도 안이 없으면 가장 덜 꺾이는 자리
  //  (사람 팔 범위를 볼 때는 사람 팔 범위 안 돌림만 · 한도 안이 없으면 0 · 0 이 어깨 밧줄 밖이면 그 가운데 손목이 가장 덜 꺾이는 돌림 — 반쯤 돌린 팔꿈치는 손목도 못 고치고 팔만 비튼다: 팔꿈치가 옆으로 누워 아래팔 굴림이 80° 끝)
  let want = 0;
  if (clrGap) {
    // 두 팔 엇갈림 막기 ① (cx 있을 때만 — 없으면 아래 전 판 그대로): 빈팔과 틈 있는 돌림만 고른다 (사람 팔 범위 armOk 그대로).
    //  기본 팔꿈치(0)가 손목 한도 안이고 틈 있고 어깨 밧줄 안이면 0 · 아니면 지금 돌림에서 가장 가까운, 틈 있고 손목 한도 안인 돌림 ·
    //  없으면 0 에서 가장 가까운 틈 있는 돌림(0 먼저 — 손목은 교정 wristGuard 가 범위 끝까지)
    const wristOk = (th) => dev(th) >= lim || (pron && reach(th));
    if (!(clrGap(0) && wristOk(0) && ropeOk(0))) {
      want = null;
      const STEP = 2 * HD; // 풀이 해상도 (기하)
      for (let n = 0; n * STEP <= Math.PI && want === null; n++) {
        for (const s of n ? [1, -1] : [1]) {
          const th = th0 + s * n * STEP;
          if (armOk(th) && clrGap(th) && wristOk(th)) {
            want = th;
            break;
          }
        }
      }
      for (let n = 0; n * STEP <= Math.PI && want === null; n++) {
        for (const s of n ? [1, -1] : [1]) {
          const th = s * n * STEP;
          if (!armOk(th)) continue;
          if (gapOk(th)) {
            want = th;
            break;
          }
        }
      }
    }
  }
  // 틈 있는 돌림이 하나도 없으면 (11/12 둘째): 사람 범위 기본 돌림(아래 전 판 길 그대로 — 기본 돌림이 어깨 밧줄 밖이면 아래 찾기로). 덜 겹치는 돌림은 지금 몸 빈팔에 따라 스텝마다 크게 튀어(0 ↔ 110°)
  //  칼 팔꿈치를 빈 아래팔 밑으로 끌어들였다 — 대검 왼쪽 엇갈림 12 → 26 % 의 까닭 (기록 §2)
  if (want === null && !(dev(0) < lim && !(pron && reach(0))) && ropeOk(0)) want = 0;
  if (want === null || (!clrGap && ((dev(0) < lim && !(pron && reach(0))) || !ropeOk(0)))) {
    want = null;
    let best = th0;
    let bestDev = armOk(th0) ? dev(th0) : -Infinity; // 지금 돌림이 밧줄 · 사람 범위 밖이면 견줄 자리로 삼지 않음 (밧줄 없는 몸 · 사람 범위 안 보는 팔은 전 판 그대로)
    const STEP = 2 * HD; // 풀이 해상도 (기하)
    for (let n = 0; n * STEP <= Math.PI && want === null; n++) {
      for (const s of n ? [1, -1] : [1]) {
        const th = th0 + s * n * STEP;
        if (!armOk(th)) continue; // 팔이 사람 범위 밖인 돌림은 고르지 않음 (손목은 교정이 범위 끝까지)
        const v = dev(th);
        if (v >= lim || (pron && reach(th))) { // 굴림 0 손 면에서 한도 안 · 또는 손을 엎쳐 한도 안
          want = th;
          break;
        }
        if (v > bestDev) {
          bestDev = v;
          best = th;
        }
      }
    }
    if (want === null) want = human && ropeOk(0) ? 0 : best; // 기본 겨냥이 밧줄 밖이면 찾은 돌림 가운데 손목이 가장 덜 꺾이는 것 (밧줄 · 사람 범위 안인 돌림이 하나도 없으면 지금 돌림 th0 그대로)
  }
  // 따라감: 한 스텝에 남은 돌림의 k 몫 (k = 1 − e^(−dt/τ) · JOINTS.swivelTau) — 팔꿈치 명령이 한 스텝에 크게 뛰면 팔 서보가 못 따라가 아래팔이 명령과 50 ~ 130° 어긋났다 (탭 찌르기 끌어당김 · 기록 §9)
  const dth = Math.atan2(Math.sin(want - th0), Math.cos(want - th0));
  let th = th0 + dth * k;
  th = Math.atan2(Math.sin(th), Math.cos(th));
  if (th !== 0) pDir.multiplyScalar(Math.cos(th)).addScaledVector(q, Math.sin(th)).normalize();
  return th;
}
const _hdD = new THREE.Vector3();
const _hdL = new THREE.Vector3();
const _wgQ = new THREE.Quaternion(); // 비정상 손목 교정 (wristGuardAim · wristClamp)
const _wgF = new THREE.Vector3();
const _wgZ = new THREE.Vector3();
const _wgX = new THREE.Vector3();
const _wgP = new THREE.Vector3();
const _wgA = new THREE.Vector3();
const _wgB = new THREE.Vector3();
const _wgN = new THREE.Vector3();
const _wgQ2 = new THREE.Quaternion();
const _wfX = new THREE.Vector3();
/** 손 면 법선 n(⊥ aim 단위)으로 쥐면 손목이 사람 범위 안인가 — wristPlane 과 같은 셋 (굽힘 · 폄 · 손 면 안 치우침 · 굴림) */
function wristPlaneFits(fx, zF, aim, n) {
  if (Math.abs(fx.dot(n)) > Math.sin(JOINTS.wristFE * HD)) return false;
  let dev = 90 - Math.atan2(fx.dot(aim), fx.dot(_wfX.crossVectors(aim, n))) / HD;
  if (dev > 180) dev -= 360;
  if (dev < -HUMAN.ulnarDev || dev > HUMAN.wristThumb) return false;
  return zF.dot(n) >= COS_ROLL;
}
const _wpE1 = new THREE.Vector3();
const _wpE2 = new THREE.Vector3();
/**
 * 손목 사람 범위 안 손 면 (JOINTS.wristPronate — wristGuardAim · elbowSwivel): 아래팔 fx · 아래팔 경첩 축 zF(굴림 0 손 면 법선) · 바랄 칼 방향 aim(단위)에서
 *  칼 방향은 그대로 두고 칼 면 법선 n(⊥ aim)을 칼 축 둘레로 3° 씩 돌려 ① 손목 굽힘 · 폄 |asin(fx·n)| ≤ JOINTS.wristFE ② 손 면 안 치우침(wristClamp 와 같은 dev) ∈ [−HUMAN.ulnarDev, HUMAN.wristThumb]
 *  ③ 아래팔 굴림 zF·n ≥ cos HUMAN.forearmRoll 을 모두 지키는 n 가운데 pref(쉬는 칼 면)에 가장 가까운 것을 out 에. 없으면 null. 새 수 없음(한도는 사람 범위 그대로 · 3° 는 풀이 해상도)
 */
export function wristPlane(fx, zF, aim, pref, out) {
  const c = THREE.MathUtils.clamp(fx.dot(aim), -1, 1);
  const e1 = _wpE1.copy(fx).addScaledVector(aim, -c);
  const s = e1.length();
  if (s < 1e-4) return pref.lengthSq() > 1e-8 ? out.copy(pref).normalize() : null; // 칼이 아래팔 줄 그대로 — 어느 손 면이든 같음
  e1.multiplyScalar(1 / s);
  const e2 = _wpE2.crossVectors(aim, e1);
  const feMax = Math.sin(JOINTS.wristFE * HD);
  const lo = -HUMAN.ulnarDev;
  const hi = HUMAN.wristThumb;
  const z1 = zF.dot(e1), z2 = zF.dot(e2), p1 = pref.dot(e1), p2 = pref.dot(e2);
  let best = -Infinity, bc = 0, bs = 0;
  for (let k = 0; k < 120; k++) {
    const ps = k * 3 * HD;
    const cp = Math.cos(ps), sp = Math.sin(ps);
    let dev = 90 - Math.atan2(c, -s * sp) / HD; // ② (x = aim × n · fx·x = −s sin ψ)
    if (dev > 180) dev -= 360;
    if (Math.abs(s * cp) > feMax) continue; // ① 굽힘 · 폄
    if (dev < lo || dev > hi) continue;
    if (cp * z1 + sp * z2 < COS_ROLL) continue; // ③ 굴림
    const sc = cp * p1 + sp * p2;
    if (sc > best) {
      best = sc;
      bc = cp;
      bs = sp;
    }
  }
  if (best === -Infinity) return null;
  return out.copy(e1).multiplyScalar(bc).addScaledVector(e2, bs);
}
/**
 * driveSword 의 비정상 손목 교정: 아래팔 = 이 스텝 팔 명령(가슴 × 위팔 목표 × 아래팔 목표 — armIK 가 막 정함) · 손 면 = 굴림 0 손 면(법선 = 명령 아래팔 경첩 축 z).
 *  지금 칼 면(굴림)으로 재면 겨눔을 바꿈 → 칼이 움직임 → 날 세우기가 굴림을 바꿈 → 손 면이 바뀜 → 겨눔이 또 바뀜의 고리가 돌아 자세를 붙잡은 칼이 떨었다
 *  (자세표 112 자리 칼 각속도 평균 2.2 → 4.3 rad/s · 기록 §9). 굴림이 작으면 실제 손 면 ≈ 굴림 0 손 면이라 그대로 맞는다.
 *  굴림이 클 때(70° 넘게 — 돌린 팔꿈치 · 몸 앞을 가로지른 손)는 두 면이 달라 범위 밖이 남고(엄지 쪽은 굴림이 몫을 키움) 빠른 베기의 관성도 남는다
 *  (그 몫을 물리로 막던 시험 손목 치우침 밧줄은 켜면 AI 베기가 크게 약해져 끈 채였고 11/21 지움). 바꾼 각(°)
 */
function wristGuardAim(f, aim) {
  const J = f.jointByName;
  if (!f.sword || !J.uarmS || !J.farmS) return 0;
  rot(f.bodies.chest, _wgQ).multiply(J.uarmS.target).multiply(J.farmS.target);
  const fx = _wgF.set(1, 0, 0).applyQuaternion(_wgQ);
  // 엎친 손 길 (JOINTS.wristPronate — 한손 무기 · 사장님 10/25 · 기록 wrist_audit §12): 칼끝을 그대로 두고 손 면(칼 면)을 아래팔 둘레로 돌려(엎침 · 뒤침 — 손목 밧줄 80 안)
  //  손목 굽힘(±JOINTS.wristFE) · 손 면 안 치우침([−30, 135])이 사람 범위 안이 되는 손 면이 있으면 겨눔은 안 바꾸고 그 손 면을 쉬는 칼 면 목표로(driveSword) — 높은 자세에서 손을 엎쳐
  //  손목을 굽혀 칼끝을 상대 쪽으로 내리는 사람 꼴. 그런 손 면이 없을 때만 아래 굴림 0 손 면 교정
  if (JOINTS.wristPronate && !f.weaponCfg.twoHand && f.armed && !cutSwing(f) && (!JOINTS.cutPronate || pronateRest(f))) { // 베는 토막(긋기 · 따라 베기 · 손 휘두르기)은 날 세우기가 칼 면을 정함 — 아래 지금대로 · 사람 손이 자세 사이를 옮기는 동안도(JOINTS.cutPronate — pronateRest)
    const tapping = !!f.skill.tap && !f.skill.tap.cleave;
    // 탭 찌르기 동안은 지금 아래팔(몸)로 — 빠른 겨눔 · 뻗음에서 팔 명령과 몸이 크게 어긋나(팔꿈치 명령 30° · 몸 85 ~ 130°) 명령 아래팔로 고른 손 면은 몸에서 손목이 거꾸로(dev −80)
    if (tapping) { rot(f.bodies.farmS, _wgQ); fx.set(1, 0, 0).applyQuaternion(_wgQ); }
    const zF = _wgZ.set(0, 0, 1).applyQuaternion(_wgQ);
    const flat = _wgN.set(0, 0, 1).applyQuaternion(rot(f.sword, _wgQ2)); // 지금 칼 면
    flat.addScaledVector(aim, -flat.dot(aim));
    // 쉬는 칼 면 (driveSword 와 같은 식 — 몸 오른쪽을 지금 칼 면 쪽으로 · 굴림 범위 쪽으로): 그대로 손목이 사람 범위 안이면 지금대로(바꾸지 않음)
    const rest = _wgP.copy(RIGHT_LOCAL).applyQuaternion(f.yaw);
    rest.addScaledVector(aim, -rest.dot(aim));
    if (rest.lengthSq() > 1e-6 && flat.lengthSq() > 1e-6) {
      if (rest.dot(flat) < 0) rest.negate();
      rollSide(rest.normalize(), zF);
      if (wristPlaneFits(fx, zF, aim, rest)) {
        // 탭 찌르기 동안은 그 쉬는 칼 면을 쥔다(driveSword planeHold — 움직이는 쪽 날 세우기를 섞으면 칼 면이 손목 범위 밖으로 돌아감) · 그 밖은 아래 지금대로(굴림 0 손 면 교정)
        if (tapping) {
          (f.wristPlaneW ??= new THREE.Vector3()).copy(rest);
          f.wristPlaneOk = true;
          return 0;
        }
        return wristClamp(fx, aim, _wgZ.set(0, 0, 1).applyQuaternion(rot(f.bodies.chest, _wgQ).multiply(J.uarmS.target).multiply(J.farmS.target)));
      }
    }
    // 아니면 지금 칼 면에서 가장 가까운(이어지게) 사람 범위 안 손 면
    const pref = flat.lengthSq() > 1e-6 ? flat.normalize() : rest;
    const out = (f.wristPlaneW ??= new THREE.Vector3());
    if (wristPlane(fx, zF, aim, pref, out)) {
      f.wristPlaneOk = true;
      return 0;
    }
    // 어느 손 면으로도 안 되면 칼끝을 아래팔 쪽으로 가장 적게(되는 손 면이 생기는 데까지 — 반씩 8 번) 당긴다. 굴림 0 손 면 교정보다 겨눔을 덜 바꾼다
    const ax = _wgA.crossVectors(aim, fx);
    const sl = ax.length();
    if (sl > 1e-6) {
      ax.multiplyScalar(1 / sl);
      let lo = 0, hi = Math.atan2(sl, aim.dot(fx)); // hi = 칼이 아래팔 줄 그대로 (늘 됨)
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (wristPlane(fx, zF, _wgB.copy(aim).applyAxisAngle(ax, mid), pref, out)) hi = mid;
        else lo = mid;
      }
      aim.applyAxisAngle(ax, hi).normalize();
      if (wristPlane(fx, zF, aim, pref, out)) {
        f.wristPlaneOk = true;
        return -hi / HD;
      }
    }
  }
  return wristClamp(fx, aim, _wgZ.set(0, 0, 1).applyQuaternion(_wgQ));
}
/**
 * 엎친 손 규칙이 서는 때 (JOINTS.cutPronate — 사장님 10/25 19:0x '이탈리아 내려 긋기의 문제를 살펴보고 수정해' · 기록 docs/strike/wrist_audit_2026-10-24.md §15):
 *  엎친 손 길(JOINTS.wristPronate — 손 면을 사람 손목 범위 안으로 쥠 · 팔꿈치 돌림이 그 길을 셈에 넣어 안 돎)은 자세 규칙이다 — 손이 자세에 쉬는 동안만.
 *  사람 = 휘두르는 토막이 아니고 보정 v2 쉼 무게(bodyPose.idle — driveSword 가 자세 지도 쪽으로 섞는 무게)가 자세 쪽 절반 이상(두 쪽의 가운데 — 새 수 아님) ·
 *  보정 v2 가 아니면 휘두르는 토막이 아님 · 탭 찌르기 · 손잡이 찍기 · 비기 · 운동학 비기 동안은 손가락이 칼을 끌지 않아 10/25 전 규칙 그대로 · AI = 베는 토막(긋기 · 따라 베기)이 아님.
 *  움직이는 동안(사람 손이 자세 사이를 옮기거나 긋는 동안)은 사람 팔 범위 팔꿈치 돌림(JOINTS.swivelHuman) + 굴림 0 손 면 교정이 맡는다 —
 *  손 면을 쥔 채 겨눔이 빠르게 바뀌면 그 손 면이 몸 아래팔에서 손목 끝에 걸려 칼이 명령을 0.15 ~ 0.2 s 늦게 따랐다(감는 동안 칼끝이 안 들리고 긋는 동안 들림 — 칼이 머리 위로 들렸다 몸 가까이 떨어짐 · 서 있는 상대를 못 맞힘)
 */
function pronateRest(f) {
  if (cutSwing(f)) return false;
  const sk = f.skill;
  if (f.aiControlled || !sk || sk.tap || sk.pom || sk.sec || f.iai) return true; // AI · 탭 찌르기 · 손잡이 찍기 · 비기 · 운동학 비기는 손가락이 칼을 끌지 않음 — 10/25 전 규칙 그대로
  return !(sk.corr === 'v2' && sk.level > 0) || f.bodyPose.idle >= 0.5;
}
/** 베는 중인가 (wristGuardAim · pronateRest — 엎친 손 길은 베는 토막에 안 씀): AI = 베기 기술의 긋기 · 따라 베기 · 사람 = 손 휘두르기(skill.swinging). 탭 찌르기 · 손잡이 찍기 · 비기 · 운동학 비기는 아님 */
function cutSwing(f) {
  const sk = f.skill;
  if (!sk || sk.tap || sk.pom || sk.sec || f.iai) return false;
  if (f.aiControlled) {
    const c = f.aiCtl;
    return !!c && c.mode === 'attack' && (c.phase === 'strike' || c.phase === 'follow') && c.tech?.kind === 'cut';
  }
  return !!sk.swinging;
}
/**
 * 비정상 손목 교정 (JOINTS.wristGuard — 사장님 10/24 17:2x · 기록 docs/strike/wrist_audit_2026-10-24.md §9). 칼 틀(x = 날 · y = 칼 축 · z = 칼 면)은 손 틀이다(주먹이 칼에 붙음).
 *  아래팔 방향 fx 를 칼 면(x · y) 에 비춘 각 dev = 90 − atan2(fx·y, fx·x) (wrist_audit.mjs 와 같은 잣대: 0 = 칼이 아래팔을 곧게 이음 · + 엄지 쪽 · − 새끼 쪽)이
 *  [−HUMAN.ulnarDev, HUMAN.wristThumb] 밖이면 칼 축을 손 면 축 z 둘레로 가까운 범위 끝까지 돌린다 (z 둘레 δ 돌림은 dev 를 δ 만큼 옮긴다 — 기하).
 *  z = 손 면 법선: driveSword 는 굴림 0 손 면(명령 아래팔 경첩 축 — wristGuardAim), 운동학 비기 placeIai 는 놓을 칼의 칼 면(칼을 그 틀로 놓으니 정확).
 *  손 자리 · 팔 · 손 면은 그대로, 칼끝만 손 면 안에서 들리거나 내려간다(가장 작은 바꿈). 아래팔이 손 면에서 JOINTS.wristFE 넘게 벗어나면(면 안 각이 뜻이 없음) 건드리지 않는다 —
 *  그 굽힘 · 폄은 끝 스프링(anatSoft (3))이, 굴림은 손목 밧줄(HUMAN.forearmRoll)이 맡는다. aim(단위)을 바꿔 쓰고 z 를 칼 축에 수직으로 다듬는다. 돌린 각(°, + = 엄지 쪽)
 */
export function wristClamp(fx, aim, z, margin = 0) {
  z.addScaledVector(aim, -z.dot(aim));
  if (z.lengthSq() < 1e-6) return 0;
  z.normalize();
  if (Math.abs(Math.asin(THREE.MathUtils.clamp(fx.dot(z), -1, 1))) > JOINTS.wristFE * HD) return 0;
  const x = _wgX.crossVectors(aim, z);
  const dev = 90 - Math.atan2(fx.dot(aim), fx.dot(x)) / HD;
  const lo = -HUMAN.ulnarDev + margin; // margin ° = 끝에서 안쪽으로 (풍차 베기 감기 rdWristMargin — 놓은 뒤 물리가 1 ~ 1.6° 밀어 범위를 넘던 것 · 기본 0 = 전 그대로)
  const hi = HUMAN.wristThumb - margin;
  const a = (((dev - hi) % 360) + 360) % 360; // 엄지 쪽 끝을 넘은 각 (0 ~ 360) — 범위 [lo, hi] 는 a ≥ 360 − (hi − lo)
  const span = 360 - (hi - lo); // 사람이 못 하는 호
  if (a === 0 || a >= span) return 0;
  const d = a <= span / 2 ? -a : span - a; // 가까운 끝으로
  aim.applyAxisAngle(z, d * HD).normalize();
  return d;
}
const _oaP = new THREE.Vector3(); // 유파 빈팔 (offArmSchool)
const _oaC = new THREE.Vector3();
const _oaQ = new THREE.Quaternion();
const _oaI = new THREE.Quaternion();
const _gr = new THREE.Vector3(); // 한 손 발도 뒤 다시 쥐기 (offHand · regripFrom)
const _grQ = new THREE.Quaternion();
/** 다시 쥐기 시작 점 (11/13 — offHand rgK): 칼집 손 자리 (한 손 발도 동안 applyPose 의 offArmSchool 이 빈손 목표로 둔 점과 같은 셈) → 월드 —
 *  SECRET.iaiSaya 1 = 원전 왼 허리 iaiSayaHip (골반 몸체 기준 [앞, 위, 바깥] · sayaHandW) · 0 = 10/14 배 앞 iaiSayaHand (가슴 몸체 기준 — 전 판 셈 그대로) */
function regripFrom(f, out) {
  if (SECRET.iaiSayaHip) return sayaHandW(f, out);
  const g = SECRET.iaiSayaHand;
  const c = f.bodies.chest.translation();
  return out.set(g[0], g[1], -f.side * g[2]).applyQuaternion(rot(f.bodies.chest, _grQ)).add(_oaC.set(c.x, c.y, c.z));
}
/** 원전 칼집 손 자리 (11/13 사장님 '욍손자리 원전대로' — SECRET.iaiSayaHip): 골반 몸체 기준 [앞, 위, 빈손 쪽 바깥] → 월드 (칼집은 허리띠에 차므로 골반을 따름) */
function sayaHandW(f, out) {
  const g = SECRET.iaiSayaHip;
  const p = f.bodies.pelvis.translation();
  return out.set(g[0], g[1], -f.side * g[2]).applyQuaternion(rot(f.bodies.pelvis, _grQ)).add(_grP.set(p.x, p.y, p.z));
}
const _grP = new THREE.Vector3();
const _gv = new THREE.Vector3(); // 鞘戻し 점 (offHand 다시 쥐기 — 11/14)
const _gc = new THREE.Vector3();
const _gk = new THREE.Vector3(); // 발도 대기 칼집 입 (offHand — 11/14)
const _gk2 = new THREE.Vector3();
const _gk3 = new THREE.Vector3();
const _gkN = new THREE.Vector3(); // 납도 앞 몫 칼집 입 쥠 자리 (offHand)
/** 빈팔을 지금 근육 목표(uarmO · farmO target — offArmIK 가 막 둔 자세) 자리에 놓음 (11/14 鞘戻し 앞 반 — secret_instant.js placeIai 의 두 손 발도 빈팔 놓기와 같은 셈 · 빠르기 = 가슴) */
function placeOffArm(f) {
  const J = f.jointByName;
  const chest = f.bodies.chest;
  const qc = rot(chest, _poQ);
  const c = chest.translation();
  const So = _poS.set(0, 0.1, -f.side * 0.2).applyQuaternion(qc).add(_poC.set(c.x, c.y, c.z));
  const quo = _poU.copy(qc).multiply(J.uarmO.target);
  const qfo = _poF.copy(quo).multiply(J.farmO.target);
  const eo = _poE.set(0, -0.3, 0).applyQuaternion(quo).add(So);
  const cv = chest.linvel();
  const put = (b, p, q) => {
    b.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
    b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    b.setLinvel({ x: cv.x, y: cv.y, z: cv.z }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };
  put(f.bodies.uarmO, _poP.set(0, -0.15, 0).applyQuaternion(quo).add(So), quo);
  put(f.bodies.farmO, _poP.set(0, -0.14, 0).applyQuaternion(qfo).add(eo), qfo);
}
const _poQ = new THREE.Quaternion();
const _poU = new THREE.Quaternion();
const _poF = new THREE.Quaternion();
const _poS = new THREE.Vector3();
const _poC = new THREE.Vector3();
const _poE = new THREE.Vector3();
const _poP = new THREE.Vector3();
/** 鞘戻し 점 (11/14 ③ — SECRET.iaiSayaMouth): 칼집 입을 배꼽 앞으로 돌려 놓은 자리 · 골반 몸체 기준 [앞, 위, 빈손 쪽 바깥] → 월드 */
function sayaMouthW(f, out) {
  if (obiOn(f)) return pelvisToWorld(f, obiGrip(f, out)); // 11/14 帯刀 (SECRET.iaiObi): 칼집 입이 대기 칼 자리로 돌아감 — 그 칼집 입 쥠 (iai_obi.js)
  const g = SECRET.iaiSayaMouth;
  const p = f.bodies.pelvis.translation();
  return out.set(g[0], g[1], -f.side * g[2]).applyQuaternion(rot(f.bodies.pelvis, _grQ)).add(_grP.set(p.x, p.y, p.z));
}
const _sgW = new THREE.Vector3();
const _sgQ = new THREE.Quaternion();
const _sgG = [0, 0, 0];
/** 원전 칼집 손 자리를 offArmSchool 이 받는 가슴 몸체 기준 [앞, 위, 빈손 쪽 바깥] 으로 (applyPose — 이 스텝 몸 자리) */
function sayaGuard(f) {
  const c = f.bodies.chest.translation();
  const v = sayaHandW(f, _sgW).sub(_grP.set(c.x, c.y, c.z)).applyQuaternion(rot(f.bodies.chest, _sgQ).invert());
  _sgG[0] = v.x;
  _sgG[1] = v.y;
  _sgG[2] = -f.side * v.z;
  return _sgG;
}
const _qp = new THREE.Quaternion();
const _qc = new THREE.Quaternion();
const _qt2 = new THREE.Quaternion();
const _mE = new THREE.Vector3();
const _mW = new THREE.Vector3();
const _mA = new THREE.Vector3();
const _mT = new THREE.Vector3();
const _mS = new THREE.Vector3();
const _mD = new THREE.Vector3();
const _stA = new THREE.Vector3();
const _stQ = new THREE.Quaternion();
const _stM = new THREE.Matrix3();
const _stS = new THREE.Matrix3();
const _stL = new THREE.Matrix3();
const _stX = new THREE.Matrix3();
const _stT = new THREE.Matrix3();
const _stR = new THREE.Matrix3();
const _stB = new THREE.Matrix3();
const _stW = new THREE.Matrix3();
const _stY = new THREE.Matrix3();
const _stB2 = new THREE.Matrix3();
/** 대칭 행렬을 더함 (Matrix3.elements 는 열 우선) */
function addSym(M, xx, xy, xz, yy, yz, zz) {
  const e = M.elements;
  e[0] += xx;
  e[4] += yy;
  e[8] += zz;
  e[1] += xy;
  e[3] += xy;
  e[2] += xz;
  e[6] += xz;
  e[5] += yz;
  e[7] += yz;
}
/** cPerp·1 + (cAx − cPerp)·a aᵀ — 축 a 방향과 그에 수직인 쪽의 값이 다른 대칭 행렬 */
function axial(M, a, cPerp, cAx) {
  const k = cAx - cPerp;
  return M.set(cPerp + k * a.x * a.x, k * a.x * a.y, k * a.x * a.z, k * a.x * a.y, cPerp + k * a.y * a.y, k * a.y * a.z, k * a.x * a.z, k * a.y * a.z, cPerp + k * a.z * a.z);
}
/** t ← (1 + X)(1 + X + X²)⁻¹ t (X 는 건드린다). 값이 유한하지 않으면 t 를 그대로 둔다 */
function noFlip(X, t) {
  const B = _stB2.multiplyMatrices(X, X);
  const xe = X.elements;
  const be = B.elements;
  for (let i = 0; i < 9; i++) be[i] += xe[i];
  be[0] += 1;
  be[4] += 1;
  be[8] += 1;
  xe[0] += 1;
  xe[4] += 1;
  xe[8] += 1;
  const x = t.x;
  const y = t.y;
  const z = t.z;
  t.applyMatrix3(B.invert()).applyMatrix3(X);
  if (!(Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z))) t.set(x, y, z);
  return t;
}
/** 몸 b 의 관성을 점 A 둘레로 옮겨 M 에 더함 (세계 틀 · 평행축) */
function addInertiaAbout(M, b, A) {
  const I = b.effectiveAngularInertia();
  const c = b.worldCom();
  const m = b.mass();
  const rx = c.x - A.x;
  const ry = c.y - A.y;
  const rz = c.z - A.z;
  const rr = rx * rx + ry * ry + rz * rz;
  addSym(M, I.m11 + m * (rr - rx * rx), I.m12 - m * rx * ry, I.m13 - m * rx * rz, I.m22 + m * (rr - ry * ry), I.m23 - m * ry * rz, I.m33 + m * (rr - rz * rz));
}
function finite9(M) {
  const e = M.elements;
  for (let i = 0; i < 9; i++) if (!Number.isFinite(e[i])) return false;
  return true;
}
/** 벡터곱 행렬 [v]× (set 은 행 우선) */
function skew(M, x, y, z) {
  return M.set(0, -z, y, z, 0, -x, -y, x, 0);
}
const IDENTITY_Q = new THREE.Quaternion();
const ALONG_X = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2); // 세로(y) 뼈 → 앞(x)으로 눕힘
// 칼 든 팔 겉모습(dressPart·outfits.js)을 눕히는 회전. 겉모습은 "+y = 어깨 쪽, −y = 손목 쪽, +x = 앞"으로 그려지고,
//  칼 든 팔 뼈는 어깨(몸 −x 쪽)에서 손목(+x 쪽)으로 뻗는다 → 팔을 앞으로 든 것처럼 +90° 돌린다 (−y → +x, 앞 → 위).
//  콜라이더(ALONG_X, −90°)와 모양은 같고(캡슐은 대칭) 끝이 바뀐다: ALONG_X 를 그대로 쓰면 손 구체·견갑·손목 보호대가
//  팔꿈치 쪽에 그려졌다. 겉모습 전용이라 물리·시드 시뮬에는 영향이 없다
const DRESS_ALONG_X = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);

/** 쿼터니언 → 회전 벡터(축 * 각도) */
function toRotVec(q, out) {
  const w = Math.min(1, Math.abs(q.w));
  const sgn = q.w < 0 ? -1 : 1;
  const s = Math.sqrt(1 - w * w);
  if (s < 1e-6) return out.set(0, 0, 0);
  const angle = 2 * Math.acos(w);
  return out.set(q.x, q.y, q.z).multiplyScalar((sgn * angle) / s);
}
const _qa = new THREE.Quaternion();
// drawFit (탭 찌르기 당김 몫) 전용 scratch — 탭마다 한 번
const _df0 = new THREE.Quaternion();
const _df2 = new THREE.Vector3(), _df3 = new THREE.Vector3(), _df4 = new THREE.Vector3(), _df5 = new THREE.Vector3(), _df6 = new THREE.Vector3(), _df7 = new THREE.Vector3();
// 관절 가동 범위 교정 ⓑ (anatSoft) 전용 scratch
const _ja1 = new THREE.Vector3();
const _ja2 = new THREE.Vector3();
const _ja3 = new THREE.Vector3();
const _ja4 = new THREE.Vector3();
const _ja5 = new THREE.Vector3();
const _ja6 = new THREE.Vector3();
const _jq1 = new THREE.Quaternion();
const _jq2 = new THREE.Quaternion();
const _jq3 = new THREE.Quaternion();
const _jq4 = new THREE.Quaternion();
const _qk = new THREE.Quaternion();
const _eu = new THREE.Euler();
const _bloodColor = new THREE.Color(BLOOD_RED.blade); // bloodyBlade 가 그때그때 벤 몸의 색으로 바꿔 쓴다 (붉은 피 = 0x5a0808 그대로)
const _paleColor = new THREE.Color(0xb8b4a8);
const _v4 = new THREE.Vector3();
/** 도움 이름 (driveAid 의 기록 aidRec 의 열쇠 → 사람이 읽는 이름). 새 도움은 driveAid 안 aidNote 한 줄 + 여기 한 줄 (이름표가 없어도 열쇠 그대로 표에 들어감) */
export const AID_NAMES = { riseLift: 'ⓐ 일어서는 동안 드는 힘', riseTilt: 'ⓐ 일어서는 동안 세우는 토크', standRest: 'ⓑ 선 몸의 나머지 토크', stopBrake: 'ⓒ 멈춤 제동', firstStep: 'ⓒ 첫걸음 밀기', kickPush: 'ⓓ 박찬 걸음 밀기', fleeBrake: 'ⓔ 달아남 제동' };
/** 도움 기록 한 칸: 이 스텝에 이름 name 으로 몸 rb 에 건 힘(그 몸 질량중심에 · N) · 순수 토크(N·m)를 더해 적는다. 칸은 이름마다 처음 한 번만 만든다(스텝마다 새 객체 없음). 재기만 — 힘을 걸지 않는다. */
function aidNote(rec, name, rb, fx, fy, fz, tx, ty, tz) {
  const e = rec[name] || (rec[name] = { on: false, rb: null, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0 });
  e.on = true;
  e.rb = rb;
  e.fx += fx; e.fy += fy; e.fz += fz;
  e.tx += tx; e.ty += ty; e.tz += tz;
}
/** driveAid 머리: 지난 스텝의 기록을 0 으로 (칸은 그대로 둠) */
function aidClear(rec) {
  for (const k in rec) {
    const e = rec[k];
    e.on = false;
    e.rb = null;
    e.fx = e.fy = e.fz = e.tx = e.ty = e.tz = 0;
  }
}
const _tiltUp = new THREE.Vector3(); // tiltDeg 전용 (driveBalance 의 _v1 과 겹치지 않게)
// R2′ 운동 사슬 전용 임시값 (다른 함수의 임시 벡터와 겹치지 않게)
const _cv1 = new THREE.Vector3();
const _cw = new THREE.Vector3();
const _cq1 = new THREE.Quaternion();
const _cq2 = new THREE.Quaternion();
const _cq3 = new THREE.Quaternion();
const _v5 = new THREE.Vector3();
const _mapAim = new THREE.Vector3(); // driveSword: 자세 지도 방향 사본(follow-through 뒤처짐 계산)
const _lagB = new THREE.Vector3(); // WA2-2 follow-through 뒤처짐 각
const _lagC = new THREE.Vector3();
const _cr1 = new THREE.Vector3(); // 보정 v2 ① 날 맞춤 scratch
const _cr2 = new THREE.Vector3(); // 사람 관절 범위: 아래팔 경첩 축(세계)
const _cq = new THREE.Quaternion();
const _ct1 = new THREE.Vector3(); // 보정 v2 corrTrunkTurn (순서 결합)
const _vBlk = new THREE.Vector3(); // 2:2 blockDistance
const _ct2 = new THREE.Vector3();
const _ct3 = new THREE.Vector3();
const _ct4 = new THREE.Vector3();
const _au1 = new THREE.Vector3(); // armU
const _au2 = new THREE.Vector3();
const _cs1 = new THREE.Vector3(); // 보정 v2 corrScale (반지름 유도)
const _cs2 = new THREE.Vector3();
const _cs3 = new THREE.Vector3();
const _cs4 = new THREE.Vector3();
const _csG = {}; // corrScale 의 guardAt 결과 (guardPose.nearest 를 건드리지 않게 따로)
const _finB = {}; // 보정 v2 마무리 명령 (finishAt): 몸
const _finH = {}; // 보정 v2 마무리 명령 (finishAt): 손·칼끝 (driveSword 한 번 안에서 손 → 칼끝이 같은 값을 읽는다)
const _wi1 = new THREE.Vector3(); // 보정 v2 쉼 무게: 옛 보정 손 목표 (driveSword)
const _wi2 = new THREE.Vector3(); // 보정 v2 쉼 무게: 옛 보정 칼끝 방향 (driveSword)
const COS_ROLL = Math.cos(HUMAN.forearmRoll * HD);
/** 칼 면 목표 t(단위, 칼에 수직)가 아래팔 돌림 범위 밖이고 −t 는 안이면 뒤집는다  */
function rollSide(t, zf) {
  if (t.dot(zf) < COS_ROLL && -t.dot(zf) >= COS_ROLL) t.negate();
}
const _ur = new THREE.Vector3();
const _urq = new THREE.Quaternion();
const _axis2 = new THREE.Vector3();
const _qt = new THREE.Quaternion();
const _c1 = new THREE.Vector3();
const _c2 = new THREE.Vector3();
const _c3 = new THREE.Vector3();
const _c4 = new THREE.Vector3();

/** 점 (px,pz) 에서 선분 (ax,az)-(bx,bz) 까지 거리 (수평면) */
function distToSegment2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const _axis = new THREE.Vector3();
const _v2d = new THREE.Vector2();
// 지형 무대 발목 목표용 (applyPose — 지형 없으면 쓰지 않는다)
const _terrainNormal = new THREE.Vector3();
const _terrainTilt = new THREE.Quaternion();
const _terrainShin = new THREE.Quaternion();
const _terrainFoot = new THREE.Quaternion();
