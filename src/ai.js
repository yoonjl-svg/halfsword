import { STAMINA } from './config.js';
// ─────────────────────────────────────────────────────────────
//  상대 AI: 사람 검객처럼 싸운다
//
//  AI도 플레이어와 똑같이 "손 목표 위치(패드)"와 "이동 방향"만 조종한다.
//  손은 사람 손 빠르기로만 움직이고, 칼과 몸은 물리가 움직인다 (순간이동 칼질 없음).
//
//  좀비처럼 달려들지 않는다. 리히테나워 검술의 기본을 따른다:
//   1) 간격(Mensur): 상대 칼이 닿지 않는 거리 바로 밖에서 간을 본다. 잔걸음으로 들어갔다 빠졌다,
//      옆으로 돌며 자세를 바꾼다(지붕·황소·쟁기·긴 자세·바보). 서두르지 않는다.
//   2) 빈틈(Blöße): 상대가 헛친 뒤 칼이 길 밖에 있을 때, 간격 안으로 걸어 들어올 때, 비틀거릴 때,
//      자세가 한쪽을 비워 둘 때 → 그 빈틈을 노리는 기술을 골라, 한 걸음 내디디며 친다.
//      친 뒤에는 물러나거나(Abzug), 막혔거나 맞았으면 이어서 친다(Nachschlag).
//   3) 막기: 상대가 치러 오면 난이도에 따라 물러나 헛치게 하거나, 칼을 들어 막거나,
//      같은 순간에 맞받아 베어(Indes) 막으면서 친다. 막은 뒤엔 되받아 친다(Nach).
//   4) 속임수(Fehler), 성격(사람마다 다른 간격·자세·기술 취향), 줄어드는 인내심(판이 늘어지지 않게),
//      다쳤을 때의 판단(피를 더 흘리면 서두르고, 상대가 더 흘리면 기다린다).
//
//  반응 시간: AI는 상대를 reaction초 늦게 본다 (ai_sense.js). 이 물리에서 베기는 시작부터 닿기까지
//  0.3초쯤이라, 보고 나서 막기는 거의 늦다 → 사람처럼 "치려는 낌새"(칼을 들며 간격으로 들어오는 것)를
//  먼저 읽고 물러나거나 먼저 쳐야 한다. 그래서 간격 지키기가 가장 중요한 방어다.
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { AI_LEVELS, AI_PROFICIENCY, ARENA, BODY, SKILL, CLOSE, GAIT, SECRET, BIND, DRYPATH, UNIQUE_ASSIST as UA, SCHOOL_PASSIVE, TEAM_FIGHT, realS, realRate, TIME, THRUST, AI_THRUST_DEF, AI_TAP_LINE, IB_LINK, MINDSET } from './config.js';
import { linkStart, linkEnd, bridgePlan, bridgeStep, techDir, linkBoost } from './iberian_link.js'; // AI 이어 돌리기 (11/14 — 사장님 '모두 본판에 넣어 ai에게도 똑같이 적용해')
import { ibInit, ibAfter, ibTick, ibCircle, ibSide, ibFeetV, ibWatch, ibSidePost, ibFwdPost } from './ai_plan_ib.js'; // 유파 플랜 2 단계 이베리아 (11/14 — 플랜 표 ib 표식일 때만 this.ibPlan · 셈은 그 파일)
import { readInit, readTick, readNeed, readFeetV, readTechK, readChainK } from './ai_read.js'; // 3 단계 수 읽기 그릇 (11/14 — 플랜이 있는 몸만 this.read · 셈은 그 파일)
import { Senses } from './ai_sense.js';
import { padDist, WATCH_GUARDS } from './ai_techniques.js';
import { TRADITIONS, traditionOf } from './schools.js'; // 패시브 고유 동작 목록 (10/9 — TRADITIONS[유파].passives)
import { resolveSwordArt } from './sword_art.js'; // 검술 풀이: 유파 꾸러미·라이브러리 병합·간격을 한 곳에서 (10/8 ① 구조)
import { schoolPassiveOn } from './school_passive.js'; // 유파 패시브 스위치 (10/21 — 이베리아 손목 힘 · 나머지 넷은 fighter.schoolPassive)
import { closeStartD, bargeHeld, nearHilt } from './close_hold.js'; // 밀치기 시작 거리 (11/14 — AI 는 CLOSE.startAI)
import { beginFlowRecovery } from './nagashi_recovery.js'; // 칼끝 돌려 빼기 심화 · 헛누름 AI 몫 — 상대 두 팔 늦춤 (10/31)
import { aiUniqueStages, aiStageOpen, PLAYER_UNIQUE, specialShare, rdReleaseOpt, altibShot, altibAfter, tapArt } from './unique_assist.js'; // 숙련도 거르기 (10/13): 고유 동작·패시브 단계 표 한 곳
import { installCover } from './frames.js'; // 유파 막기 자리 몸꼴 덧씌우기 (10/11 중국 — schools.js parryCover)
import { MEASURED } from './weapon_measured.js';
import { fieldOf, foeHidden } from './field.js'; // 지도 꼴 (11/21 — 원 무대 · 생사전 전용 맵): 울타리 띠 · 디딜 수 없는 곳 · 벽 너머 상대 (12/13)
import { routeThroughField } from './field_route.js'; // 생사전 전용 맵: 상대가 물 · 벽 너머면 길목 머리 점으로 스틱 방향만 (원 무대는 아무 일 없음)
import { routeAroundStageObstacle, obstacleSegmentBlocked, OBSTACLE_ROUTE } from './arena_obstacle.js'; // 잠든 습지 가운데 석상: 막힌 길이면 스틱 방향만 둘레로 (석상 없는 무대는 아무 일 없음)
import { avoidEtnaLava } from './terrain_navigation.js'; // 화산섬 용암: 내리막 자발 이동·기술 걸음만 돌리거나 취소 (지형 없는 무대는 아무 일 없음)
import { profBody, deVitalityK } from './prof_body.js'; // 숙련도별 몸 값 (11/17 E — config PROF_BODY)
import { wetlandWetness, WETLAND_RIM, WETLAND_CORE_SPEED } from './wetland_ground.js'; // 마른 길을 아는 AI (라트나 · 잠든 습지만 — 아래 dry* · config.js DRYPATH): 물리와 같은 젖음 지도
import { Emotions, emoMods } from './emotions.js';
import { gunAI } from './gun.js';
import { lowFinishPosture, lowFinishContinuing } from './finish_entry.js'; // 낮은 상대 진입 (10/12)
import { cleaveFinish, cleaveFoe } from './finish.js'; // AI 마무리 탭 (11/22 — finGo · finPosture: 사람 탭과 같은 문)
import { aiVitalCandidate, aiVitalPrepare } from './vital_target.js'; // 약한 자세 겨눔 (10/12)
import { requestInstant, requestIai, requestSweep, requestCombo, requestArtReturn, requestArtRedondo, requestArtThrust, iaiReadyPose, startLunge, iaiBusy, snapAim } from './secret_instant.js'; // 일본 비기 순간 베기 (10/10) · iaiBusy 고노센 경계 — 상대 발도에 베였나 (10/25)
import { windStart, windEnd, windRopesBack, windLoopOf } from './iberian_redondo.js'; // AI 풍차 베기 감기 (10/31 08:xx — UNIQUE_ASSIST.rdAiWind · 사람과 같은 감기 · 내려침)
import { parrySlotOf, bindGain, secretVal, threatNow, foeRecentTipE, secretEvent, secretCond, chainRange, firstHitOk, BindCount, bladesTouch, IaiArm, montanteFlowSeq, flowGate, FLOW_GATE_MAX, bindTouch, pressStep, gnsEnterLine, gnsOutside, gnsUser, gnsBlockOf, gnsArmTick, gnsMoving, gnsHumanUnsettled, armHold, secretSpent, useSecret, gnsHumanMoving, foeRecentTipSp, gkCooling, gkCoolFrom, secretCostOf } from './secret.js'; // 유파 비기 조건 — 플레이어 창과 같은 함수 (10/9 플레이어 비기) · pressStep 모르트슐라크 누르기 셈 (10/24) · gnsEnterLine · gnsOutside 고노센 들어옴 (10/25 — SECRET.gnsEnterAI 일 때만)
import { mordHeadReach } from './mordschlag.js'; // 모르트슐라크 AI (10/24): 창 안에서 상대 머리가 칼자루 길에 닿나
import { aiPickup } from './pickup.js'; // 떨어진 칼 줍기 — AI 몫 (11/05)
import { itEdgeGrant, itEdgeOk, itEdgeOn } from './italian_outbox.js'; // 칼 우위 (헛누름) · 리솔루토 창 문 (11/14)
import { RisolutoWatch, lungeGapOk, bladesNear, foeStep } from './italian_risoluto.js'; // AI 안다레 리솔루토 (11/14 사장님 '리솔루토도 쓰게해' — 사람과 같은 셈 · risoTick)
import { gyeoksalComboOpt } from './skill.js'; // 동방 격살 AI 몫 (11/14 사장님 '동방도 격살 쓰게 해') — 사람과 같은 한 칼 덧칸 (판정 · 사냥 겹 빠르기 · 잔상)
import { huntN } from './cn_hunt.js'; // 동방 격살 AI 쓸 때 — 상대에 쌓인 사냥 겹 (11/14)
import { AI_PLAN } from './config.js'; // 유파 AI 기본 전투 흐름 (11/14 — 설계안 docs/design/ai_school_baseline_2026-11-14.md §9)
import { planFor, tiltOf, luckOf, bandOf, distErrWidth, judgePhase, seenStep, planStats, digStats, itInqP } from './ai_plan.js'; // 국면 판정 · 유파 플랜 · 숙련도 띠 (플랜 없는 유파는 안 부름)
import { jpInit, jpNeed, jpStill, jpTechK, jpVoid, jpSeeThreat, jpGuardChance, jpRead, jpTsubame, jpGnsFeet, jpGnsHold, jpGnsIgnore, jpGnsKeep, jpGnsSeat, jpGnsVoid, jpGnsVoidFeet, jpGnsPrep, jpGnsDrawHold, jpArmRead } from './ai_plan_jp.js'; // 2 단계 일본 플랜 몫 (11/14 — ai.planJp 일 때만)
import { iaiSeated, drawStart, drawLog } from './iai_obi.js'; // 11/16 뽑기 — 칼집에 든 채 공격 · 막기는 SECRET.gnsDraw 초 뽑은 뒤 (사람과 같은 셈)
import { cnInit, cnTick, cnHoldM, cnNeed, cnTechW, cnFeint, cnCircle, cnMeet, cnNext, cnWant, cnDive, cnDiveTick, cnGuardChance } from './ai_plan_cn.js'; // 동방 플랜 (2 단계 · 11/14 — this.planCn 이 있는 몸만 부름)
import { bwStiff, bwAtkStart, bwAtkEnd, bwAtkDrop } from './burst_whiff.js'; // 뒤 박차기 헛침 경직 (11/19 [사장님 결정] — 사람 · AI 같은 규칙 · 굳은 동안 막기 · 공격 · 걸음 없음)
import { deInit, deCloseCfg, deHoldM, deStickK, deDigTry, deFeet, deBack, deBeat, deRead, deNachTick, deReserve, deCueTick, deKnee, deLeaveTick, deNachKeep } from './ai_plan_de.js'; // 3 단계 독일 플랜 몫 (11/14 — ai.planDe 일 때만) · 11/19 띠 높음 칼 든 낌새 · 뒤 칼 · 누르는 동안만 비기 기력 · G6 무릎 꺾기 뒤 끝내기
import { DIG_PROTO, AI_ARC, PHYSICS, GUARD_LINE } from './config.js';
import { icpArm, icpAim, coverTech, icpStats, discHold, anticAim, anticRoll, swingMark, swingTurn } from './ai_intercept.js'; // 막기 2.0 읽기 묶음 (11/17 — config AI_INTERCEPT · [사장님 11/17 결정] 기본 판): 가로막기 · 덮는 맞받기 · 공격 절제 · 미리 줄 닫기 · 새 휘두름
import { msTick, msLine, msChainWant, msHold, msFeetV, msWdEnd, msInsideHold, msAttackStart, msTempoFeet, msWindupFeet, msRead, msDebanaOpen, msDebanaTry, msDebanaTick, okoriStart, okoriFrom, okoriTick, okoriEnd, okoriBody, okoriHold, okoriCue } from './ai_measure.js'; // 간격과 박자 · 오코리 (11/17 — config MEASURE · OKORI · [사장님 11/17 결정] 기본 판)
import { nearGuard, guardsOf, lineW, readGuard, glStats } from './guard_line.js'; // ③ 자세 → 칼길 (11/17 — config GUARD_LINE · [사장님 11/17 결정] 기본 판): 보이는 손 자세 → 기술 무게 · 상대 자세 → 미리 덮을 줄
import { aiKitOf } from './skill_tree_data.js'; // AI 숙련도 = 칸 (11/16 — config AI_KIT · 무기가 바뀌면 kitRefresh)
import { thrustTell } from './thrust_tell.js'; // 찌르기 낌새 눈 (11/15 — 사장님 11/16 묶음 P) // 짧은 칼 파고들기 (11/14 — A 기본 켬 · B · C 시제품 기본 끔 · src/dig_proto.js) · 동방 보법 회피 편섬 (11/15 — 시제품 기본 끔)
import { cnAiTurn } from './cn_step.js'; // 동방 보법 회피 편섬 (11/15 — 偏閃奏進 꺾는 스틱)
import { digProtoOn, digRecoverReach, digStepIn, digTechW, digKeepWant, digWallNeed, digFeet, digWeight, digMix } from './dig_proto.js';
import { freeInit, freeBeat, freeBeatOnWay, freeNeed, freeStepIn, freeAfter, freeFeet, freeStrike, freePress, freeBackK } from './ai_plan_free.js'; // 무유파 플랜 (3 단계 · 11/14 — this.planFree 가 있는 몸만 부름)
import { mindOf, mindInit, mindStay, mindTick, mindAggr, mindPatienceT, mindNeed, mindOppK, mindAnsK, mindMargin, mindGap, mindStakes, mindTechW, mindChain, mindCircle, mindCircleOut, mindSideK, mindSide, mindCreep, mindGive } from './ai_mindset.js'; // 유파 마음가짐 (11/18 — 다섯 항목 점수 → 손잡이 · 집요함 = 상대 상태에 따라 넷을 옮기는 폭 · 값 표 schools.js SCHOOL_MINDSET · 마음가짐이 없는 몸은 옛 셈)
import { supportFeet, mateSepX, laneFree, supportOpp, shoveToMate, supportChain, sweepOf, sweepW } from './team_support.js'; // 서포트 (11/19 사장님 '동방과 독일이 서포트에 강하고 이베리아가 서포트에 특별히 도움 안 되는 걸로 하자' — 셋 이상 판의 me.foes 갈래 안에서만 · 판단만)
import { laneHold, senseFeet, outSkill, busyFoe, ambushOpp, shieldOpp, teamStats, huntFree, ambushHold } from './team_sense.js'; // 무리 싸움 판단 (11/18 — 셋 이상 판의 me.foes 갈래 안에서만 부름 · 1:1 은 안 탐)
import { aiRunFeet } from './ai_run.js'; // AI 뛰기 (11/19 사장님 '뛰기 AI에도 넣고 무리 싸움에 먼저 넣어.' — 셋 이상 판만 · 뛰는 셈은 사람과 같은 src/run.js)
import { loneFeet, manyW, manyMul } from './ai_lone.js'; // 혼자 싸움 판단 (11/19 사장님 '고수 한 명이 하수 두 명을 이기는 방법은 존재해야' — 셋 이상 판만 · 판단만)

// 공포 떨림의 최대 크기 (m, 공포 세기 1일 때 손 위치 잔떨림). 눈에 더 띄게 하려면 올린다 — moveHand() 참고
const FEAR_TREMOR = 0.03;

const clamp = THREE.MathUtils.clamp;
/** 2:1 숙련도 몫 0 ~ 1 (config TEAM_FIGHT.lever.prof — 셋 이상 판의 AI 만 읽음) */
const teamSkill = (p) => clamp(((p ?? 0) - TEAM_FIGHT.lever.prof[0]) / (TEAM_FIGHT.lever.prof[1] - TEAM_FIGHT.lever.prof[0]), 0, 1);
/** g 가 me 를 겨눠 치는 중인가 (targeting.js isAttacking 과 같은 셈 — 순환 import 를 피해 여기 둠) */
const foeAttackingMe = (g, me) => g.foe === me && (g.aiCtl ? g.aiCtl.mode === 'attack' || !!g.aiCtl.secretRun : !!g.stamina?.attacking || !!g.skill?.swinging || !!g.skill?.tap);
/** g 의 칼끝 거리 (targeting.js reachOf 와 같음) */
const reachOfFoe = (g) => g.aiCtl?.M?.reach ?? g.swordArt?.measure?.reach ?? 1.8;
const rand = (a, b) => a + Math.random() * (b - a);
/** 이탈리아 런지 찌르는 상대인가 (config AI_THRUST_DEF — 11/05 · THRUST.itLunge 를 쓰는 몸) */
const lungeFoe = (f) => f?.swordArt?.tradition === 'italian';
/** AI 가 어림하는 상대 칼 닿는 거리의 바탕 = 무기 간격 + 0.05 · 런지 찌르는 상대면 + AI_THRUST_DEF.lungeReach (기본 0 = 지금 그대로) */
export const foeReachBase = (foeM, f) => { // 시험이 읽음 (tools/sim/jp_strength.test.mjs)
  let b = foeM.reach + 0.05;
  return AI_THRUST_DEF.lungeReach > 0 && lungeFoe(f) ? b + AI_THRUST_DEF.lungeReach : b;
};
// 표준 시간 (10/25 22:3x — config.js TIME): AI 판단 박자 · 막기 · 물러남 · 걸쇠 · 눈의 기억은 실제 초로 적고 한 번 게임 초로 바꾼다 (realS).
//  몸 · 칼 움직임 시간(기술 걸음 STEP_T · 따라 지나감 0.3 · 내딛기 늦춤 0.04 · 떨림 박자 · 비기 동작 단계)은 그대로 — 지금 빠르기가 표준.
const DEF_T = realS(0.65); // 막기 한 번의 길이 (parry_button.js 와 같은 수)
const DEF_SEIZE = realS(0.4); // 막는 중 남은 시간이 이 밑이면 붙잡기도 본다
const DEF_MIN = realS(0.35); // 공격이 지나갔으면 남은 시간이 이 밑일 때 되받거나 물러난다 (막기 최소)
const LOCK_T = realS(0.5); // 패시브 걸쇠 · 미룬 패시브 남은 시간
const EV_REARM = realS(0.3); // 낌새 · 상대 사건이 이만큼 그치면 다시 본다 (secret.js 와 같은 수)
const QUIET_T = realS(0.12); // 위협이 이만큼 없고 손이 멎으면 '공격이 지나갔다' (parry_button.js 와 같은 수)
const NEW_THREAT_T = realS(0.25); // 잠깐 조용했다가 다시 오면 새 공격으로 보는 틈 (parry_button.js 와 같은 수)
const CALM_T = realS(2); // 대치: 위협 없이 이만큼 지나야 '조용히 맞섬' (패시브 standoff)
// 특수 공격 AI 몫 (사장님 10/29 19:4x 'AI의 모든 쿨타임은 사람과 맞춰.' — UNIQUE_ASSIST.specialCooldown · specialCoolFrom · 사람 unique_assist.js cooling 과 같은 수 · 같은 셈):
//  사람 표 칸 special 다섯(제비 베기 · 칼끝 돌려 빼기 · 날개 접기 · 겹치기 · 풍차 베기)의 이름 = AI 기술 길 이름(제비 베기 · 겹치기 · 머리 위 돌려 베기 강화동작 — 왼 가로베기 자리) ·
//  속임 꼴 고유 동작(날개 접기 · 칼끝 돌려 빼기 — schools.js *_UNIQUE feint) · 패시브(겹치기 · 빼서 찌르기 cavazione — 같은 이름 · 되받아 치기 kaeshi — 그 기술이 제비 베기)
const SPECIALS = new Set(Object.values(PLAYER_UNIQUE).flat().filter((e) => e.special).map((e) => e.name));
const SPECIAL_FEINT = new Map(Object.values(TRADITIONS).flatMap((T) => (T.unique ?? []).filter((u) => u.feint && SPECIALS.has(u.name)).map((u) => [u.feint.name, u.name])));
const D2R_UB = Math.PI / 180;
/** 고유 동작 강화의 몸 표 (11/19 A7 — 사람 unique_assist.js PLAYER_UNIQUE 의 body · bodyMirror): 유파 → (AI 기술 이름 = 표 path ?? name → 칸) */
const UNIQUE_BODY = new Map(Object.entries(PLAYER_UNIQUE).map(([tr, list]) => [tr, new Map(list.filter((e) => e.body).map((e) => [e.path ?? e.name, e]))]));
const FEINT_KEY = { cavazione: 'cav', lianchi: 'lian' }; // 속임 꼴 탭 고유 동작 (칼끝 돌려 빼기 · 날개 접기) → unique_assist.js tapArt 열쇠
const FEINT_ART = new Map(Object.values(TRADITIONS).flatMap((T) => (T.unique ?? []).filter((u) => u.feint && FEINT_KEY[u.name]).map((u) => [u.feint.name, FEINT_KEY[u.name]]))); // 속임 이름 → 사람과 같은 운동학 칼 (11/19 A9 — artGo · 가짜 칼 뒤)
/** 패시브 P 가 특수 공격의 AI 몫이면 그 이름 (같은 이름 · 그 기술 · 그 속임) — 아니면 null */
const passiveSpecial = (P) => (SPECIALS.has(P.name) ? P.name : [].concat(P.do?.tech ?? []).find((n) => SPECIALS.has(n)) ?? (P.do?.feint ? SPECIAL_FEINT.get(P.do.feint) ?? null : null));
const STEP_T = 0.3; // 기술 걸음 'strike'(유파 고유 동작 step 칸): 닿는 거리여도 내딛는 시간 (보통 내딛기의 최대와 같다)
// 느긋한 틈 (startAttack why): 빈틈을 보고 골라 든 공격 — 준비 자세를 보통 빠르기로 잡는다. 나머지 why(recover · press · stepin · counter · riposte · shove · stop · windup · follow · finish · 패시브 까닭 …)는
//  빠른 틈(this.quick — 그 순간을 놓치지 않게 빠르게 친다). 풍차 베기 AI 몫(10/31 13:4x — rdSkipWhy)도 같은 셈으로 빠른 틈을 가른다
const SLOW_WHY = new Set(['patience', 'open', 'weak', 'offbalance', 'drill']);
/** ① 칼끝 틈 건너기 (11/15 — AI_ARC.gap): 긴 칼 앞 내 칼끝 밖에서도 여는 공격 까닭 — 상대가 헛친 틈 · 무너짐 · 들어옴 · 받아 친 틈 · 이어 치기 · 파고들기(헛친 뒤) · 偏閃奏進 */
const GAP_OPEN = new Set(['recover', 'finish', 'offbalance', 'stepin', 'counter', 'riposte', 'follow', 'stop', 'dig', 'dive', 'ambush']); // ambush: 무리 싸움 판단 기습 (11/18 — 셋 이상 판만 · 겨눈 상대가 내 동료와 붙어 칼이 그쪽에 있음)
// 막기 2.0 공격 절제 · 간격과 박자 깊은 안 참기 (11/17)가 참지 않는 공격: 상대가 헛친 뒤(Nach) · 무너짐 · 들어옴 · 드는 순간(Vor) · 맞받기 · 되받기(Indes) · 이어 치기 · 몸으로 미는 틈 · 쳐내기 · 파고들기
const DISC_OPEN = new Set([...GAP_OPEN, 'windup', 'press', 'shove', 'beat']);
// ③ 자세 → 칼길 (11/17): 공격 직전 자세 한 박자를 거치는 공격 = 간 보기에서 고른 느긋한 틈 (SLOW_WHY 에서 헛스윙 연습 뺌 — 빠른 틈은 지금 손 자리에서 곧장)
const GL_BEAT_WHY = new Set([...SLOW_WHY].filter((w) => w !== 'drill'));
// 무리 싸움 판단 칼길 비우기 (11/18 — 셋 이상 판만)가 미루지 않는 공격: 막기에서 나온 맞받기 · 되받기 · 달려드는 몸 맞받기 (설계 §3-1 '막기 · 맞받기는 그대로')
const LANE_FREE = new Set(['counter', 'riposte', 'stop']);
/**
 * ① 칼끝 틈 건너기 (11/15 — AI_ARC.gap · 앞서 사장님 '상대 무기가 나보다 길 때의 대처 전략으로 모든 ai에게 기본으로'): 상대 칼끝 어림이 내 칼끝보다 gap 넘게 길고 내 칼끝 밖이면
 *  보통 공격을 띠 기울기 몫으로 참음 — AI_PLAN.beat 마다 한 번 굴림(같은 박자 안 거듭 부름은 같은 답). 참으면 true · 칼끝 · 거리를 모르는 몸(시험 몸)은 false
 */
function arcGapHold(ai) {
  if (!(AI_ARC.gap > 0) || !(ai.foeReach - ai.M?.reach > AI_ARC.gap) || !(ai.d > ai.M.reach)) return false;
  const t = ai.sense?.t ?? 0;
  if (!(t - (ai.gapT ?? -Infinity) < AI_PLAN.beat)) {
    ai.gapT = t;
    ai.gapOk = Math.random() < tiltOf(ai.proficiency ?? 2);
  }
  return ai.gapOk;
}
// 무기별 간격 실측표(MEASURED)는 weapon_measured.js 한 곳에 있다 (10/8 ① 구조 — 전엔 이 파일과 schools.js MEASURES 두 벌).
//  간격을 무기에 맞춰 늘이고 줄이는 일은 sword_art.js 가 한다. 옛 이름 MEASURED 는 여기서도 그대로 내보낸다 —
//  도구(proto_weapons·r2p_ai_*·shove_check)가 이 이름으로 읽고 고쳐 쓴다(같은 객체)
export { MEASURED };

// 감정 판정(Emotions)·텀 상수·고유 능력 배율표는 emotions.js 에 (플레이어와 같은 규칙)
const COVER_LINES = ['highL', 'highR', 'highC', 'lowL', 'lowR']; // coverFor 가 돌려주는 막기 줄 (withdraw — coverLine)
// 2:2 (10/29 — setFoe): 상대마다 따로 두고 바꿀 때 맞바꾸는 칸 — 눈 · 상대 간격 어림 · 지난 아픔 · 위협 걸쇠(번호 · 읽기 굴림 · 낌새) · 다가옴 · 몰아침 · 고노센 경계 · 늦게 본 모습
const PER_FOE = ['sense', 'foeM', 'foeReach', 'foeBrokeM', 'prevFoePain', 'threatId', 'threatSeen', 'readRollId', 'readRollOk', 'preArmed', 'preOff', 'noThreat', 'foeClosing', 'foeAggro', 'gnsW', 'lastSeen', 'swDir', 'anArmed', 'anOff']; // swDir · anArmed · anOff — 막기 2.0 새 휘두름 · 미리 줄 닫기 (11/17)

/**
 * 뽑기 걸쇠 (11/16 사장님 '고노센을 쓰지 않고 칼을 뺄 때도 시간이 강제로 들게 하자. 그 시간엔 당연히 공격이나 막기 불가.' — SECRET.gnsDraw · iai_obi.js · AI startAttack · respond):
 *  뽑는 중이면 true(공격 · 막기를 열지 않음 — 거절 셈) · 칼이 칼집에 든 채(iaiSeated)면 뽑기를 걸고 true · 아니면 false. 끝나면 보통 길로 다시 고름(낡은 판단은 버림 — 사람 탭은 하나 쥐어 냄)
 */
function drawGate(me, why) {
  if (me.iaiDraw) {
    if (!me.iaiDraw.lockSeen) (me.iaiDraw.lockSeen = true), drawLog(me).refused++; // 뽑기 하나에 한 번 셈
    return true;
  }
  if (!iaiSeated(me)) return false;
  return drawStart(me, why);
}

/**
 * 공격 문 (AI.startAttack 첫머리 — 11/17 ③ 자세 → 칼길의 공격 직전 자세 박자가 박자 앞에서도 묻도록 따로 뺌 · 셈 · 차례 그대로 · 모듈 함수 — 시험이 startAttack 을 맨 객체로 부름): 이 공격을 지금 못 열면 true.
 *  칼 없음 · 기력 · 뽑기 · 칼끝 틈 건너기 · 공격 절제 · 간격과 박자 깊은 안 · 독일 파고들기 · 칼 씨름 무너짐 · 붙은 거리(손잡이 찍기)
 */
function atkGate(ai, why, opt = {}) {
  if (bwStiff(ai.me)) return true; // 뒤 박차기 헛침 경직 (11/19): 굳은 동안 어떤 공격도 시작하지 않음 (비기 · 이어 치기 · 패시브 모두)
  if (!ai.me.armed || ai.me.stamina.exhausted || (ai.staminaRest)) return true; // 칼이 없으면 칠 수 없다
  if (foeHidden(ai.me, ai.foe)) return true; // 성벽 안뜰 (12/13 사장님 'ai들이 실제 벽으로 인식 못 하는 듯'): 벽 · 문루 탑 너머(안 보이는) 상대에게는 어떤 공격도 시작하지 않음 — 시야 막이가 없는 판은 아무 일 없음
  if (ai.planJp && !opt.secret && jpGnsDrawHold(ai)) return true; // 일본 고노센 (11/19): 칼집에 든 준비 — 뽑는 0.6 s 동안 상대가 한 걸음에 닿을 거리면 뽑아 치지 않음 (준비를 지킴 · 비기 셈이 냄 · 조용한 상대 gnsWait 뒤엔 거둠)
  if (drawGate(ai.me, 'attack')) return true; // 11/16 뽑기 (SECRET.gnsDraw): 칼집에 든 채면 먼저 뽑음 · 뽑는 동안 공격 없음 — 끝나면 다시 고름
  if (!opt.chain && !opt.secret && !opt.passive && !opt.drill && !GAP_OPEN.has(why) && arcGapHold(ai)) return void (ai.stats.arcGap = (ai.stats.arcGap ?? 0) + 1), true; // ① 칼끝 틈 건너기 (11/15): 긴 칼 앞 내 칼끝 밖 보통 공격은 띠 기울기만큼 참음
  if (!opt.chain && !opt.secret && !opt.passive && !opt.drill && !DISC_OPEN.has(why) && discHold(ai)) return true; // 막기 2.0 공격 절제 (11/17 — ai_intercept.js discHold): 준비된 상대 칼끝이 내 줄이면 새 공격을 띠 기울기만큼 참음
  if (!opt.chain && !opt.secret && !opt.passive && !opt.drill && !DISC_OPEN.has(why) && msInsideHold(ai)) return true; // 간격과 박자 (11/17 — ai_measure.js): 선 깊이 안에서 칼이 자유로운 채 새로 여는 공격은 띠 기울기만큼 참음 (참 빈틈은 그대로)
  if (ai.me.foes && ai.me.teamSense && !opt.chain && !opt.secret && !opt.passive && !opt.drill && !LANE_FREE.has(why) && !laneFree(ai) && laneHold(ai)) return true; // 무리 싸움 판단 칼길 비우기 (11/18 — 셋 이상 판만): 동료가 내 칼 부채꼴 · 나 → 상대 사이면 새 공격을 미룸 (막기 · 맞받기 · 되받기는 그대로)
  if (ai.planDe && ai.deDig.t > 0 && !opt.secret) return true; // 독일 파고들기 (3 단계 11/14): 건 동안(digT)은 새 공격을 미룸 — 박찬 두 걸음이 공격 걸음에 덮여 버려지지 않게 · 끝나면 그 자리에서 밀치기 · 공격 고르기 그대로
  // 붙은 거리 규칙 AI (11/14 — CLOSE.startAI · close_hold.js): 묶인 동안(내 밀치기든 상대가 나를 민 밀치기든 — 맞밀기로 둘 다 묶임) 공격 안 함 ·
  //  칼자루만 거리(가슴 사이 ≤ startAI)에선 공격 대신 손잡이 찍기 · 모르트슐라크는 이 문을 안 거침(mordTick → mordGo — 창 press.win 안에서만 · 사장님 11/22 '비기가 우선' — 사람 closeInputGate mordThru 와 같음)
  if (ai.me.ringHit) return true; // 칼 씨름에 무너진 동안(11/14 — de_dirty.js ringStep · 0.6 s) 공격을 시작하지 않음 (기본 끔이면 ringHit 이 없음)
  const held = bargeHeld(ai.me.barge) || bargeHeld(ai.foe?.barge);
  if (held || nearHilt(ai.me)) {
    if (!held && ai.me.skill.pommel()) ai.stats.closePommel = (ai.stats.closePommel ?? 0) + 1;
    return true;
  }
  return false;
}

export class AI {
  /**
   * persona: 캐릭터마다 다른 개성을 주입한다 (characters.js). 안 주면(undefined) 예전과 똑같은
   * 무작위 성격의 "기본 AI"가 된다 (fights12.mjs 회귀 기준이 그대로 재현되도록, 값을 주지 않은
   * 항목은 전부 예전과 같은 rand() 호출로 채운다).
   *  persona.school: 유파 꾸러미 id (schools.js). 자세·기술·속임수·막기 자세·간격 상수를 여기서 읽는다. 안 주면 롱소드
   *  persona.level:  AI_LEVELS(난이도) 위에 덮어씌우는 값 (reaction·guardChance·counter·feint·read·strength 등)
   *  persona.proficiency: 숙련도 0~5 (10/13 — characters.js 가 { 유파: 숙련도 } 로 채운다, 숫자면 손에 든 무기 유파의 값). 손에 든 유파의 고유 동작 가운데
   *                  단계 ≤ 숙련도인 것만 쓰고, 비기는 5 에서만. 없으면 난이도 이름에서(AI_PROFICIENCY.ofLevel — normal = 2). levelName 은 실력 숫자 이름 그대로(인물은 숙련도에서 고른 것)
   *  persona.pers:   성격(this.pers) 위에 덮어씌우는 값. guardPref/techPref는 자세·기술 이름별로 부분 지정 가능
   */
  constructor(me, foe, levelName = 'normal', persona = null) {
    this.me = me;
    me.stamina.controller = this; // 공통 기력 장부의 방어 상태
    this.foe = foe;
    this.sense = new Senses(me, foe);
    me.aiCtl = this; // 강화동작 이점(10/21 — unique_assist.js strokeTechOf): 맞는 순간 지금 기술 이름을 읽는다 · 읽기만
    me.aiControlled = true; // AI 가 모는 몸 표시 (읽기 — 사람만의 입력 몫 · AI 몸 규칙이 가름 · 11/19 A12 부터 유파 걸음 칸은 사람 · AI 같음)
    this.persona = persona || {};
    this.planOn = !this.persona.planOff; // 유파 AI 개편 판 (11/14 — AI_PLAN.on · 재기 도구가 한 몸만 옛 판으로 둘 때 persona.planOff)
    // 근접 밀치기 (closeQuarters): 인물 칸(persona.close) · 유파 플랜 몸(11/19 E2 — AI_PLAN.shove · 독일 플랜은 deCloseCfg)이 스틱으로 민다. 플랜 없는 옛 판 AI 는 밀지 않는다
    if (this.persona.close || (this.planOn && AI_PLAN.shove > 0)) me.canShove = true; // 11/19 E2: 유파 플랜 몸은 모두 밀 수 있음 (AI_PLAN.shove — 사람과 같은 몸 · 언제 미는지는 closeQuarters 굴림)
    // 권총 사격 사이 쿨타임 배율을 인물이 따로 줄 때만 (persona.gunCooldownK — 지금 주는 인물 없음). 없으면 AI 권총 핸디캡 GUN.aiHandicapK 1.5(10/30 01:4x — 전 마야 시트 값)
    if (this.persona.gunCooldownK) me.gunCooldownK = this.persona.gunCooldownK;
    if (this.persona.close?.kind === 'kick') me.closeStepKind = 'pass'; // 랴오 발차기 = 뒷발이 지나 딛는 몸 부딪기 (발차기 명령·발 충돌이 없다)
    this.closeWant = false; // 밀기로 정함 (사건마다 한 번 rate 굴림)
    this.closeBind = false; // 칼이 맞물려 있나 (checkBind 와 같은 기하, 읽기만)
    this.closeIn = false; // 지난 스텝에 닿는 거리 안이었나 (E1 들어섬)
    this.closeInside = false; // 이번 스텝 닿는 거리 안 (moveFeet 스틱 덮어쓰기)
    this.closeWasBarge = false;
    this.closeShoves = 0; // 지난 스텝까지 본 me.shoves (같은 스텝에 발사·거절된 것도 끝으로 읽는다)
    this.closeEv = { E1: 0, E2: 0, E4: 0, won: 0, cut: 0 }; // 굴린 사건 수·이긴 수·이어 벤 수 (재기용)
    // 검술 풀이 (sword_art.js resolveSwordArt — 10/8 ① 구조: 전엔 이 자리에서 schoolOf + libSchool + 간격 늘이고 줄이기를 따로 했다. 값은 그대로):
    //  유파 꾸러미 = 인물이 고른 것(persona.school, 없으면 롱소드 = 독일) + 동작 라이브러리(본판 10/8)의 몸 틀·방식 기술 가중치·새 기술·속임수·간 보는 자세(끄면 그대로).
    //  간격 상수 (가슴과 가슴 사이 수평 거리, m): 꾸러미 measure 는 그 꾸러미를 잰 무기(대부분 롱소드)의 값이라, 칼이 그보다 짧거나 길면
    //  실측 비율만큼 줄이거나 늘린다 — 안 그러면 짧은 칼을 쥔 쪽이 롱소드 간격에서 공격을 걸었다가 정작 닿지도 못하고 상대 롱소드에만 맞는다
    //  (무기 밸런스 시뮬로 확인한 근본 원인). 인물 꾸러미(청강검·나뭇가지·복제품)는 measure 가 이미 그 무기 실측이라 같은 무기면 1배 그대로
    //  숙련도 (10/13): 손에 든 유파의 고유 동작은 단계 ≤ 숙련도인 것만 꾸러미에 (sword_art.js applySchoolArt) · 비기는 숙련도 5 에서만 (아래 this.secret)
    this.profSrc = this.persona.proficiency ?? AI_PROFICIENCY.ofLevel[levelName] ?? AI_PROFICIENCY.ofLevel.normal; // 숙련도 원본 (숫자 또는 { 유파: 숙련도 } — 무기가 바뀌면 칸 몫을 다시 셈 · kitRefresh)
    //  AI 숙련도 = 칸 (11/16 사장님 결정 — config AI_KIT · aiKit 를 넘기면 art.kit = 이 유파 숙련도의 사다리 칸 몫 · 유파 칸이 없는 무기는 null)
    const art = resolveSwordArt(me.weapon, this.persona, { proficiency: this.profSrc, aiKit: true });
    this.art = art;
    this.proficiency = art.proficiency; // 유파 몫: 손에 든 무기 유파의 숙련도 (고유 동작 · 비기 · schoolK · 패시브 · 흘림 문턱 · 마른 길 세기)
    // 사람 몫 (사장님 10/29 15:5x '반응은 본 유파 숙련도를 따르도록 해'): 인물의 본 유파 숙련도(characters.js aiAtProficiency → persona.mainProficiency) — 반응 시간(setLevel).
    //  인물이 아닌 AI(숫자 숙련도 · 난이도 이름만)는 지금처럼 위 값 — 그때는 둘이 같다
    this.mainProficiency = this.persona.mainProficiency ?? this.proficiency;
    // AI 칸 몫 (11/16 — config AI_KIT): 몸에 skillKit · 보법 I · 막기 I 을 사람과 같은 꼴로 (applyKit) · 칸 몫이 없으면(옛 판 · 유파 칸 없는 무기) kit null — 아래 모든 자리가 옛 숙련도 규칙
    this.applyKit(art.kit ?? null, art.tradition);
    //  유파 패시브 (손목 힘 · 나머지 넷): 칸 몫이 있으면 패시브 칸(독일 G9 · 이탈리아 I10 · 이베리아 B10 · 일본 J10 · 동방 C10) · 없으면 옛 숙련도 SCHOOL_PASSIVE.at 이상
    this.kitPassive(art.tradition);
    // 유파 막기 자리 (11/16 칸 몫): 막기 I 칸이 없는 칸 몫이면 무유파 막기 자리(사람 parry_button.js padOf — schoolParry false 와 같음) · 그 밖은 꾸러미 그대로
    this.school = this.kit && !this.kit.parry ? { ...art.school, parry: TRADITIONS.none.parry } : art.school;
    // 유파 막기 자리 몸꼴 (10/11 — schools.js TRADITIONS[유파].parryCover, 중국 · 독일 왕관 10/12): 막는 동안(mode 'defend', 피하기 아님)만 그 줄의 막기 자세로 손·칼끝·몸을 덮는다.
    //  14 자리 섞기에 넣으면 그 자리를 지나는 베기 길이 휘고 원전 꼴(가로 든 칼)이 섞여 사라져서 덧씌우기로 둔다(frames.js COVERS 와 같은 까닭). 칸 없는 유파는 아무것도 안 붙인다(바이트 그대로)
    //  11/16 칸 몫: 막기 자리 몸꼴은 막기 칸(parryCover — 독일 G4 왕관 · 이탈리아 I5 · 이베리아 B8 · 일본 J2 · 동방 C7)이 있을 때만(사람 parry_button.js 와 같음) · 쓰러져 머리 가리기(down — AI 몫 · 칸 밖)는 그대로
    const pc0 = TRADITIONS[art.tradition]?.parryCover;
    const pc = !pc0 || !this.kit || (this.kit.parry && this.kit.parryCover) ? pc0 : pc0.down ? { down: pc0.down } : null;
    if (pc) installCover(me, this, pc);
    this.icpCovers = pc; // 막기 가로막기 (11/17 — ai_intercept.js 후보: 그 줄 막기 자리 몸꼴) · 읽기만
    const baseM = this.school.measure;
    this.M = art.measure;
    // 10/8 17:00 (c): 이 몸이 R2′ 묶음(몸의 호)을 쓰면 칼이 더 멀리·일찍 지나가 간격을 BODY.r2pAiContact 만큼 당긴다(72 판 'all': contact 1.57 → 1.52 가 E 승 14 → 27, P 28 → 33). 묶음 없는 AI(기본 'player' 범위의 상대)엔 0 — 바이트 동일
    if (BODY.trunkArc > 0 && BODY.r2pAiContact) this.M = { ...this.M, contact: this.M.contact + BODY.r2pAiContact }; // 'player' 범위에선 시뮬의 AI 조종 P 에도 안 걸어 기준 sha 를 지킨다
    // 상대 칼 길이로도 따로 잰다: foeReach(아래)는 "내가 아니라 상대가" 닿는 거리를 어림하는 값이라, 내
    // 무기가 아니라 상대 무기 기준으로 스케일해야 한다 (짧은 칼을 든 쪽이 상대의 롱소드 간격을 실제보다
    // 가깝게 어림해 그대로 걸어 들어가는 일을 막는다)
    this.foeM = art.measureFor(foe.weapon);
    // TECH[].reach(기술마다 다른 "이 기술은 기본 간격보다 얼마나 더/덜 닿는가" 보정)도 롱소드로 잰
    // 값이라, 짧은 칼은 이 보정을 그대로 더하면 실제보다 더 닿는다고 착각한다(무기 PM 인수인계 문서
    // docs/weapons.md §5에 남아 있던 미해결 항목) — M.contact와 같은 비율로 같이 줄인다.
    // 무기 스펙에 techReachScale을 직접 정해 뒀으면 그 값을 그대로 쓴다 — 팔쉬온처럼 이 비율 그대로
    // 줄이면 다가서는 시간 계산이 너무 빡빡해져(공격을 걸다가 자꾸 시간 안에 못 붙어 물러서기만
    // 반복하는) 무기가 있어, 그런 무기만 따로 눅여 줄 수 있게 한다(무기 밸런스 시뮬로 확인).
    this.reachScale = !me.weapon || me.weapon.id === 'longsword' ? 1 : (me.weapon.techReachScale ?? this.M.contact / baseM.contact);
    // 3 단계 (11/14 — 설계 §2-4 어긋남 표 '권고대로' · AI_PLAN.levels): 인물 시트가 숙련도 표(AI_PROFICIENCY.levels)에서 고른 실력 이름이면 새 띠 표로 (3 = normal · 4 = hard) · 옛 판 · 다른 이름은 그대로
    const mp = Math.max(0, Math.min(6, Math.round(this.mainProficiency ?? 2)));
    this.setLevel(this.planOn && AI_PLAN.levels && levelName === AI_PROFICIENCY.levels[mp] ? AI_PLAN.levels[mp] : levelName);
    // 성격: 사람마다 다르다 (같은 난이도라도 판마다 다른 검객). persona가 정해 둔 값이 있으면 그대로 쓴다
    const P = this.persona.pers || {};
    // 유파 기질 (10/9 — schools.js *_TEMPER, docs/strike/school_temper_2026-10-09.md): 성격 칸의 기본 범위를 유파마다 둔다.
    //  [lo, hi] 면 rand 한 번, 숫자면 그대로. 유파에 없는 칸은 예전 기본값. 인물 값(P)이 늘 먼저 — 그때는 예전처럼 굴리지 않는다.
    //  rand 호출 차례는 예전 그대로(margin → aggr → circleDir → circleRate → rhythm → vor → patienceTime) → 독일·무유파 바이트 동일
    const TP = (this.planOn && this.proficiency === 0 ? TRADITIONS.none?.temper : TRADITIONS[this.art.tradition]?.temper) ?? {}; // 3 단계: 숙련도 0(무) = 기질은 무유파 범위
    const draw = (v) => (Array.isArray(v) ? rand(v[0], v[1]) : v);
    const guardPref = {};
    for (const g of this.school.guards) guardPref[g.name] = P.guardPref && g.name in P.guardPref ? P.guardPref[g.name] : rand(0.4, 1.6);
    const techPref = {};
    for (const t of this.school.tech) techPref[t.name] = P.techPref && t.name in P.techPref ? P.techPref[t.name] : rand(0.6, 1.4);
    this.pers = {
      margin: P.margin ?? draw(TP.margin ?? [0.2, 0.5]), // 간격 밖에 얼마나 여유를 두고 서는지 (m)
      aggr: P.aggr ?? draw(TP.aggr ?? [0.85, 1.2]), // 공격 성향
      circleDir: P.circleDir ?? (Math.random() < 0.5 ? -1 : 1), // 즐겨 도는 방향
      circleRate: P.circleRate ?? draw(TP.circleRate ?? [0.15, 0.4]), // 옆걸음 빠르기 (천천히: 빙빙 도는 춤이 되지 않게)
      rhythm: P.rhythm ?? draw(TP.rhythm ?? [2.4, 4.5]), // 자세를 바꾸는 박자 (초). 검객은 한 자세를 차분히 지킨다 (자주 바꾸면 춤추는 것처럼 보인다)
      vor: P.vor ?? draw(TP.vor ?? [0.15, 0.6]), // 달려드는 상대를 맞받아 베는 쪽(1)인가, 물러나 헛치게 하는 쪽(0)인가
      patienceTime: P.patienceTime ?? draw(TP.patienceTime ?? [7, 12]), // 인내심이 바닥나는 데 걸리는 시간 (초)
      // 자세 옮기기 버릇: 새 자세가 지금 자세에서 멀수록 이 값만큼 무겁게 깎인다.
      //  크면(예: 5) 가까운 자세만 고집하는 신중한 검객, 작으면(예: 0.5) 먼 자세로도 서슴없이 뛰는 변덕스러운 검객
      guardStick: P.guardStick ?? draw(TP.guardStick ?? 2.5),
      guardSpeed: P.guardSpeed ?? draw(TP.guardSpeed ?? 0.9), // 간 보는 동안 자세를 잡는 손 빠르기 (m/s): 크면 자세를 휙휙 바꾸는 사람, 작으면 느긋한 사람
      // 베기의 정확도 (0~1): 1이면 기술의 길을 그대로 긋는다(머리·목에 닿는다). 낮을수록 한 번 벨 때마다 손이 옆·위아래로
      //  빗나가(최대 ±0.2·(1−정확도) m) 팔·다리에 걸리거나 칼 면으로 때린다 — "절대 실력" 축
      precision: P.precision ?? 1,
      // 감정 문턱값: 이 인물이 공포에 얼마나 잘 빠지는가 (0 = 전혀, 1 = 한 번 베이면 바로 겁먹는다).
      //  0이면 감정층이 아예 꺼진 것과 같다 (기본 AI는 0 → 예전과 완전히 같이 움직인다)
      fearful: P.fearful ?? 0,
      angry: P.angry ?? 0, // 분노에 얼마나 잘 빠지는가 (연달아 막히면, 이기다 맞으면)
      dogged: P.dogged ?? 0, // 집념 (상대가 피 흘리면, 방금 맞혔으면 물고 늘어진다)
      spinHold: P.spinHold ?? true, // 싱지르 무장 동안 먼저 치지 않고 기다리나 (10/29 — 기본 true = 전 그대로 · 굴림 없음)
      guardPref,
      techPref,
    };
    // 유파 마음가짐 (11/18 — src/ai_mindset.js): 기질 범위 칸(선공 · 거리 · 횡보 빠르기)은 위 TP 로 이미 들어옴 — 그 밖 셈(문턱 · 선 여유 · 피해 견줌 · 옆 몫 · 집요함 — 상대 상태로 옮김)이 읽는 줄. 숙련도 0(무) · 무유파는 null
    this.mind = mindOf(this.art.tradition, this.proficiency, this.planOn);
    if (this.mind) mindInit(this); // 숙련도 몫 (11/19 사장님 '검술이 높을수록 유파다워진다'): 바탕 점수 = 3 + (점수 − 3) × f(숙련도) · 폭 × f
    // 감정 셋 (공포·분노·집념): 지배 감정 하나 + 세기 0~1 + 시간 감쇠 — 자세히는 emote() 참고.
    //  판정(사건·세기·감쇠·지배·텀·무기 사건 한 번만·막힌 시각)은 emotions.js Emotions 한 곳이 한다 (플레이어와 같은 규칙).
    //  문턱값은 this.pers 를 그대로 읽는다. this.emo(세기)·this.emotion(지배 감정)은 그 판정의 값이다
    this.emoCore = new Emotions();
    this.emoCore.th = this.pers;
    this.emo = this.emoCore.E;
    this.emoEv = { hurt: false, bleeding: false, nearMiss: false, weaponBroken: false, disarmed: false, foeLegendNear: false, foeBroke: false, parried: false, winning: false, foeBleeding: false, landed: false }; // 이번 스텝 사건 (emote 가 채운다)
    this.anger = 0; // 검술에 실제로 걸리는 분노 세기 (분노가 지배 감정일 때만 > 0)
    this.obsession = 0; // 검술에 실제로 걸리는 집념 세기 (집념이 지배 감정일 때만 > 0)
    this.fear = 0; // 검술에 실제로 쓰는 공포 세기 (다른 감정이 지배하면 0)
    // 시작 감정 (캐릭터 시트 persona.startEmotion, 예: { anger: 0.7 }): 서사대로 결투를 그 감정에 잠긴 채 시작한다.
    //  세기는 그대로 emote()의 감쇠·지배 규칙을 따른다(사건이 없으면 사그라든다). 기본 AI에는 없어 예전과 같다
    const SE = this.persona.startEmotion;
    if (SE) {
      const order = ['fear', 'anger', 'obsession'];
      for (const k of order) if (SE[k] > 0) this.emo[k] = Math.min(1, SE[k]);
      const dom = order.find((k) => this.emo[k] > 0.3);
      if (dom) {
        this.emotion = dom;
        this.fear = dom === 'fear' ? this.emo.fear : 0;
        this.anger = dom === 'anger' ? this.emo.anger : 0;
        this.obsession = dom === 'obsession' ? this.emo.obsession : 0;
        this.me.emoMods = emoMods(dom, this.emo[dom]);
        if (dom === 'anger') this.patience = Math.min(this.patience, 0.2); // 발끈한 채 시작: 참을성이 바닥나 있다
      }
    }
    this.evParried = false; // 이번 스텝에 생긴 사건들 (afterStrike가 켜고 emote가 끈다)
    this.evLanded = false;
    this.tremor = new THREE.Vector2(); // 공포 떨림: 손 위치에 얹는 잔떨림 (보이는 신호)
    this.tremorApplied = new THREE.Vector2(); // 지금 손 위치에 실제로 얹혀 있는 떨림 (누적되지 않게 차이만 더한다)
    this.tremorT = 0;
    this.mode = 'watch'; // watch(간 보기) | attack | defend | withdraw(물러나기)
    this.phase = 'ready'; // attack 안의 단계: windup(준비 자세) | approach(다가감) | strike | follow
    this.hand = new THREE.Vector2(0.12, -0.18); // 손 목표 (패드)
    this.handSpeed = 1.2;
    this.path = []; // 베는 동안 손이 지나갈 점들
    this.guard = null; // 간 볼 때의 자세
    this.guardTimer = realS(rand(0.3, 1.0));
    this.patience = rand(0.55, 0.85); // 처음엔 조금 간을 보다가 들어간다
    this.foeReach = foeReachBase(this.foeM, foe); // 상대 칼이 닿는 거리 추정 (생각보다 멀리서 맞으면 늘린다)
    this.decideTimer = 0;
    this.timer = 0;
    this.attackT = 0;
    this.shuffle = 0;
    this.shuffleTimer = 0;
    this.circle = 0;
    this.circleTimer = realS(rand(0.5, 1.5));
    this.threatId = 0; // 상대 공격 번호 (한 공격에 한 번만 판단)
    this.threatSeen = -1;
    this.readRollId = -1; // '위험을 알아챘나' 판단도 한 공격에 한 번만 굴린다 (매 스텝 다시 굴리면 사실상 항상 알아채게 된다)
    this.readRollOk = false;
    this.preArmed = true; // "치려는 낌새"에 새로 반응할 수 있나 (한 번 몰아칠 때 한 번만 판단)
    this.preOff = 1;
    this.noThreat = 1; // 위험이 없던 시간
    this.prevFoePain = foe.pain;
    this.prevMyPain = me.pain;
    this.hitLanded = false;
    this.bound = false;
    this.feint = null;
    this.feintPts = 0;
    this.feintHold = 0;
    this.chain = 0;
    this.stepT = 0; // 베며 내딛는 남은 시간
    this.stepDelay = 0;
    this.foeParried = 0; // 상대가 내 공격을 칼로 막은 횟수 (많을수록 속임수를 쓴다)
    this.d = 3;
    this.foeClosing = 0;
    this.foeAggro = 0; // 상대가 얼마나 몰아치는 사람인가 (0~1, 최근 몇 초)
    this.seizeT = 0;
    this.myClosing = 0;
    this.foeLat = 0;
    this.cautious = false;
    this.desperate = false;
    this.stats = { attacks: 0, feints: 0, parries: 0, voids: 0, counters: 0, preempts: 0, followUps: 0, landed: 0, aborted: 0 };
    // 패시브 고유 동작 (10/9, docs/strike/school_passive_2026-10-09.md): 이 유파의 passives 가운데 ai:false 아닌 것 (유파 자료).
    //  독일 셋은 ai:false → 롱소드 AI 는 빈 목록 → 아래 모든 자리에서 난수도 코드 길도 전과 같다. 도구(motion_lab)는 이 목록을 갈아 끼워 잰다
    //  숙련도 (10/13): 단계 표에 이름이 있는 패시브(동방 자→격 ciji — yaoji 이음, 4 단계)는 단계 ≤ 숙련도일 때만. 그 밖의 패시브는 그대로
    const ST = aiUniqueStages(art.tradition);
    const open = aiStageOpen(ST, this.kit, this.proficiency); // 11/16 칸 몫이 있으면 그 칸(kit.unique) · 없으면 옛 단계 ≤ 숙련도
    const habitOk = (name) => !this.kit || !ST.habit.has(name) || this.kit.unique.has(ST.habit.get(name)); // 11/16 반응 버릇 '겹치기 (두플리렌)' · '빼서 찌르기 (카바치오네)' = 같은 이름 칸(G7 · I2)이 칸 몫에 있을 때만 [사장님 11/16 결정 '다 너의 권고대로 하마'] · 옛 판 늘
    this.passives = !(this.planOn && this.proficiency === 0) ? (TRADITIONS[art.tradition]?.passives ?? []).filter((x) => x.ai !== false && open(ST.passive, x.name) && habitOk(x.name)) : []; // 3 단계: 숙련도 0(무) = 유파 패시브 없음
    this.passiveAtk = null; // 지금 공격을 시작한 패시브 이름 (startAttack 이 지운다)
    this.pendingPassive = null; // 물러남 끝에 낼 패시브 (斂翅 꼴 at:'end')
    this.stepinArmed = true; // foeStepIn: 상대가 걸어 드는 한 번에 한 번만 굴린다
    // 기술 알림 (10/9 — 사장님 '패시브가 발동될 때 알아차릴 수 있게 … 화면 중앙에 기술명', docs/strike/tech_cue_2026-10-09.md):
    //  이 유파 고유 동작(길·속임수) 이름 표 — 꾸러미에 실제로 들어간 것(ai:false 아님)만. 읽기만 하고 결정에는 안 쓴다(난수 없음)
    const SBo = me.weapon?.secretBlade?.open ? me.weapon.secretBlade.tech : null; // 무기 비검이 여는 기술 (10/21 — 숙련도와 상관없이)
    const UQ = (TRADITIONS[art.tradition]?.unique ?? []).filter((u) => u.ai !== false && !u.counter && !ST.retired.has(u.name) && (open(ST.unique, u.name) || u.name === SBo)); // 숙련도로 뺀 것 · 통폐합으로 뺀 것(10/21)은 꾸러미에 없다
    this.uniqueByName = new Map(UQ.map((u) => [u.feint ? u.feint.name : u.name, u]));
    this.cavDeep = UQ.some((u) => u.name === 'cavazione') && (!this.kit || this.kit.perk.has('cavazione')); // 칼끝 돌려 빼기가 꾸러미에 듦 (숙련도 ≥ 단계) — 심화 · 헛누름 AI 몫 (10/31) · 11/16 칸 몫이면 헛누름 칸(I8)도 익혀야 (사람과 같음)
    this.standoffArmed = true; // standoff: 대치 한 번에 한 번만 굴린다
    // 유파 비기 (10/9 유파 설계 v3 — schools.js *_SECRET, docs/strike/school_secret_2026-10-09.md): 이 유파의 비기 하나.
    //  굴림이 없다 — 조건이 차면 확정. 무유파는 null → 아래 비기 자리들은 난수도 코드 길도 전과 같다
    //  숙련도 (사장님 결정 10/13 23:1x 'AI는 숙련도 5만 비기 씀'): 손에 든 유파의 숙련도가 AI_PROFICIENCY.secretAt(5) 아래면 null — 무유파처럼 비기 자리들이 전 코드 그대로 지나간다
    //  10/24 사장님 12:0x 'ai도 비기 쓰게 해': 유파에 AI 몫(aiSecret — 독일 모르트슐라크, schools.js)이 있으면 그것 · 없으면 secret 그대로
    const TR = TRADITIONS[art.tradition];
    this.secret = (this.kit ? !!this.kit.secret : this.proficiency >= AI_PROFICIENCY.secretAt) && SECRET.aiOpenSchools.includes(art.tradition) ? (TR?.aiSecret ?? TR?.secret) ?? null : null; // 10/21 닫힌 유파 비기 없음 · 10/22 AI 는 따로 (config SECRET.aiOpenSchools — 사람 먼저) · 11/16 칸 몫이면 비기 칸(숙련도 5)
    this.secretRun = null; // 지금 내는 비기 { S, stage, t, landed, … } (null = 없음)
    this.specCool = {}; // 특수 공격 AI 몫마다 식힘을 세기 시작한 때 (sense.t · 도는 동안 Infinity — 10/29 19:4x 사람과 같게)
    this.specRun = null; // 나갔는데 아직 안 끝난 특수 공격 { name, seq, t0, motion } (specTick)
    this.atkSeq = 0; // 공격(startAttack)마다 하나씩 — 이어 치기 · 흐름도 새 수 (특수 공격이 끝났나 보는 데만)
    this.secretEv = { armed: true, off: 0 }; // 상대 사건(threat·foeRaise·foeCharge·foeRecover) 한 번에 한 번 — 사건이 0.3 s 그치면 다시 건다
    this.combo = 0; // 끊기지 않은 내 베기 수 (이베리아 옛 비기 조건 — 공격 꼴을 벗어나면 0)
    this.iaiArm = this.secret?.do?.instant ? new IaiArm() : null; // 일본 발도 대기 (10/10 02:4x — 상대 간격 밖 iaiArmTime 초 · 10/25 22:3x 부터 거리와 상관없이 침착하게 iaiArmTime 초 — secret.js gnsArmTick)
    this.spinArm = this.secret?.do?.altib ? new IaiArm('armTime', 'armGrace', 'altib') : null; // 싱지르 무장 (10/24 사장님 '싱지르 ai에게도 열어' — 사람 PlayerSecretWatch.spinArm 과 같은 셈 · 내 칼끝 거리 밖 SECRET.ibSpin.armTime 초)
    this.spinW = 0; // 무장 동안 상처 셈 (상처가 나면 무장이 풀림 — 사람과 같은 규칙)
    this.press = this.secret?.when === 'press' ? { win: 0, wins: 0, go: false, goBarge: false, goes: 0, inClinch: false } : null; // 모르트슐라크 누르기 셈 · 창 (10/24 'ai도 비기 쓰게 해' — 사람 PlayerSecretWatch.pressTick 과 같은 셈 secret.js pressStep · win = 창 남은 초 · wins = 연 창 수)
    this.riso = this.secret?.when === 'risoluto' ? { W: new RisolutoWatch(me, foe), win: 0, ctx: null, armed: false, st: (this.stats.riso = { wins: 0, gapBlocked: 0, armT: 0, fired: 0, by: {} }) } : null; // 안다레 리솔루토 덮인 채 나아가기 셈 · 창 (11/14 사장님 '리솔루토도 쓰게해' — 사람 PlayerSecretWatch.risoTick 과 같은 셈 italian_risoluto.js RisolutoWatch · win = 창 남은 초 · st = 재기 stats.riso — 다 쓴 뒤에도 남음)
    this.binds = this.secret?.when === 'bindCount' ? new BindCount() : null; // 이베리아 맺힘 셈 (10/10 — secret.js, 플레이어 창과 같은 셈)
    this.lastAtkT = -Infinity; // 마지막으로 공격 꼴이던 때 (중국 chineseRest)
    this.restBefore = Infinity; // 이번 공격을 시작하기 전 내 공격 없이 지난 시간 (s)
    this.defBindSeen = false; // bindDef: 한 번 막는 동안 처음 맞닿음에만
    // 시험: 헛스윙 연습 상대 (src/whiff_drill.js — ?foeWhiff=1 일 때만 main.js 가 판마다 붙인다). null 이면 아래 drill 자리는 아무 일도 안 한다(바이트 그대로)
    this.drill = null;
    this.drillOut = false; // 이번 스텝 헛스윙을 하나 (updateCombat — drill 이 있을 때만 켜짐)
    this.drillAtk = false; // 지금 공격이 헛스윙 공격인가 (startAttack 이 공격마다 정함)
    this.guard = this.pickGuard(null);
    // 유파 AI 기본 전투 흐름 (11/14 — config AI_PLAN · src/ai_plan.js · 설계안 §9): 플랜이 있는 유파(1 단계 이탈리아 · 띠 무 아님)만 — 없으면 this.plan null 이고 아래 모든 plan 자리를 안 탄다(굴림 · 셈 그대로).
    //  planK = 띠 기울기 세기(낮음 ⅓ · 가운데 ⅔ · 높음 1) · planLure = 유도(가운데 끝 4 부터) · 국면은 AI_PLAN.tick 마다 판정(planTick)
    this.plan = this.planOn ? planFor(art.tradition, this.proficiency) : null;
    if (this.plan) {
      this.planK = tiltOf(this.proficiency);
      this.planLure = this.proficiency >= this.plan.lureAt;
      this.planPh = 'probe';
      this.planC = this.plan.probe;
      this.planT = AI_PLAN.tick * ((me.index ?? 0) % 4) / 4; // 처음 박자를 자리 번호로 엇갈림 (AI 여럿이 한 스텝에 몰리지 않게)
      this.planR = { mode: null, t: 0, to: 0, armed: true }; // 물러서기 · 멈춤 · 꾐 (planFeet)
      this.planTouchRise = false;
      this.planFast = false;
      this.planCharge = false;
      this.planFoeState = 'stand';
      this.planRest = false;
      this.planWin = false;
      this.planEngage = false; // 칼 맞대기 (유도 — planBeat · planFeet)
      this.planTouch = false; // 지난 스텝 칼끼리 닿았나 (첫 고리 — planBind)
      this.lastHurtT = null;
      // 무 · 낮음 띠 = '더 전략 없이 행운에 기대는 전투' (사장님 11/14): 굴림 몫 planLuck(낮음 ⅔ · 가운데 ⅓ · 높음 0) — 무모(위험을 덜 셈) · 무계획(빈틈 판단 흐림 · 기술 흩어짐 · 다음 수 · 기력) · 성급함 아님
      this.planLuck = luckOf(this.proficiency);
      this.planBlur = 0; // 빈틈 점수에 얹는 흐림 (planBlurT 마다 한 번 굴림 — AI_PLAN.beat)
      this.planBlurT = 0;
      this.planReckId = -1; // 무모: 위협 하나에 한 번 굴림 (planReck)
      this.planReckOk = false;
      this.stats.plan = planStats();
    }
    // 리솔루토 맞춤 걸음: 사람 스틱 대신 본 걸음 (설계 §4-3) — 플랜 몸(1 단계)과 함께 플랜 없는 몸(무 띠 · planOff)도 공정함 스위치(AI_PLAN.read.fair)가 켜졌으면 본 걸음 (감독 11/14 3 단계 셋 합침 결정 · 새 값 없음 · `?aiFair=0`
    if (this.riso) this.riso.W.stepOf = () => (this.risoSeen() ? seenStep(this.foeClosing) : foeStep(this.foe));
    this.planJp = !!this.plan && art.tradition === 'japanese'; // 2 단계 일본 '기다리는 중전차' (11/14 — src/ai_plan_jp.js · 아래 planJp 자리만)
    if (this.planJp) jpInit(this);
    if (this.plan?.ib) ibInit(this); // 이베리아 플랜 (2 단계 11/14 — src/ai_plan_ib.js): this.ibPlan · 없으면 아래 이베리아 자리를 안 탐
    this.planDe = !!this.plan && art.tradition === 'german'; // 3 단계 독일 '더티복서' (11/14 — src/ai_plan_de.js · 아래 planDe 자리만)
    this.planIt = !!this.plan && art.tradition === 'italian'; // 이탈리아 비껴서며 찌르기 기울기 (11/15 — ai_plan.js itInqP · 아래 respond 한 자리만)
    if (this.planDe) deInit(this);
    if (this.plan) readInit(this); // 수 읽기 그릇 (3 단계 11/14 — src/ai_read.js): 플랜이 있는 몸만 this.read (버릇 · 되풀이 기억 · 상대 유파 · 대가 창 · 상대 기력)
    if (this.plan && art.tradition === 'chinese') cnInit(this); // 동방 플랜 (2 단계 · 11/14 — src/ai_plan_cn.js): 이 몸만 this.planCn — 아래 동방 자리를 탐
    if (this.plan?.free) freeInit(this); // 무유파 플랜 (3 단계 · 11/14 — src/ai_plan_free.js): 이 몸만 this.planFree — 아래 무유파 자리를 탐
    // 파고들기 (11/14 사장님 '파고드는 법도 개편에 넣어' — 공통 틀 · 모든 유파 · AI_PLAN.on): 내 칼이 상대 칼보다 뚜렷이 짧을 때만(digNow) — 롱소드끼리는 안 걸려 그 판은 그대로.
    //  digK = 띠 기울기(무 0 · 낮음 ⅓ · 가운데 ⅔ · 높음 1 — 유파와 상관없이) · dig = 이 스텝 파고들기 판인가(updateCombat) · digDef = 다가가다 받은 위협을 칼로 받으며 계속 들어가는 막기 · digD0 = 공격을 시작한 거리
    this.digK = tiltOf(this.proficiency);
    this.dig = false;
    this.digW = 0; // 상대가 길 때의 대처 (11/14 — 모든 AI): 이 스텝 파고들기 몫 0 ~ 1 = 길이 모자람 digS × 띠 세기 (dig_proto.js digWeight)
    this.digS = 0;
    this.digDef = false;
    this.digD0 = 0;
    // ① 무기 이해 — 거리 오차 (1 단계 이탈리아만 · 높음부터 0 — 굴리지 않음): 한 판 동안 내 칼 · 상대 칼 어림을 같은 몫만큼 길게/짧게 믿는다 (띠 무 0.3 m — 플랜이 없어도)
    const ew = this.planOn ? distErrWidth(this.proficiency, art.tradition) : 0;
    if (ew > 0) {
      this.distErr = (Math.random() * 2 - 1) * ew;
      this.M = { ...this.M, contact: this.M.contact + this.distErr, reach: this.M.reach + this.distErr };
      this.foeReach += this.distErr;
    }
  }

  /** 상대 칼 닿는 거리 어림의 바탕 — foeReachBase + 거리 오차(이탈리아 · 숙련도 몫 — 없으면 foeReachBase 그대로) */
  foeBase(foeM, f) {
    const b = foeReachBase(foeM, f);
    return this.distErr ? b + this.distErr : b;
  }

  // ───────────────────────── 유파 플랜 (11/14 — src/ai_plan.js · 설계안 §2 · §3-3 · §9) ─────────────────────────
  //  두 층: 반사 층(막기 · 피하기 · 맞받기 · 상처 · 넘어짐 · 창이 열린 비기)은 지금처럼 매 스텝 — 여기서 늦추지 않는다.
  //  전략 층(국면 판정 · 플랜 칸)만 AI_PLAN.tick 마다 + 사건(맞음 · 칼 맞닿음 · 상대 헛침 · 달려듦 · 상대가 넘어짐/일어남 · 기력 쉼 문턱 · 비기 창)이 나면 그 스텝에 곧장.
  //  AI 가 여럿이면 처음 박자를 자리 번호로 엇갈린다(한 스텝에 몰리지 않게). 스텝마다 새 객체 · 배열 없음 · 플랜 칸 값은 고를 몫 × 띠 세기 planK(확률 · 문턱) — '반드시'는 없다

  /** 전략 층 — 국면 판정 (updateCombat 이 반사 층 비기 셈 뒤 · 꼴 분기 앞에서 부름 · 읽기만 · 굴림 없음) */
  planTick(dt, d, hurt, s) {
    const st = this.stats.plan;
    if (hurt) this.lastHurtT = this.sense.t;
    const touch = bladesTouch(this.me, this.foe);
    this.planTouchRise = touch && !this.planTouch; // 칼이 맞닿은 첫 스텝 (첫 고리 · 사건)
    this.planTouch = touch;
    const fast = Math.hypot(s.hvx, s.hvy) > 3.5; // 상대 손이 휘두름 빠르기 (opportunity '헛친 뒤'와 같은 수)
    const charge = this.foeClosing > 0.9; // 달려듦 (preThreat 와 같은 수)
    const rest = !!this.staminaRest;
    const win = (this.riso?.win ?? 0) > 0 || (this.press?.win ?? 0) > 0;
    const ev = hurt || this.planTouchRise || (this.planFast && !fast) || (charge && !this.planCharge) || s.state !== this.planFoeState || rest !== this.planRest || (win && !this.planWin);
    this.planFast = fast;
    this.planCharge = charge;
    this.planFoeState = s.state;
    this.planRest = rest;
    this.planWin = win;
    this.planT -= dt;
    const due = this.planT <= 0;
    if (due) this.planT += AI_PLAN.tick > 0 ? AI_PLAN.tick : -this.planT; // 박자는 사건과 상관없이 그대로 (엇갈림 유지) · tick 0 = 매 스텝(재기 견줌)
    if (due || ev) {
      this.planPh = judgePhase(this, d, s);
      this.planC = this.plan[this.planPh] ?? null;
      if (this.planJp) jpRead(this); // 일본 (11/14): 높음 되풀이 — 같은 줄 두 번이면 흘려 받기 자리를 미리
      if (this.planDe) deRead(this); // 독일 (11/14 3 단계): 기력 차 판단 셈 (재기)
      st.judges++;
      if (ev && !due) st.events++;
    }
    st.t[this.planPh] += dt;
    if (this.mode !== 'watch') {
      this.planEngage = false; // 간 보기를 벗어나면 걸음 꼴은 끝
      this.planR.mode = null;
    }
  }

  /** 첫 고리 — 칼이 맞닿은 첫 스텝에 빼서 찌르기(유파 bindDef 패시브)를 고를 몫 = planK × 칸 link. 냈으면 true */
  planBind(s, d) {
    if (!this.planTouchRise) return false;
    if (this.planEngage) this.stats.plan.engageTouch++; // 칼 맞대기가 칼을 닿게 함 (재기)
    this.planEngage = false;
    const k = this.planK * (this.planC?.link ?? 0);
    if (!(k > 0) || !this.foe.alive || s.state !== 'stand' || d > this.M.reach + 0.25 || d < this.M.clinch + 0.1) return false; // 거리 창 = 막기 버릇(passiveBindDef)과 같음
    const P = this.passiveFor('bindDef');
    if (!P || !(Math.random() < k)) return false;
    if (!this.passiveGo(P, s, 'riposte')) return false;
    this.stats.plan.link++;
    return true;
  }

  /** 유도 (가운데 끝 4 부터 — 자세 박자마다 한 번): 상대 칼끝이 나를 겨누면 칼 맞대기 · 상대가 조용히 서 있으면 한 걸음 물러섰다 멈춤(꾐) — 고를 몫 = planK × 칸 */
  planBeat(s, d) {
    this.planEngage = false;
    const C = this.planC;
    if (!this.planLure || !C || this.planR.mode || this.riso?.armed || itEdgeOn(this.me) || s.state !== 'stand') return;
    if (C.engage && d < this.M.reach + 0.3 && this.foeClass(s).online) {
      if (Math.random() < this.planK * C.engage) {
        this.planEngage = true;
        this.stats.plan.engage++;
      }
    } else if (C.invite && this.noThreat > CALM_T && Math.abs(this.foeClosing) < GAIT.walkMin && Math.random() < this.planK * C.invite) {
      const R = this.planR;
      R.mode = 'invite';
      R.t = 0;
      R.to = d + AI_PLAN.invite;
      this.stats.plan.invite++;
    }
  }

  /** 간 보기 걸음 (moveFeet — 다가가는 빠르기 v m/s 를 고쳐 돌려줌): 물러서며 받기 · 꾐 · 칼 맞대기 */
  planFeet(v, d, hold, dt) {
    const R = this.planR;
    const C = this.planC;
    const walkIn = this.foeClosing >= GAIT.walkMin;
    if (!R.mode) {
      if (!walkIn) R.armed = true;
      else if (R.armed && d < this.foeReach) {
        R.armed = false; // 상대가 걸어 들어와 상대 칼끝 거리 안에 든 한 번에 한 번 굴림 (그 밖 — 내 칼끝 거리 언저리는 받는 자리)
        if (C?.retreat && Math.random() < this.planK * C.retreat) {
          R.mode = 'back';
          R.t = 0;
          this.stats.plan.retreat++;
        }
      }
    }
    if (R.mode === 'back') {
      v = Math.min(v, -Math.max(this.foeClosing, GAIT.walkMin)); // 한 박자 — 상대 걸음만큼 물러섬 (거리를 지킴)
      if ((R.t += dt) >= AI_PLAN.beat) (R.mode = 'stop'), (R.t = 0), this.stats.plan.stop++;
    } else if (R.mode === 'invite') {
      v = Math.min(v, clamp((d - R.to) * 1.6, -1.9, 0)); // 한 걸음 물러섬 (간 보기 걸음과 같은 몫 1.6 · 끝 −1.9)
      if (d >= R.to || (R.t += dt) >= AI_PLAN.beat) (R.mode = 'stop'), (R.t = 0), this.stats.plan.stop++;
    } else if (R.mode === 'stop') {
      v = 0; // 한 박자 멈춤 — 상대가 내 칼끝 거리로 걸어 들어오게 (받기는 빈틈 점수 '들어옴')
      if ((R.t += dt) >= AI_PLAN.beat) R.mode = null;
    } else if (this.planEngage) {
      v = bladesNear(this.me, this.foe) || d <= this.M.contact ? 0 : 0.18; // 칼이 닿을 때까지 발끝으로 조금씩 (간 보기 잔걸음 끝 0.18)
    }
    return v;
  }

  // ── 무 · 낮음 띠 — 무모 · 무계획 (사장님 11/14 '더 전략없이 행운에 기대는 전투' · 설계 §2-4): 플랜이 켜진 유파만 (1 단계 이탈리아 — 다른 유파는 이 셈을 안 타 굴림 그대로) ──

  /** 무계획 — 빈틈 판단 흐림: 빈틈 점수에 ± luckAmp × planLuck 를 AI_PLAN.beat 마다 한 번 굴려 얹은 값 (같은 장면에서도 판마다 다르게 · 좋은 때 · 나쁜 때를 덜 가림) */
  planGamble(score) {
    if (!(this.planLuck > 0)) return score;
    if (this.sense.t >= this.planBlurT) {
      this.planBlur = (Math.random() * 2 - 1) * AI_PLAN.luckAmp * this.planLuck;
      this.planBlurT = this.sense.t + AI_PLAN.beat;
    }
    return score + this.planBlur;
  }

  /** 무모 — 공격 준비 · 다가감 중 위협 하나를 접지 않고 넘길까 (위협 하나에 한 번 굴림 · 몫 = planLuck × reck). 플랜 없음 · 굴림 몫 0 이면 굴리지 않고 false */
  planReck(th) {
    if (!this.plan || !(this.planLuck > 0)) return false;
    if (th.id !== this.planReckId) {
      this.planReckId = th.id;
      this.planReckOk = Math.random() < this.planLuck * AI_PLAN.reck;
      if (this.planReckOk) this.stats.plan.reckSkip++;
    }
    return this.planReckOk;
  }

  /**
   * ① 무기 이해 — 기력 (설계 §2-4 · 사장님 11/14 '기력 관리 제안도 권고대로 넣어'): 새 공격을 멈추고 쉬는 기력 — 기울기로.
   *  무계획(굴림 몫): 쉼 문턱을 바닥 쪽(공격적 기질의 문턱)으로 — 낮음 ⅔ 이면 20 → 0 (바닥 가까이까지 쓰다 지침) ·
   *  계획(띠 기울기): 상대가 쫓지 못할 때(상대 칼끝 밖 + 0.6 · 걸어 들지 않음 · 또는 상대 탈진 — 머리 위 기력 막대가 보임) 조금 일찍 쉼 ·
   *  높음 + 비기가 남음: 비기 몫(STAMINA.secretCost 35)을 남겨 둠
   */
  planRestAt() {
    let r = this.restAt;
    const Lk = this.planLuck;
    if (Lk > 0) r -= Lk * Math.max(0, r - STAMINA.aiAggressiveRestAt);
    const safe = (this.d > this.foeReach + 0.6 && this.foeClosing < GAIT.walkMin) || !!this.foe.stamina?.exhausted;
    if (safe) r += this.planK * Math.max(0, STAMINA.aiResumeAt - r) * 0.5;
    if (bandOf(this.proficiency) >= 3 && (this.secret || this.riso) && !secretSpent(this.me) && (!this.planDe || deReserve(this))) r = Math.max(r, STAMINA.secretCost); // 독일 (11/19 [사장님 결정] '비기 기력은 모르트슐라크로 누르는 동안에만 남겨') — ai_plan_de.js deReserve
    return r;
  }

  // ── 파고들기 (사장님 11/14 '파고드는 법도 개편에 넣어' — 공통 틀 · 모든 유파 · 설계 §6-3 #3 · §6-5 #4 · §6-6 #3 · #5) ──

  /** 이 스텝 파고들기 판인가: 상대 칼끝 어림(바탕) − 내 칼끝 거리 ≥ digShort (거리 오차는 두 쪽에 같이 얹혀 차이는 그대로) · 빈손 상대 쫓기는 아님 */
  digNow() {
    return !this.chasing && this.foeBase(this.foeM, this.foe) - this.M.reach >= AI_PLAN.digShort;
  }

  /** 위협을 칼로 받으며 들어간 막기가 끝남 → 곧장 다시 들어감 (상대 칼끝 어림 + 0.45 안 — 헛친 뒤 창과 같은 여유). 냈으면 true */
  digGo(s, d) {
    this.digDef = false;
    if (!this.foe.alive || d > this.foeReach + 0.45 || d < this.M.clinch + 0.1) return false;
    if (!this.startAttack(this.pickTech(s, 'recover'), 'dig', { noFeint: true })) return false;
    (this.stats.dig ??= digStats()).restart++;
    return true;
  }

  setLevel(name) {
    this.levelName = AI_LEVELS[name] ? name : 'normal';
    const base = AI_LEVELS[this.levelName];
    // persona.level: 반응 시간·막기 확률·읽는 눈·힘 같은 "실력 숫자"를 난이도 기본값 위에 캐릭터별로 덮어쓴다
    const PL = this.persona?.level;
    // 몸 값 (11/17 E — config PROF_BODY · src/prof_body.js): 힘 · 버티는 힘은 사람 몫 숙련도(반응과 같은 값 — 생사전 동시 대전은 persona.bodyProficiency = 본 유파 숙련도)의 칸 ·
    //  인물 시트 힘(PL.strength — 브론 1.3 · 롤랑 1.1 …)은 그 칸에 곱하는 몫 [사장님 11/18 결정 '3. 곱하기'] (없으면 1)
    const body = profBody(this.persona?.bodyProficiency ?? this.mainProficiency ?? this.proficiency);
    this.level = { ...base, ...PL, strength: body.strength * (PL?.strength ?? 1) };
    this.me.vitality = body.vitality * deVitalityK(this.art?.tradition, this.proficiency); // 11/20 독일 유파 버티는 힘 덤 (config DE_VITALITY — 손에 든 유파가 독일이면 그 숙련도 칸)
    const RX = AI_PROFICIENCY.reaction; // AI 반응 시간은 숙련도로 (10/21 — 인물 시트 · 이름 값보다 이김) · 10/29 15:5x 부터 본 유파 숙련도(사람 몫 — 다른 유파 무기를 들어도 그대로)
    if (RX) this.level = { ...this.level, reaction: RX[Math.max(0, Math.min(RX.length - 1, Math.round(this.mainProficiency ?? this.proficiency ?? 2)))] };
    this.me.strength = this.level.strength;
    this.me.skill.level = this.level.skill;
    this.me.skill.corr = 'v2'; // AI 보정 방식 = 사람과 같은 v2 (11/19 사람 · AI 같게 A1 — 보정 v2 묶음 · 기록 docs/strike/human_ai_parity_2026-11-19.md §3 · §10 · 전 'old' — 사장님 9/30 23:40 '사람이 먼저') · '손가락이 닿음'은 AI 공격 · 비기 · 막기 꼴(skill.js aiHeld)
  }

  // ── 겨눌 상대 바꾸기 (2:2 동시 대전 10/29 — docs/strike/team_fight_2026-10-29.md · src/match.js · src/targeting.js) ──
  //  상대마다 따로 두는 몫 = PER_FOE (눈 · 상대 간격 어림 · 지난 아픔 · 위협 걸쇠 · 다가옴 · 몰아침 · 고노센 경계 · 늦게 본 모습).
  //  지금 겨눈 상대의 몫은 this 위 칸 그대로(아래 코드가 읽는 자리) — 바꿀 때만 기록(foeRecs)과 맞바꾼다. 눈은 모두 매 스텝 함께 적어(recordSenses)
  //  시계(sense.t — 공격 · 비기 시간 셈)가 하나다. 그 상대와만의 셈(이어 벤 수 combo · 맺힘 셈 binds · 붙음 걸쇠 · 맞댐 막기)은 바꿀 때 0 으로.
  //  자세 무장(발도 대기 · 길목 · 싱지르)과 감정은 내 몸의 것이라 그대로. addFoe 를 한 번도 안 부르면(1:1) foeRecs 가 없고 아래는 예전 한 줄(this.sense.record)과 같다
  /** 겨눌 수 있는 상대를 하나 더 적는다 (판 시작에 — 그 뒤로 매 스텝 그 상대도 본다). 이미 있으면 아무 일 없음 */
  addFoe(f) {
    if (!f || f === this.me) return;
    if (!this.foeRecs) this.foeRecs = [{ foe: this.foe }]; // 지금 상대 몫은 this 위에 있다 (맞바꿀 때 적는다)
    if (this.foeRecs.some((r) => r.foe === f)) return;
    const sense = new Senses(this.me, f);
    sense.t = this.sense.t; // 같은 시계
    const foeM = this.art.measureFor(f.weapon);
    // 처음 값 = 생성자의 처음 값과 같은 칸 (위협 번호 0 · 본 번호 −1 · 낌새 걸쇠 열림 · 조용한 시간 1 s)
    this.foeRecs.push({ foe: f, sense, foeM, foeReach: this.foeBase(foeM, f), foeBrokeM: undefined, prevFoePain: f.pain, threatId: 0, threatSeen: -1, readRollId: -1, readRollOk: false, preArmed: true, preOff: 1, noThreat: 1, foeClosing: 0, foeAggro: 0, gnsW: undefined, lastSeen: undefined });
  }

  /** 겨눌 상대를 f 로 (지금 상대와 같으면 아무 일 없음 — 1:1 은 늘 그렇다). 처음 보는 상대면 addFoe 부터 */
  setFoe(f) {
    if (!f || f === this.foe) return;
    this.addFoe(f);
    const cur = this.foeRecs.find((r) => r.foe === this.foe);
    if (cur) for (const k of PER_FOE) cur[k] = this[k];
    const nx = this.foeRecs.find((r) => r.foe === f);
    this.foe = f;
    for (const k of PER_FOE) this[k] = nx[k];
    // 그 상대와만의 셈은 0 으로 (붙잡힘 — 공격 · 비기 · 맞댐 · 밀치기 — 동안엔 targeting 이 바꾸지 않는다)
    this.combo = 0;
    this.binds?.reset();
    this.closeWant = this.closeBind = this.closeIn = this.closeInside = false;
    this.natDef = null;
    this.switches = (this.switches ?? 0) + 1;
  }

  /** 매 스텝 눈: 지금 상대 + (2:2) 기록해 둔 다른 상대들. 다른 상대의 지난 아픔도 따라 적는다 (바꾼 첫 스텝에 '맞혔다'로 잘못 읽지 않게) */
  recordSenses(dt) {
    this.sense.record(dt);
    if (!this.foeRecs) return;
    for (const r of this.foeRecs) {
      if (r.foe === this.foe) continue;
      r.sense.record(dt);
      r.prevFoePain = r.foe.pain;
      r.noThreat += dt; // 안 보는 동안은 '조용함'으로 센다 (돌아왔을 때 새 공격은 새 번호 · 낌새 걸쇠는 다시 열림 — threat · preThreat 의 같은 셈)
      r.preOff += dt;
      if (r.preOff > EV_REARM) r.preArmed = true;
    }
  }

  /**
   * 2:2 발 (10/29 — moveFeet 끝, 셋 이상 판에서만 · config TEAM_FIGHT): 스틱 (fwd 앞 · side 오른쪽) 을 고쳐 돌려준다
   *  ① 둘러싸임: 간 보기 · 물러남 동안 다른 상대가 flank.range 안에서 지금 상대와 flank.angle 넘게 벌어져 있으면 그 반대 옆으로 비킨다 (지금 상대를 축으로 돌아 둘을 한 줄로)
   *  ② 막힘: 지금 상대가 아닌 상대 몸이 내 붙은 거리(M.clinch) 안이면 그쪽으로는 못 밀고 가까울수록 block 몫까지 밀려난다 (붙는 판정은 지금 상대 — 이 몸은 벽처럼)
   *  ③ 같은 편 비킴: 같은 편이 mateSep.dist 안이면 가까울수록 mateSep.k 몫까지 비킨다 (같은 편은 물리로 지나가서 — 베는 동안은 안 비킴)
   */
  teamFeet(fwd, side) {
    const me = this.me;
    const TF = TEAM_FIGHT;
    const c = me.bodies.chest.translation();
    const F = me.forward(_v2);
    const R = me.right(_v1);
    const near = [];
    const TS = !!me.teamSense; // 무리 싸움 판단 (11/18): 판 사본이 있는 판 (createMatch — 셋 이상 판은 늘)
    for (const g of me.foes) {
      if (!g.alive || g.revival) continue;
      const p = g.bodies.chest.translation();
      const x = p.x - c.x;
      const z = p.z - c.z;
      near.push({ g, x, z, d: Math.hypot(x, z), busy: TS && g !== this.foe && busyFoe(this, g) }); // busy: 내 눈에 보이고 내 동료와 붙은 적 — 열세 셈(둘러싸임 · 줄 세우기)에서 뺌 (§3-5 '내 둘레의 수')
    }
    const t = near.find((o) => o.g === this.foe);
    if (t && (this.mode === 'watch' || this.mode === 'withdraw')) {
      let fl = null;
      for (const o of near) {
        if (o === t || o.busy || o.d > TF.flank.range || o.d < 1e-6) continue;
        const cos = (o.x * t.x + o.z * t.z) / (o.d * (t.d || 1));
        if (Math.acos(clamp(cos, -1, 1)) > (TF.flank.angle * Math.PI) / 180 && (!fl || o.d < fl.d)) fl = o;
      }
      if (fl) {
        const fs = -Math.sign(fl.x * R.x + fl.z * R.z || 1) * TF.flank.side; // 다른 상대가 오른쪽이면 왼쪽으로
        const fk = TS ? manyMul(this, 'lever') : 1; // 결투 고집 (11/19 — 이탈리아 마음가짐 many.lever · ai_lone.js): 둘러싸임 비켜 서기도 그 몫만큼 (0 = 겨눈 상대와의 걸음 그대로)
        side = fk === 1 ? fs : side + fk * (fs - side);
      }
    }
    // 2:1 숙련도 몫 (10/29 20:4x 사장님 '높은 숙련도가 똑똑해지도록' — TEAM_FIGHT.lever): 상대가 둘 이상이고 베는 중이 아닐 때 숙련도가 높을수록
    //  ① 줄 세우기: 가장 가까운 다른 상대가 지금 상대 뒤로 가게 지금 상대를 축으로 돈다 (벌어진 각만큼) · 집게(각 > backFrom°)면 물러나 둘을 앞에 둔다
    //  ② 피하기: 지금 상대가 아닌 상대가 나를 치러 제 칼끝 거리 + gap 안에 들면 그 몸에서 비킨다 (모든 상대의 위협을 읽음 — 겨눈 상대를 바꾸지 않고)
    const LV = TF.lever;
    const sk = (LV.lineUp.on || LV.evade.on) && (TS ? near.filter((o) => !o.busy).length : near.length) >= 2 ? (TS ? outSkill(this) * manyMul(this, 'lever') : teamSkill(this.proficiency)) : 0; // 무리 싸움 판단 (11/18 §3-5): 몫 = 바탕 0.3 부터 (TEAM_SENSE.out) · 열세 = 내 동료와 붙지 않은 적 둘 이상 · 결투 고집(11/19 — 이탈리아 마음가짐 many.lever · ai_lone.js)
    if (sk > 0 && t && this.mode !== 'secret' && !(this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow'))) {
      if (LV.lineUp.on) {
        let o = null;
        for (const q of near) if (q !== t && !q.busy && q.d <= LV.lineUp.range && q.d > 1e-6 && (!o || q.d < o.d)) o = q;
        if (o) {
          const at = Math.atan2(t.x * R.x + t.z * R.z, t.x * F.x + t.z * F.z); // 내 눈 기준 각 (오른쪽 +)
          let da = Math.atan2(o.x * R.x + o.z * R.z, o.x * F.x + o.z * F.z) - at;
          if (da > Math.PI) da -= 2 * Math.PI;
          if (da < -Math.PI) da += 2 * Math.PI;
          const a = Math.abs(da);
          side -= Math.sign(da || 1) * LV.lineUp.side * sk * Math.min(1, a / LV.lineUp.full); // o 가 t 보다 오른쪽이면 왼쪽으로 돌아 o 를 t 뒤로
          const from = (LV.lineUp.backFrom * Math.PI) / 180;
          if (a > from) fwd -= LV.lineUp.back * sk * ((a - from) / (Math.PI - from)); // 집게: 물러나 둘을 앞으로
        }
      }
      if (LV.evade.on) {
        for (const q of near) {
          if (q === t || q.d < 1e-6 || q.d > reachOfFoe(q.g) + LV.evade.gap || !foeAttackingMe(q.g, me)) continue;
          const k = LV.evade.k * sk;
          fwd -= (k * (q.x * F.x + q.z * F.z)) / q.d;
          side -= (k * (q.x * R.x + q.z * R.z)) / q.d;
        }
      }
    }
    for (const o of near) {
      if (o === t || o.d >= this.M.clinch || o.d < 1e-6) continue;
      const uf = (o.x * F.x + o.z * F.z) / o.d;
      const ur = (o.x * R.x + o.z * R.z) / o.d;
      const toward = fwd * uf + side * ur;
      if (toward > 0) (fwd -= toward * uf), (side -= toward * ur);
      const k = TF.block * (1 - o.d / this.M.clinch);
      fwd -= k * uf;
      side -= k * ur;
    }
    if (TS && !(this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow')) && this.mode !== 'secret') [fwd, side] = senseFeet(this, fwd, side); // 무리 싸움 판단 (11/18): 칼길 비우기 · 협공 자리 (src/team_sense.js)
    if (TS && !(this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow')) && this.mode !== 'secret') [fwd, side] = loneFeet(this, fwd, side); // ── 혼자 싸움 판단 (11/19 — src/ai_lone.js): 수가 밀리면 둘째 칼끝 밖으로
    if (!(this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow')) && this.mode !== 'secret') {
      for (const m of me.mates) {
        if (!m.alive) continue;
        const p = m.bodies.chest.translation();
        const x = p.x - c.x;
        const z = p.z - c.z;
        const dm = Math.hypot(x, z);
        const sd = TF.mateSep.dist * (TS ? mateSepX(this) : 1); // 서포트 (11/20 7 차 — team_support.js): 이베리아는 동료와 떨어져 섬 (제 넓은 원)
        if (dm >= sd || dm < 1e-6) continue;
        const k = TF.mateSep.k * (1 - dm / sd);
        fwd -= (k * (x * F.x + z * F.z)) / dm;
        side -= (k * (x * R.x + z * R.z)) / dm;
      }
    }
    if (TS && !(this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow')) && this.mode !== 'secret') [fwd, side] = supportFeet(this, fwd, side); // 서포트 (11/19 — team_support.js): 독일 · 동방 동료 칼길 밖 · 독일 옆에서 묶음 · 이베리아 칼길 비킴 거둠 (7 차 마구잡이 베기)
    return [clamp(fwd, -1, 1), clamp(side, -1, 1)];
  }

  /** 상대가 칼을 놓쳤다(또는 붙어 싸울 수 없는 권총을 들었다): 간격을 지킬 까닭이 없다 → 쫓아가 끝낸다 (도망치는 상대를 놓치지 않게) */
  get chasing() {
    return this.foe.alive && (!this.foe.armed || !!this.foe.weapon?.gun) && this.me.armed;
  }

  /** 지금 공격 동작 중인가 (평가·디버그용) */
  get attacking() {
    return this.mode === 'attack';
  }

  /**
   * 마른 길 감각의 세기 (0 = 꺼짐 — config.js DRYPATH, 사장님 10/14 18:3x): 인물 표식 persona.terrainSense 'wetland'(라트나)이고
   *  이 몸이 진흙 감속을 받는 무대(movementSurface 'wetland' — 잠든 습지, main.js 가 판마다 붙인다)일 때만 숙련도별 세기. 둘 중 하나라도 아니면 0 —
   *  그때는 아래 dry* 자리를 하나도 타지 않아 옛 길이 바이트 그대로다. 판 도중 무대를 바꿔도(game.setStage) 매 스텝 다시 읽는다
   */
  get drySense() {
    return this.persona.terrainSense === 'wetland' && this.me.movementSurface === 'wetland' ? DRYPATH.power[this.proficiency] ?? 0 : 0;
  }

  // ───────────────────────── 매 스텝 ─────────────────────────
  /** 매 스텝: 싸움 판단(updateCombat) 뒤에 무대 장애물 돌아가기 · 화산섬 용암 피하기 — 스틱 입력의 방향만 바꾼다 (샛별 저장소 325a5c38 · 0116047c 의 줄을 옮김).
   *  마른 길(drySense > 0 — 라트나 · 잠든 습지만)이면 돌아갈 쪽을 덜 젖은 쪽으로 미리 고르고(dryRouteSide), 돌아가기까지 끝난 스틱을 덜 젖은 쪽으로 튼다(dryFeet).
   *  둘 다 자기 무대에서만 일한다(습지 · 화산섬은 함께 나오지 않음) — 용암 피하기를 마지막에 둬 안전 쪽이 이긴다 */
  /**
   * AI 칸 몫을 몸에 둔다 (11/16 사장님 결정 'AI 숙련도 = 이 칸들을 익혔다' — config AI_KIT · skill_tree_data.js aiKitOf): 사람 main.js newRound 와 같은 몫 —
   *  skillKit(skill_kit.js kitOff · perkOff 를 묻는 자리 모두) · 보법 I 없음 = schoolFootwork false · 막기 I 없음 = schoolParry false. kit null(옛 판 · 유파 칸 없는 무기) = 몸을 그대로(옛 판은 손대지 않음).
   *  kitLink = 이어 돌리기 AI 몫을 낼 칸(사람 linkTry 와 같음 — B7 이어 돌리기 · B5 흐르는 긋기)
   */
  applyKit(kit, tradition) {
    const me = this.me;
    this.kit = kit;
    this.kitSchool = tradition;
    this.kitWeapon = me.weapon;
    this.kitLink = !kit || (kit.unique.has('cingir') && !!kit.ibFlow);
    if (!kit) {
      if (me.skillKit?.ai) delete me.skillKit, delete me.schoolFootwork, delete me.schoolParry; // 앞 칸 몫(다른 무기)을 걷음 — 사람 몸 칸 몫은 건드리지 않음
      return;
    }
    me.skillKit = kit;
    if (kit.footwork) delete me.schoolFootwork;
    else me.schoolFootwork = false;
    if (kit.parry) delete me.schoolParry;
    else me.schoolParry = false;
  }

  /** 유파 패시브 (손목 힘 wristK · 나머지 넷 school_passive.js): 칸 몫이 있으면 패시브 칸 · 없으면 옛 숙련도 SCHOOL_PASSIVE.at 이상 (10/21) */
  kitPassive(tradition) {
    const me = this.me;
    const on = this.kit ? !!this.kit.passive : this.proficiency >= SCHOOL_PASSIVE.at;
    me.wristK = schoolPassiveOn('iberian') && tradition === 'iberian' && on ? SCHOOL_PASSIVE.iberian.wrist : 1; // 유파 패시브 손목 힘 (10/21 — 4급 책 = 숙련도 at 이상 · 11/16 칸 몫 B10)
    me.schoolPassive?.set(on ? tradition : null, { ai: true }); // 나머지 넷 (10/21 — 이탈리아 · 일본 · 독일 · 동방, school_passive.js · AI 몫 aiK)
  }

  /**
   * 손에 든 무기가 바뀌었으면 칸 몫을 다시 (11/16 — 칸 몫 판만 · 그 무기 유파의 숙련도 · 몸 몫(skillKit · 보법 · 막기 · 패시브)만):
   *  지금 판에는 싸움 가운데 무기를 바꾸는 길이 없다(줍기는 제 칼을 다시 쥠 — pickup.js) — 꾸러미 · 고유 동작 · 비기는 AI 를 새로 만들 때 정해진다
   */
  kitRefresh() {
    const me = this.me;
    const tr = traditionOf(me.weapon);
    const P = this.profSrc;
    const prof = typeof P === 'number' ? P : P?.[tr] ?? 0;
    this.applyKit(aiKitOf(tr, prof), tr);
    this.kitPassive(tr);
  }

  update(dt) {
    if (this.me.weapon !== this.kitWeapon) this.kitRefresh(); // 11/16 칸 몫 — 손에 든 무기가 바뀌면 그 유파 칸으로 (지금은 바뀌는 길 없음)
    this.specTick(); // 나간 특수 공격이 끝났나 (식힘은 끝난 때부터 — 10/29 19:4x · 19:5x 사람과 같게)
    if (this.rd || this.me.rdWind) this.rdKeep(dt); // 풍차 베기 AI 몫 (10/31): 감기 지킴 · 덧씌우기 칸 내려놓기 · 뗀 밧줄 다시
    if (this.secret && !this.secretRun && secretSpent(this.me)) this.dropSecret(); // 이 판 비기를 다 씀 (10/29 19:5x 판당 쓸 수 — 비기 없는 AI 와 같은 길)
    if (this.gkRun && !this.secretRun && !this.me.iai && !this.me.iaiReq) (this.gkRun = false), gkCoolFrom(this.me); // 격살 풀기 (11/16 — SECRET.gkFree): 격살 칼이 끝나 몸이 자유로운 때부터 식힘 (사람과 같은 셈)
    // 동방 AI 걸음 박자 (10/15 — docs/strike/cn_light_feet_2026-10-15.md §7): 가벼운 발 몸(유파 걸음 칸 light)의 AI 는 공격 꼴(준비·다가가기·벰·뒤따름)일 때만 가벼운 발 —
    //  간 보기·막기·물러남(비기 꼴 포함)의 발놀림 박자(간격 비례 제어·잔걸음·'관성으로 너무 멀리 가지 않게' 늦추는 물러남)는 옛 가속(3.2 m/s²) 몸에 맞춘 값이라 그 꼴에서는 옛 가속으로 민다
    //  (fighter.js driveBalance 가 읽음 — 지난 스텝의 꼴 · 칸 없는 몸은 어차피 × 1). 끄면(0) 늘 false(사람·AI 같이 — 지금 판, 바이트 같음). 사람은 AI 가 없어 그대로
    this.me.aiLightHold = this.mode !== 'attack';
    // 기력 탈진 (샛별 저장소 6ac1070d — docs/strike/stamina_import_2026-10-15.md): 2.5 s 제자리 숨 고르기 — 비기·공격·막기·걸음 의도를 모두 거두고 스틱 0 (몸은 물리대로 · 균형 디딤 그대로). 기력 끔이면 늘 거짓
    if (this.me.stamina.exhausted) {
      if (this.secretRun) this.secretAbort();
      this.mode = 'watch'; this.phase = 'ready'; this.path.length = 0;
      this.defLine = this.coverLine = null;
      this.pendingPassive = null;
      this.me.secretStiff = false;
      this.me.move.set(0, 0); this.me.stickX = this.me.stickY = 0;
      this.techPlanStep(dt);
      return;
    }
    this.updateCombat(dt);
    this.techPlanStep(dt); // 기술 길 덧칸 (10/25 곁눈 베기 다시 그린 길 — 덧칸 없는 기술이면 아무것도 안 함)
    aiPickup(this); // 떨어진 칼 줍기 (11/05 — src/pickup.js · 끔이면 안 부름): 칼을 놓쳤으면 제 칼로 걸어가 곁에서 줍는다
    const ds = this.drySense;
    if (ds) this.dryRouteSide(ds);
    routeAroundStageObstacle(this);
    routeThroughField(this); // 생사전 전용 맵 (11/21): 막이 너머 상대면 길목 머리 점으로 (원 무대 — 1:1 · 여정 — 는 곧장 돌아감)
    if (ds) this.dryFeet(ds);
    avoidEtnaLava(this);
  }

  updateCombat(dt) {
    const me = this.me;
    const foe = this.foe;
    this.recordSenses(dt); // 1:1 = this.sense.record(dt) 그대로 (2:2 는 기록해 둔 다른 상대의 눈도)
    okoriBody(this, dt); // 오코리 (11/17): 몸 덧씌우기 · 무게 자리 · 보이는 크기 (지난 스텝에 정한 꼴로)
    msTick(this); // 간격과 박자 (11/17): 독일 칼 붙음 시각
    me.secretActing = !!this.secretRun && this.secretRun.stage !== 'stiff' && this.secretRun.stage !== 'mord' && this.secretRun.stage !== 'riso'; // 비기 실행 중(경직 빼고) — fighter.secretReaching: 그동안 칼 팔이 끝까지 펴짐 (SECRET.secretReach, 10/12) · 싱지르 · 모르트슐라크는 사람과 같게(검술 층이 팔을 쥠 — 10/24)
    this.coverLine = null; // 물러나며 가리는 줄 (withdraw 가 그 스텝에 정함 — frames.js installCover 의 watch 덮개가 읽음, 10/12 왕관)
    const L = this.level;
    // 패시브 확정(10/9 13:xx, docs/strike/passive_fire_2026-10-09.md): 패시브가 낸 공격의 걸쇠(0.5 s)와 미룬 패시브의 남은 시간을 줄인다
    if (this.passiveLock && (this.passiveLock.left -= dt) <= 0) this.passiveLock = null;
    if (this.pendingPassive?.left != null && (this.pendingPassive.left -= dt) <= 0) this.pendingPassive = null;
    // 물러남 끝까지 미룬 것(left null)인데 물러남이 끊겼으면(막기·피하기로 꼴이 바뀜) 그때부터 0.5 s 만 남긴다 — 끝없이 남아 한참 뒤 공격 기회를 가로채지 않게
    if (this.pendingPassive && this.pendingPassive.left == null && this.mode !== 'withdraw') this.pendingPassive.left = LOCK_T;

    // 부활하는 동안(revive.js): 싸우지 않고 기다린다. 끝나면 집념으로 다시 싸운다
    if (me.revival) {
      this.closeWant = this.closeBind = false;
      return this.holdForRevive(dt);
    }
    if (this.reviving) this.resumeAfterRevive();
    // 판 시작 정지(ARENA.startHold, 사장님 9/30): 발은 묶인 채 캐릭터마다 서 있는 모습(persona.idle)만 보인다.
    //  시트에 idle이 없는 기본 AI는 이 분기를 타지 않는다 (예전과 같다)
    if (me.feetHeld && this.persona?.idle && me.state === 'stand') {
      this.closeWant = this.closeBind = false;
      return this.holdStart(dt);
    }

    // 완전히 쓰러졌다: 칼을 머리 위로 들어 가리기만 한다 (팔에도 힘이 거의 없다)
    if (me.state === 'down') {
      this.closeWant = this.closeBind = false;
      me.move.set(0, 0);
      this.mode = 'withdraw';
      this.phase = 'ready';
      this.timer = realS(0.9);
      this.path.length = 0;
      this.pendingPassive = null;
      if (this.secretRun) this.secretAbort(); // 쓰러지면 비기도 끝
      this.hand.set(this.school.pose.cover[0], this.school.pose.cover[1]);
      this.handSpeed = 1.4;
      this.prevFoePain = foe.pain;
      this.prevMyPain = me.pain;
      this.moveHand(dt);
      return;
    }
    // 무릎 꿇었거나 일어나는 중: 다리는 못 놀리지만 칼은 쥘 수 있다 → 가만히 가리고만 있지 않고,
    //  사정거리 안까지 다가온 적은 아래에서도 위협하거나 짧게 친다 (발놀림은 아래에서 0으로 막는다)
    const kneeling = me.state !== 'stand';
    const stiff = bwStiff(me); // 뒤 박차기 헛침 경직 (11/19): 막기 · 공격 · 걸음 없음 — 칼은 검술 층 whiffDrag 가 끌려갔다가 쉴 자세로 (1.2 s 승인 꼴) · 비틀 걸음은 burst_whiff.js bwTick
    const limit = this.plan ? this.planRestAt() : this.restAt; // 공격적 기질 −10 · 아니면 20 (아래 aggressiveTemper) · 유파 플랜(11/14 — 이탈리아)은 띠마다 기력 셈(planRestAt)
    const resume = this.plan ? Math.max(STAMINA.aiResumeAt, limit + STAMINA.stageBack) : STAMINA.aiResumeAt; // 플랜: 쉼 문턱을 올렸으면(비기 몫) 다시 나가는 기력도 그만큼 위 (지침 한 칸 되돌림 stageBack 15 — 새 수 없음)
    if (me.stamina.value < limit) {
      if (this.plan && !this.staminaRest && limit < this.restAt) this.stats.plan.restLow++; // 재기: 무계획으로 낮춘 문턱 아래까지 쓴 뒤 쉼
      this.staminaRest = true;
    } else if (me.stamina.value >= resume) this.staminaRest = false;
    if (this.staminaRest && this.mode === 'watch') this.startWithdraw(0.8, this.school.withdraw.calm[0]);

    // 칼을 놓쳤다: 빈손으로는 칠 수 없다 → 하던 공격을 거두고 간격 밖으로 물러난다 (좀비처럼 맨손으로 달려들지 않는다)
    if (!me.armed && this.mode === 'attack') this.startWithdraw(0.8);

    // 무기가 부러졌다(칼날 끝쪽이 떨어져 나감): 잃은 칼 길이만큼 간격을 줄인다 (한 번씩, shrinkM).
    //  내 칼 → 내 간격 M(쓰러진 상대용 원래 간격 Mup 포함)과 기술 닿는 거리 보정, 상대 칼 → 상대 간격 어림 foeM·foeReach.
    //  마무리 간격(finish.js 가 처음 한 번 정하는 me.finish.gap)도 같은 비율로 — 부러진 뒤에 처음 정해질 수도 있어 매번 본다
    if (me.weaponBroken && !this.brokeM) {
      this.brokeM = brokenLoss(me);
      this.M = shrinkM(this.M, this.brokeM);
      if (this.Mup) this.Mup = shrinkM(this.Mup, this.brokeM);
      this.reachScale *= this.M.contact / (this.M.contact + 0.85 * this.brokeM);
    }
    if (this.brokeM && me.finish?.gap && !me.finish.gap.broken) me.finish.gap = { ...shrinkM(me.finish.gap, this.brokeM), broken: true };
    if (foe.weaponBroken && !this.foeBrokeM) {
      this.foeBrokeM = brokenLoss(foe);
      this.foeM = shrinkM(this.foeM, this.foeBrokeM);
      this.foeReach = Math.min(this.foeReach, this.foeBase(this.foeM, foe));
    }

    // 쓰러진 상대: 서 있는 상대의 간격 대신 누운 몸을 내려칠 간격(finish.js FINISH.ai × 무기 배율, 파이터의 finish.gap)을 쓴다
    //  (낮은 상대 진입: state 이름 대신 실제 몸 높이 — finish_entry.js)
    const downGap = lowFinishPosture(me, foe, lowFinishContinuing(me, foe)) && me.finish?.gap;
    if (downGap && !this.Mup) {
      this.Mup = this.M; // 서 있는 상대의 간격 (상대가 일어나면 되돌린다)
      this.M = { ...this.M, ...downGap };
    } else if (!downGap && this.Mup) {
      this.M = this.Mup;
      this.Mup = null;
    }

    // ── 보기 (반응 시간만큼 늦게) ──
    const s = this.sense.seen(L.reaction + realS(0.04) * this.anger); // 화나면 눈이 조금 늦다
    this.lastSeen = s; // 늦게 본 모습 (가로막기 · 무유파 플랜이 읽음)
    // 약한 자세 겨눔 (10/12 — vital_target.js): 늦게 본 모습을 기술 고르기·공격 준비가 읽는다
    this.vitalS = s;
    const c = me.bodies.chest.translation();
    // 몸의 움직임은 사람도 앞질러 내다본다 (걸어오는 사람이 지금 어디쯤인지): 본 위치 + 속도 × 반응 시간.
    //  칼을 휘두르기 시작하는 것처럼 갑자기 바뀌는 움직임은 내다볼 수 없다 → 그건 늦게 본다
    //  (칼 없이 도망치는 사람은 곧게 달아날 뿐이라 누구나 앞질러 본다)
    const ahead = L.reaction * (this.chasing ? 1 : L.predict);
    const dx = s.cx + s.vx * ahead - c.x;
    const dz = s.cz + s.vz * ahead - c.z;
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const ux = dx / d; // 나 → 상대 방향
    const uz = dz / d;
    this.d = d;
    if (me.feel?.touching && me.feel.normal.lengthSq() > 1e-8) (this.touchN ??= new THREE.Vector3()).copy(me.feel.normal).negate(), (this.touchT = this.sense.t); // 마지막 칼끼리 닿음의 상대 칼 쪽 (11/19 A9 칼끝 돌려 빼기 — 사람 touchTick 과 같은 셈 · 읽기만)
    // 무리 싸움 판단 (11/18 — 셋 이상 판만 · src/team_sense.js huntFree): 겨눈 상대가 나 아닌 몸과 붙었고 나를 붙잡은 적이 없음 — 상대가 들어오기를 기다리는 꼴(고노센 준비 · 싱지르 · 리솔루토 · 이베리아 무장 기다림)은 이때 기다리지 않음
    //  (11/18 재기: 이 꼴들이 1:1 의 '상대가 나를 친다'를 바탕으로 기다려, 동료와 붙은 상대 앞에서 영영 서 있거나 돌기만 함 — 2:1 을 못 끝낸 판의 까닭). 1:1 은 undefined (아래 갈래 그대로)
    if (me.foes && me.teamSense) {
      this.manyGo = manyW(this); // 다적의 자리 (11/19 — src/ai_lone.js · 일본): 수가 밀리면 몫 w
      this.tsFree = huntFree(this) || this.manyGo > 0; // … 기다리는 꼴을 안 기다림
    }
    this.digW = this.planOn ? digWeight(this) : 0; // 파고들기 몫 (11/14 사장님 '상대 무기가 나보다 길 때의 대처 … 모든 ai에게 기본으로' — 문 → 기울기 · DIG_PROTO.reach 0 = 옛 문 digNow)
    this.dig = this.digW > 0; // 파고들기 판 (몫이 있음)
    this.foeClosing = -(s.vx * ux + s.vz * uz); // 상대가 나에게 다가오는 빠르기 (m/s)
    const mv = me.bodies.pelvis.linvel();
    this.myClosing = mv.x * ux + mv.z * uz; // 내가 상대에게 다가가는 빠르기
    const r = me.right(_v1);
    this.foeLat = dx * r.x + dz * r.z; // 상대가 내 오른쪽으로 비껴 선 정도
    if (this.mind) mindTick(this, dt, s); // 유파 마음가짐 (11/18): 상대 상태 읽기 → 네 항목 옮김(집요함) · 내 걸음 옆 몫(횡보)
    if (me.weapon?.gun) return gunAI(this, dt); // 권총(??? 등급): 간격을 벌려 도망 다니며 쏜다 (gun.js)
    // 시험: 헛스윙 연습 (whiff_drill.js — 없으면 늘 false). 하는 동안은 드릴이 판단을 맡는다 — 미룬 패시브는 버린다(물러남 끝에 들어가 치지 않게)
    this.drillOut = !!this.drill && this.drill.out(this, d, dt);
    if (this.drillOut) this.pendingPassive = null;
    // 상대가 얼마나 몰아치는가: 다가오며 휘두르는 사람이면 곧장 벨 수 있는 자세(지붕·황소)로 기다린다
    const aggrNow = (this.foeClosing > 0.6 ? 0.6 : 0) + (Math.hypot(s.hvx, s.hvy) > 3 && d < this.foeReach + 0.6 ? 0.6 : 0);
    this.foeAggro += (Math.min(1, aggrNow) - this.foeAggro) * Math.min(1, dt / realS(2.5));

    // 맞혔나 / 맞았나 (움찔하는 것은 눈에 보이고, 맞은 것은 느낀다)
    if (foe.pain > this.prevFoePain + 0.05 && this.mode === 'attack') this.hitLanded = true;
    const hurt = me.pain > this.prevMyPain + 0.05;
    this.prevFoePain = foe.pain;
    this.prevMyPain = me.pain;
    if (hurt) {
      // 생각보다 멀리서 맞았으면 상대 칼이 더 멀리 닿는다고 고쳐 생각한다
      if (this.mode !== 'attack') this.foeReach = clamp(Math.max(this.foeReach, d + 0.1), this.foeM.reach, 2.5);
      if ((this.mode !== 'attack' || this.phase !== 'strike') && this.secretRun?.stage !== 'stiff' && this.secretRun?.stage !== 'instant' && this.secretRun?.stage !== 'mord' && this.secretRun?.stage !== 'riso') this.startWithdraw(this.planJp ? 0.8 * (1 - 0.5 * jpStill(this)) : 0.8); // 일본 (11/14): 바위 몸으로 버팀 — 물러남이 짧음 // 순간 베기·발도 도중(instant)도 끊지 않는다 — 그 몇 스텝은 대본 // 비기 경직 동안은 물러나지도 못한다 (핸디캡)
    }
    this.foeReach += (this.foeBase(this.foeM, foe) - this.foeReach) * dt * realRate(0.03); // 천천히 원래 생각으로
    this.gnsWatch(dt, d, hurt); // 고노센 경계 (10/25 08:0x 사장님 '⑤'): 상대가 고노센 쓰는 몸이 아니면 아무 일 없음 · 끄면 이 줄을 안 타 옛 판 그대로

    // 인내심: 시간이 지나면 줄어든다 → 판이 늘어지지 않는다
    const hurry = this.hurry();
    this.patience = Math.max(0, this.patience - (dt / realS(this.mind ? mindPatienceT(this) : this.pers.patienceTime)) * L.aggression * (this.mind ? mindAggr(this) : this.pers.aggr) * hurry); // 참을성 시간 patienceTime = 실제 초 (유파 기질 · 인물) · 유파 마음가짐(11/18): 선공 — 집요함이 옮긴 몫까지

    // 상대 칼이 내 몸 쪽으로 오나
    const th = this.threat(s, c, r, d);
    this.noThreat = th ? 0 : this.noThreat + dt;
    this.emote(dt, hurt, !!th && d < this.M.clinch + 0.4);
    // 밀치는 중(me.barge)에도 모드 분기는 그대로 돈다: 베기·찌르기를 시작하면 'swing'·'thrust', 막으며 물러서면(defVoid)
    //  closeWant 가 풀려 스틱 0 → 'release' 로 끝난다 (버틴 상대에게 누르기가 끝없이 남지 않게. 새 숫자 없음)
    this.closeQuarters(s, d);
    // 유파 비기 (10/9): 끊기지 않은 베기 수는 공격 꼴을 벗어나면 0 · 비기가 아니면 서보 힘 창은 1 · 상대 사건 비기는 지금 모습(반응 지연 0)으로 본다 — 패시브보다 먼저
    if (this.mode !== 'attack') this.combo = 0;
    if (this.mode === 'attack') this.lastAtkT = this.sense.t;
    if (this.binds) {
      const bt = bladesTouch(me, foe);
      this.binds.tick(dt, bt);
      if (bt && this.mode === 'attack') this.atkClash = true; // 이 공격 동안 칼끼리 부딪힘 (맺힘 셈 — checkBind 의 기하보다 넓게, 실제 접촉도)
    }
    if (this.secret?.when === 'gyeoksal') {
      // 동방 격살 AI (11/14): 내가 마지막으로 베인 뒤 지난 시간 — 사람 gyeoksalTick 의 woundAge 와 같은 셈 (격살 AI 만 · 다른 AI 판은 그대로)
      const nw = me.wounds?.length ?? 0;
      this.gkWoundAge = nw > (this.gkNw ?? nw) ? 0 : (this.gkWoundAge ?? Infinity) + dt;
      this.gkNw = nw;
    }
    if (!this.secretRun && me.powerMul !== 1) me.powerMul = 1;
    if (!this.secretRun && me.secretHit !== 1) me.secretHit = 1; // 결정타 판정 배율도 비기 밖에선 1
    if (kneeling && this.secretRun) this.secretAbort();
    if (this.secret && !kneeling && !stiff && !this.secretRun && !this.drillOut) this.secretScan(dt, c, r); // 헛스윙 연습 동안은 비기 사건을 보지 않는다 (whiff_drill.js)
    if (this.gk && !kneeling && !stiff && !this.secretRun && !this.drillOut) this.gyeoksalAi(d, dt); // 동방 격살 (11/14): 나서며 받은 막기 — 막기 꼴이 끝나도 기다림은 칼이 갈라질 때까지 (사람 창과 같음)
    if (this.spinArm) this.spinTick(dt, kneeling || stiff); // 싱지르 (10/24 AI 열림): 칼끝 거리 밖 무장 → 상대가 들어오면 한 바퀴 (상대 사건 없음 — secretScan 은 건너뜀)
    if (this.riso) this.risoTick(dt, kneeling || stiff); // 안다레 리솔루토 (11/14 AI 열림): 칼 우위 동안 덮인 채 상대 걸음에 맞춰 오감 → 창 0.6 s → 곧장 런지 (상대 사건 없음)
    if (this.press) this.mordTick(dt, kneeling || stiff); // 모르트슐라크 (10/24 AI 열림): 밀치기 누르기 1.5 s → 창 0.6 s → 상대 머리가 닿으면 일격 (상대 사건 없음)
    if (this.plan) this.planTick(dt, d, hurt, s); // 유파 플랜 전략 층 (11/14 — 국면 판정 0.2 s 마다 + 사건 때 곧장 · 반사 층(막기 · 피하기 · 맞받기 · 비기)은 위 · 아래 그대로 매 스텝)
    if (this.read) readTick(this, dt, d, s, th); // 수 읽기 그릇 (3 단계): 본 위협 · 칼 든 거리 · 보이는 대가 적기 (유파 덧칸 앞 — 그 몫들이 이 기억을 읽음 · 굴림 없음)
    if (this.ibPlan) ibTick(this, dt, th, hurt); // 이베리아 플랜 (2 단계): 원 사이를 치는 버릇 기억 · 옆 박차기 진행 · 무장 기다림 끝 (굴림 없음)
    // 독일 파고들기 (3 단계 11/14): 간 보기 · 물러남 · 막기에서 상대 헛침(seize 의 recovering 과 같은 셈 — 늦게 본 모습)을 본 한 번에 굴림
    if (this.deCue) deCueTick(this, s); // 11/19 띠 높음: 칼 든 낌새 (읽고 박차기의 첫 문 — 굴림 없음)
    if (this.deLeave && !kneeling && !stiff && (this.mode === 'watch' || this.mode === 'withdraw') && deLeaveTick(this, s, d, th)) this.voidBurst(); // 11/19 띠 높음 출발 읽기: 감아 든 꼴을 읽고 서서 기다리다 상대가 칼이 떠나면 닿는 거리에 들면 그때 뒤로 박참 (물러나 피하기 꼴로)
    if (this.planDe && !kneeling && !stiff && (this.mode === 'watch' || this.mode === 'withdraw') && deKnee(this, s, d)) {
      // 11/19 G6: 내 곁눈 베기가 무릎을 꺾은 상대 — 다음 간 보기 박자를 기다리지 않고 곧장 끝내기 (ai_plan_de.js deKnee)
    } else if (this.planDe && !kneeling && !stiff && (this.mode === 'watch' || this.mode === 'withdraw' || this.mode === 'defend')) {
      const recovering = this.sense.recentHandSpeed(L.reaction, realS(0.6)) > 3.5 && Math.hypot(s.hvx, s.hvy) < 1.8;
      if (!(this.deNach && deNachTick(this, s, d, th))) deDigTry(this, s, d, recovering); // 11/19 띠 높음: 읽고 박찬 뒤 뒤 칼이 먼저 (냈으면 그 스텝 파고들기 굴림 없음)
    } else if (this.deNach) deNachTick(this, s, d, th); // 뒤 칼이 끝났나 · 비꼈나 · 기다림 시간 (공격 꼴 · 무릎 — 내지 않음)
    if (this.planCn) cnTick(this, dt, d, s, th); // 동방 플랜 전략 층 덧칸 (11/14): 수 읽기 기억 · 유도 박자 (고노센 경계 무모는 공통 W.reck)
    if (this.dbn && !kneeling && !stiff) msDebanaTick(this, s, d, dt, th, EV_REARM); // 걸음에 치기 (11/17 — ai_measure.js): 열린 들어옴 — 상대가 내 칼끝 + 0.3 안에 들면 한 번 굴려 그 걸음에 침 (줄을 이미 닫았어도)

    if (stiff) {
      // 뒤 박차기 헛침 경직 (11/19 [사장님 결정]): 위협이 와도 막지 않고(respond 도 거름) 공격도 시작하지 않음 — 굳음이 끝나면 간 보기부터 (bwStiffen 이 꼴을 'watch' 로)
    } else if (kneeling) {
      // 다리를 못 쓰니 물러나거나 파고들 수 없다: 위험이 오면 그래도 막고, 아니면 사정거리 안에 있을 때만
      //  이따금 짧게 찌른다 (watch()의 적극적인 빈틈 찾기는 쓰지 않는다 — 일어나는 중엔 너무 무모하다)
      if (th && this.mode !== 'attack' && this.noticedThreat(th)) this.respond(th, d);
      else if (this.mode === 'attack') this.attack(dt, s, d, th);
      else {
        this.decideTimer -= dt;
        if (this.decideTimer <= 0) {
          this.decideTimer = realS(rand(0.3, 0.6));
          const canPoke = d < this.M.contact + 0.15 && this.foe.alive && this.foe.state === 'stand' && !th;
          if (canPoke && Math.random() < 0.5 * L.read) {
            this.startAttack(this.pickTech(s, 'stepin'), 'stepin', { noFeint: true, fastChamber: true, skipChamber: true });
          } else {
            this.hand.set(this.school.pose.point[0], this.school.pose.point[1]); // 칼끝을 겨눠 위협만 한다
            this.handSpeed = 1.0;
          }
        }
      }
    } else if (this.mode === 'watch') this.watch(dt, s, d, th);
    else if (this.mode === 'attack') this.attack(dt, s, d, th);
    else if (this.mode === 'defend') this.defend(dt, s, d, th);
    else if (this.mode === 'secret') this.secretUpdate(dt, s, d);
    else this.withdraw(dt, s, d, th);
    if (this.icpPre && this.mode !== 'defend') this.icpPre = false; // 막기 2.0 미리 줄 닫기 (11/17): 막는 꼴을 떠났으면 끝
    if (this.glCover && !this.icpPre) this.glCover = null; // ③ 자세 → 칼길 (11/17): 읽은 줄 덮기도 함께 끝
    if (this.glBeat && this.mode !== 'watch') this.glBeat = null; // ③ 공격 직전 자세 박자: 간 보기를 떠났으면(막기 · 물러남 · 공격) 끝

    // 일본 발도 대기 (10/10 02:4x): 상대 간격 밖에 iaiArmTime 초 머물면 발도 대기 자세 (간격 안·공격·막기면 풀림). 고노센은 이 자세에서만 (cond.armed) · 11/19 사람과 같은 선 채 허리 대기(전 웅크림 — 사장님 'AI 도 원전 꼴')
    //  10/25 22:3x · 22:5x 사장님 '거리와 상관없이 … 아무 행동 없이 2초' · '준비가 활성화되면 걸어도 유지' (SECRET.gnsReady 'idle' — 사람과 같은 셈 secret.js gnsArmTick): 공격 꼴 · 막기 꼴 · 비기 · 맞음 ·
    //   무릎 꿇음 · 헛스윙 연습이면 풀림 · 준비 전엔 걸음 뜻(moveFeet 의 스틱 원값 — 사람 스틱과 같은 칸)도 셈을 0 으로 · 거리는 안 봄. 'dist' 판 = 아래 옛 셈 그대로
    if (this.iaiArm) {
      const busy = this.mode === 'attack' || this.mode === 'defend' || (!!this.secretRun && this.secretRun.stage !== 'instant') || this.drillOut; // 헛스윙 연습 동안은 대기하지 않는다
      const outside = gnsOutside(d, { foeReach: this.foeReach, reach: this.M.reach, contact: this.M.contact }, this.iaiArm.armed, 1); // 고노센 들어옴 AI 판(10/25 — 기본 끔)의 긴 칼 상대 규칙 · 끄면 옛 셈
      gnsArmTick(this.iaiArm, dt, busy || kneeling || hurt || !!me.iaiDraw, gnsMoving(me), { outside: outside && !kneeling, busy: busy || !!me.iaiDraw }, armHold(me)); // 판 시작 정지 동안 셈 0 (10/27 23:0x — 서 있는 모습 인물은 그동안 여기 안 옴 · 기본 AI 몫) · 11/16 뽑는 중(iaiDraw)도 행동
      if (this.planJp && !kneeling) jpArmRead(this, dt); // 11/16 뽑기 읽기 (AI_PLAN_JP.drawRead): 칼집이 위험하면 납도를 미루고 · 칼집에 든 채 위험하면 먼저 뽑음
      iaiReadyPose(me, this.iaiArm.armed && this.mode !== 'attack', dt, this.mode !== 'attack' ? this.iaiArm.sheathe : 0); // 11/14 납도 (SECRET.iaiSheathe): 준비 전 iaiSheathe 초 동안 칼을 칼집에 (사람과 같은 셈)
    }
    this.moveHand(dt);
    this.uniqBodyTick(dt); // 고유 동작 강화의 몸 (11/19 보정 v2 묶음 A7 — 사람과 같은 칸)
    this.moveFeet(dt, d);
    if (kneeling) me.move.set(0, 0); // 무릎 꿇거나 일어나는 중엔 발을 옮길 수 없다 (칼만 움직인다)
    if (me.bwAtk && this.mode !== 'attack') bwAtkDrop(me); // 뒤 박차기 헛침 경직 (11/19): 친 뒤(afterStrike) 없이 공격 꼴을 떠난 칼은 셈에서 지움
  }

  // ───────────────────────── 부활 (revive.js) ─────────────────────────
  /** 부활하는 동안: 발을 멈추고 칼을 지금 자세로 든 채 기다린다 (공격하지 않는다). 처음 한 번 감정을 비운다 (떨림도 멎는다) */
  /**
   * 판 시작 정지 동안 서 있는 모습 (persona.idle = { guard, gesture }, 캐릭터 PM).
   *  발은 절대 움직이지 않는다(move 0, 기술 걸음 없음). 시간은 ARENA.startHold 하나만 읽는다.
   *  gesture: stomp 칼을 어깨에 걸친 채 들썩 / settle 자세를 한 번 비틀었다 고쳐 잡음 / lowTip·still 가만히 / pointFace 칼끝을 얼굴에 겨눴다가 제 자세로
   */
  holdStart(dt) {
    const me = this.me;
    const I = this.persona.idle;
    const G = this.school.guards;
    const guard = G.find((g) => g.name === I.guard) || this.guard;
    const u = ARENA.startHold > 0 ? clamp(me.fightT / ARENA.startHold, 0, 1) : 1; // 정지 구간 안의 위치 0~1
    let px = guard.pad[0];
    let py = guard.pad[1];
    let speed = this.pers.guardSpeed;
    if (I.gesture === 'stomp') {
      py += 0.035 * Math.sin(u * Math.PI * 6); // 발 대신 어깨가 들썩인다 (세 번)
    } else if (I.gesture === 'settle' && u < 0.45) {
      px += 0.08; // 한 번 비틀어 잡았다가
      py -= 0.06;
    } else if (I.gesture === 'pointFace' && u < 0.5) {
      const point = G.find((g) => g.name === 'langort');
      if (point) (px = point.pad[0]), (py = point.pad[1]); // 칼끝을 상대 얼굴 쪽으로 곧게 (빠르기는 기질의 guardSpeed 그대로 — 하한 없음, 디렉터 9/30)
    }
    me.move.set(0, 0);
    this.mode = 'watch';
    this.phase = 'ready';
    this.path.length = 0;
    this.feint = null;
    this.feintPts = 0;
    this.feintHold = 0;
    this.stepT = 0;
    this.guard = guard; // 정지가 풀리면 이 자세에서 싸움을 시작한다
    this.hand.set(px, py);
    this.handSpeed = speed;
    this.prevFoePain = this.foe.pain;
    this.prevMyPain = me.pain;
    this.moveHand(dt);
  }

  /** 지배 감정 이름 (없으면 null) — 감정 판정(this.emoCore)이 가진 값. 시작 감정·부활이 여기로 정한다 */
  get emotion() {
    return this.emoCore.emotion;
  }

  set emotion(v) {
    this.emoCore.emotion = v;
  }

  holdForRevive(dt) {
    const me = this.me;
    if (!this.reviving) {
      this.reviving = true;
      this.emo.fear = this.emo.anger = this.emo.obsession = 0;
      this.emotion = null;
      this.fear = this.anger = this.obsession = 0;
      me.emoMods = emoMods(null, 0);
    }
    me.move.set(0, 0);
    this.mode = 'watch';
    this.phase = 'ready';
    this.path.length = 0;
    this.feint = null;
    this.feintPts = 0;
    this.feintHold = 0;
    this.stepT = 0;
    this.hand.set(this.guard.pad[0], this.guard.pad[1]);
    this.handSpeed = this.pers.guardSpeed;
    this.prevFoePain = this.foe.pain;
    this.prevMyPain = me.pain;
    this.moveHand(dt);
  }

  /**
   * 부활이 끝났다: 싸움이 끝난 줄 알던 상태를 버리고 집념을 지배 감정으로 다시 싸운다.
   *  감정 규칙(emote)은 그대로 — 세기(revive.obsession)와 텀(revive.obsessionHold 동안 다른 감정이 밀어내지 못함)만 정해 준다
   */
  resumeAfterRevive() {
    this.reviving = false;
    this.closeWant = this.closeBind = false;
    const R = this.me.revive || {};
    this.emo.fear = this.emo.anger = 0;
    this.emo.obsession = Math.min(1, R.obsession ?? 0.8);
    this.emotion = 'obsession';
    this.fear = this.anger = 0;
    this.obsession = this.emo.obsession;
    this.emoCore.restAll = this.emoCore.t + (R.obsessionHold ?? 10);
    this.emoCore.rest.obsession = -1;
    this.me.emoMods = emoMods('obsession', this.emo.obsession);
    // 하던 공격·속임수·이어치기를 버리고 간 보기부터 (물고 늘어지니 참을성은 바닥)
    this.mode = 'watch';
    this.phase = 'ready';
    this.path.length = 0;
    this.chain = 0;
    this.bound = false;
    this.feint = null;
    this.feintPts = 0;
    this.feintHold = 0;
    this.stepT = 0;
    this.hitLanded = false;
    this.cautious = false;
    this.desperate = false;
    this.patience = Math.min(this.patience, 0.2);
    this.guardTimer = 0;
    this.decideTimer = 0;
    this.emoCore.sawDisarmed = false; // 칼을 다시 쥐었다
    this.threatSeen = this.threatId;
    this.noThreat = 1;
    this.emoCore.parryTimes.length = 0;
    this.foeReach = this.foeBase(this.foeM, this.foe);
    this.prevFoePain = this.foe.pain;
    this.prevMyPain = this.me.pain;
  }

  // ───────────────────────── 간 보기 ─────────────────────────
  watch(dt, s, d, th) {
    const L = this.level;
    this.phase = 'ready';
    if (th && this.planJp && jpGnsIgnore(this, th, d)) th = null; // 일본 고노센 (3 단계): 준비가 켜졌고 상대가 제 칼끝 밖이면 먼 위협에 막기로 준비를 풀지 않음 (위협 하나에 한 번 굴림 · 거리는 스텝마다)
    if (th && this.respond(th, d)) return;
    if (this.drillOut) return this.drillWatch(dt, s, d); // 시험: 헛스윙 연습 (whiff_drill.js) — 들어오는 칼 받기만 위에서 평소대로
    if (this.pendingPassive?.left != null && this.passivePending(s, d)) return; // 미룬 패시브 (물러남 끝 斂翅 · 간격 밖에서 굴려 나온 돌려 물러남)
    // 싱지르 무장 (10/24): 같은 걸쇠 — 무장된 동안은 먼저 치지 않고 간을 보며(발은 holdDist 그대로 다가섬) 상대가 칼끝 거리 + aiFire 안에 들면 spinTick 이 한 바퀴.
    //  걸쇠가 없으면 롤랑이 무장한 뒤 상대가 칼끝 거리 + 0.6 m 에 오자마자 보통 공격을 열어 무장이 풀렸다(첫 시험 — 낸 수 0). 들어오는 칼(위 respond)은 그대로 받는다
    //  인물 손잡이 pers.spinHold (10/29 15:5x — 사장님 '롤랑과 베르나르도의 … 싸움 스타일도 바꾸도록 해'): 걸쇠는 둘 다 같고, 발만 다르다 —
    //   true(기본 · 롤랑) = 칼끝 거리에서 서서 상대가 들어오기를 기다림(전 그대로) · false = 내가 걸어 들어가 상대를 칼끝 거리 안에 넣음(holdDist — 15:5x ~ 21:0x 베르나르도.
    //   21:0x '롤랑의 상극' 부터 베르나르도도 true — 쓰는 인물 없음 · 둘이 함께 내는 맞냄에서 걸어 들어간 쪽이 졌다: docs/characters/temperament_2026-10-29.md §7-5)
    if (this.ibPlan && !this.tsFree && ibWatch(this, s, d, CALM_T)) return; // 이베리아 플랜 (2 단계): 무장 뒤 안 들어오면 사슬로 · 칼끝 밖 무장 기다림 · 옆 박차기 뒤 나선 걸음 베기 · 원 돌려 보이기
    if (this.spinArm?.armed && !this.tsFree) return; // 무리 싸움 (11/18 tsFree — 겨눈 상대가 남과 붙어 나를 칠 일이 없음): 들어오기를 기다리는 무장은 소용없음 — 보통 판단으로
    // 안다레 리솔루토 무장 (11/14 사장님 '리솔루토도 쓰게해' — risoTick): 같은 걸쇠 — 칼 우위 동안 칼끼리 붙어 있으면 먼저 치지 않고(덮음을 베기로 끊지 않게 — 사람 조건 '휘두르지 않음') 발은 상대 걸음에 맞춘다(moveFeet). 들어오는 칼(위 respond)은 그대로 받는다
    if (this.riso?.armed && !this.tsFree) return;
    if (this.plan && this.planBind(s, d)) return; // 유파 플랜 첫 고리 (11/14 이탈리아): 칼이 맞닿은 순간 빼서 찌르기 쪽으로 기울임
    // 모르트슐라크 몸 붙이기 (10/24): 같은 걸쇠 — 미는 동안은 먼저 치지 않는다(누르기가 베기로 끊기지 않게 — fighter.closeStep 'swing'). 들어오는 칼(위 respond)은 그대로 받는다.
    //  붙으러 걸어 들어가는 동안은 칠 때가 오면 친다(10/24 13:3x 사장님 '걸어가며 치기도 같이 넣어' — SECRET.mordWalkStrike · 0 이면 걸어가는 동안도 걸쇠 — 12:0x 판). 치면 붙이기는 끝(mordTick — 간 보기를 벗어남)
    if (this.press?.go && !(this.mordWalking())) return;
    // 치려는 낌새(간격 가까이서 칼을 들며 다가온다) → 들어오는 순간을 먼저 치거나(Vor), 물러난다
    if (this.planJp && !this.tsFree && jpGnsHold(this, s, d)) return; // 무리 싸움 (11/18 tsFree): 겨눈 상대가 남과 붙었으면 기다리지 않음 · 일본 고노센 (3 단계): 준비가 켜졌으면 낌새에 먼저 치거나 물러나지 않고 기다림 · 선 밖이면 맞으러 나감 (굴림 — 낌새 하나에 한 번)
    const seat = this.planJp && jpGnsSeat(this); // 일본 고노센 (11/19): 칼이 칼집에 든 준비 — 아래 미리 줄 닫기 · 걸음에 치기는 칼을 뽑아야(0.6 s) 해서 준비만 풀림 → 건너뜀 (걸어 드는 상대는 비기 셈 · jpGnsHold 가 맡음)
    if (!seat && this.guardRead(s, d, dt)) return; // ③ 자세 → 칼길 (11/17): 걸어 들어오는 상대의 보이는 자세 — 그 자세의 기본 줄을 미리 덮음 (들어옴 하나에 한 번 read)
    if (!seat && this.anticStep(s, d, dt)) return; // 막기 2.0 미리 줄 닫기 (11/17): 덮은 채 걸어 들어오는 상대 — 그 줄을 미리 닫음 (띠 기울기)
    if (!seat && msRead(this, s, d, dt, EV_REARM)) return; // 간격과 박자 (11/17): 상대가 내 선 안으로 걸어 듦 — 줄 닫기 · 물러남 (띠 기울기)
    if (this.preThreat(s, d, dt)) return;
    if (this.seize(s, d, dt)) return;
    if (this.glBeat && this.glBeatTick(dt, s)) return; // ③ 자세 → 칼길 (11/17): 공격 직전 자세 옮김 한 박자 — 끝나면 그 자세에서 침

    // 자세 바꾸기 (잠깐씩 멈추며)
    this.guardTimer -= dt;
    if (this.guardTimer <= 0) {
      this.guardTimer = realS(this.pers.rhythm * rand(0.6, 1.4)) * (this.planJp ? 1 + jpStill(this) : 1); // 자세 바꾸는 박자 rhythm = 실제 초 · 일본 서 있기(11/14): 자세를 드물게
      this.guard = this.pickGuard(s);
      if (this.plan) this.planBeat(s, d); // 유파 플랜 유도 (11/14 이탈리아 — 자세 박자마다 한 번: 칼 맞대기 · 꾐)
      if (this.planDe) deBeat(this); // 독일 (11/14 3 단계): 유도 — 바보 자세로 칼끝 끝에 서서 내려베기를 꾐 (4 부터)
    }
    this.hand.set(this.guard.pad[0], this.guard.pad[1]);
    if (this.planJp && this.jpPre) this.hand.set(this.school.parry[this.jpPre][0], this.school.parry[this.jpPre][1]); // 일본 높음 되풀이: 그 줄 막기(흘려 받기) 자리에 미리
    if (this.planEngage) this.hand.set(this.school.pose.point[0], this.school.pose.point[1]); // 칼 맞대기: 칼끝을 상대에게 겨눈 채 (planFeet 가 칼이 닿을 때까지 조금씩 다가감)
    this.handSpeed = this.pers.guardSpeed; // 천천히 차분하게: 휘두르기로 보이지 않게 (검술 층의 자동 내딛기가 걸리지 않는다)
    if (this.planFree && freeBeat(this, s, d)) return; // 무유파 플랜 (3 단계 · 11/14): 쳐내며 들어감 — 상대 칼끝 바로 밖에서 그 칼을 내려쳐 비키며 내딛음 (AI_PLAN.beat 마다 한 번 굴림)

    // 기회를 본다 (사람처럼 가끔씩 판단)
    this.decideTimer -= dt;
    if (this.decideTimer > 0) return;
    this.decideTimer = realS(rand(0.06, 0.14));
    const opp = this.opportunity(s, d);
    let need = 1 - 0.3 * ((this.mind ? mindAggr(this) : this.pers.aggr) * L.aggression - 0.8) + (this.mind ? mindNeed(this) : 0); // 유파 마음가짐(11/18): 선공 — 공격 성향 · 문턱 (집요함이 옮긴 몫까지)
    if (this.foe.stamina.level > 0 && !this.mind) need -= (this.foe.stamina.exhausted ? 0.45 : 0.2) * (this.plan ? 1 + 0.5 * this.planK : 1); // 유파 플랜 띠 기울기(11/14 기력 계획): 지친 상대를 더 몰아침 — 상대 기력은 머리 위 막대로 보임 (stamina_hud.js)
    // 겁먹으면 확실한 순간(헛친 뒤·쓰러진 상대)에만 들어간다
    if (opp.kind !== 'recover' && opp.kind !== 'finish') need += this.fear * 0.7;
    if (this.planJp) need += jpNeed(this, opp); // 일본 (11/14): 스택이 적을수록 참고 쌓일수록 먼저 · 고노센 준비 동안 기다림
    if (this.planCn) need = cnNeed(this, need, opp.kind); // 동방 플랜 (11/14): 겹이 쌓이면 몰아치기를 줄임 · 유도 동안 먼저 치지 않음 (큰 틈은 그대로)
    if (DIG_PROTO.ai && this.dig && !this.Mup && opp.kind !== 'recover' && opp.kind !== 'finish') need = digWallNeed(this, need); // 파고들기 A5 (11/14 사장님 'A안 켜고' — 기본 켬): 상대 등이 울타리 · 지친 상대면 몰아침
    if (this.read) need += readNeed(this, opp); // 수 읽기 (3 단계): 상대 유파 대표 위험(가운데부터) · 대가 창 · 상대 기력(높음)
    if (this.mind && opp.kind === 'patience' && this.patience <= 0) need = Math.min(need, opp.score); // 유파 마음가짐 (11/19 합침 — 선공은 기울기): 참을성이 다 닳으면 문턱(일본 플랜 · 읽기 몫 포함)을 넘음 — '얼마나 오래'는 참을성 길이 · '언제'는 아래 거리 · 공격 문(고노센 뽑기 걸쇠 jpGnsDrawHold · 경계 선)이 정함
    if (this.manyGo > 0) need -= this.mind.many.press * this.manyGo; // ── 다적의 자리 (11/19 — src/ai_lone.js · 일본): 수가 밀리면 먼저 닿는 적을 몰아침
    const reachOut = this.watchReachOut();
    if (this.passives.length && !(this.planJp && jpGnsKeep(this)) && this.passiveWatch(s, d, opp, reachOut)) return; // 패시브 (standoff·foeStepIn) — 목록이 비면 건너뜀 · 일본 고노센 준비를 지키는 중(3 단계)엔 出端 패시브로 먼저 치지 않음
    const score = this.plan ? this.planGamble(opp.score) : opp.score; // 무계획(11/14 — 굴림 몫): 빈틈 판단이 흐림 · 플랜 없는 몸은 그대로
    if (this.plan && this.planLuck > 0 && d < this.holdDist() + reachOut && (score >= need) !== (opp.score >= need)) this.stats.plan[score >= need ? 'blurFire' : 'blurMiss']++; // 재기: 흐림 탓에 나쁜 때 냄 · 좋은 때 놓침
    if (score >= need && d < this.holdDist() + reachOut) {
      if (this.press && !this.mordPressGo('watch')) return; // 모르트슐라크 (10/24 12:0x 판 — SECRET.mordNear 0 일 때만): 칠 때를 본 순간 인물 밀치기 확률로 베는 대신 몸을 붙여 민다 · 14:2x 부터는 보통 AI 대로 친다
      if (this.gnsW?.ready && !this.gnsW.reck && this.gnsAct(s, opp)) return; // 고노센 경계 (10/25): 준비된 고노센 상대 — 결행 또는 속임 (무모로 경계를 접은 준비 동안은 보통 공격)
      if (GL_BEAT_WHY.has(opp.kind) && this.glBeatGo(s, opp.kind)) return; // ③ 자세 → 칼길 (11/17): 느긋한 틈 — 자세를 먼저 골라 손을 보냄 (한 박자 뒤 그 자세에서 고름 · 이미 그 자세면 곧장)
      if (this.startAttack(this.pickTech(s, opp.kind), opp.kind)) {
        if (this.plan && opp.kind === 'stepin') this.stats.plan.stepin++; // 재기: 플랜이 받은 '들어옴' 공격
        if (this.dig && opp.kind === 'recover') (this.stats.dig ??= digStats()).recover++; // 재기: 파고들기 — 상대가 헛친 틈에 건너 들어감
      }
    }
  }

  /** 간 보기에서 칠 수 있는 거리의 여유 (holdDist 위로): 빈손 상대는 조금 멀어도 뛰어들며 친다 */
  watchReachOut() {
    return this.chasing ? 1.0 : 0.4;
  }

  /**
   * ③ 자세 → 칼길 — 공격 직전 자세 (11/17 · config GUARD_LINE.beat · [사장님 11/17 결정 7] 한 박자 0.2 s): 느긋한 틈(GL_BEAT_WHY)에 치기로 정하면
   *  간 보는 목록 w 로 자세를 고르고(pickGuard — 지금 자세도 후보) 손을 그 자세로 보낸다 — 박자 동안 닿는 빠르기(손 거리 ÷ 박자 · 위 막기 손 빠르기 · 아래 간 보기 손).
   *  박자가 끝나면 그 자세에서 기술을 고른다(pickTech — 보이는 손 자세의 줄). 손이 이미 그 자세(준비 자리 건너뜀과 같은 0.06 안)면 박자 없이 곧장 → false.
   *  공격 문(atkGate)이 닫혀 있으면 박자를 열지 않는다 → true (이번 결정은 거절 — 전처럼) · 자세 표가 없는 유파(무유파)는 박자 없음 → false
   */
  glBeatGo(s, why) {
    if (!guardsOf(this.art.tradition).length) return false; // 자세 표 없는 유파(무유파) — 약속할 줄이 없어 박자 없음 (전처럼 곧장)
    if (atkGate(this, why)) return true; // 공격 문이 지금 닫힘 — 박자 없이 (startAttack 이 거절하던 것과 같음)
    const g = this.pickGuard(s, true);
    this.guard = g;
    const S = (this.stats.gl ??= glStats());
    const dist = padDist([this.me.handOffset.x, this.me.handOffset.y], g.pad);
    if (dist <= 0.06) return void S.beatSkip++, false;
    S.beat++;
    const T = GUARD_LINE.beat;
    this.glBeat = { t: T, why, v: Math.min(this.level.parrySpeed, Math.max(this.pers.guardSpeed, dist / T)) };
    return true;
  }

  /** 공격 직전 자세 박자 한 스텝 (watch — 받기 · 낌새 · 붙잡기 뒤): 손을 고른 자세로 · 박자가 끝나면 그 자리에서 고른 기술로 공격 (공격 문이 막으면 간 보기 그대로) */
  glBeatTick(dt, s) {
    const B = this.glBeat;
    this.hand.set(this.guard.pad[0], this.guard.pad[1]);
    this.handSpeed = B.v;
    B.t -= dt;
    if (B.t > 0) return true;
    this.glBeat = null;
    this.glBeatNow = true; // 재기: 이 공격은 박자 뒤 (도구가 startAttack 에서 읽음)
    if (this.startAttack(this.pickTech(s, B.why), B.why)) (this.stats.gl ??= glStats()).beatFire++;
    this.glBeatNow = false;
    return true;
  }

  /**
   * ③ 자세 → 칼길 — 읽기 (11/17 · [사장님 11/17 결정 3 · 4]): 간 보는 중 상대가 걸어 들어오면(빈틈 읽기 '들어옴'과 같은 0.45 m/s · 내 선 + 0.3 안 — 간격과 박자 msRead 와 같은 자리)
   *  늦게 본 상대 손 자리의 자세(nearGuard — 공격하는 쪽과 같은 함수 · 사람 상대도)가 줄을 약속하면 들어옴 하나에 한 번 read 몫으로 굴려 그 기본 줄을 미리 덮는다(미리 줄 닫기 꼴 anticGo).
   *  덮기 전에 간격과 박자 걸음에 치기(msDebanaOpen · msDebanaTry — 상대가 내 칼끝 + 0.3 안이면 debana × 띠 기울기 · 아직 멀면 들 때 msDebanaTick)를 msRead · anticStep 과 같은 차례로 — 나오면 그 걸음에 침.
   *  휘두름이 보이면 보통 가로막기(defend 의 icpAim)가 실제 칼 길로 고쳐 겨눔 — 틀린 읽기는 손을 옮기는 시간을 그대로 냄. 걸쇠 = preThreat · anticStep 과 같은 EV_REARM
   */
  guardRead(s, d, dt) {
    const L = msLine(this);
    const enter = this.foeClosing > 0.45 && d < (L > -Infinity ? L : this.foeReach) + 0.3 && s.state === 'stand' && s.armed && this.me.armed;
    if (!enter) {
      this.grOff = (this.grOff ?? 0) + dt;
      if (this.grOff > EV_REARM) this.grArmed = true;
      return false;
    }
    this.grOff = 0;
    if (this.grArmed === false) return false;
    const G = readGuard(this.foe, s);
    if (!G) return false; // 읽을 자세가 아직 없음 — 걸쇠는 그대로 (들어오는 사이 자세가 잡히면 그때 굴림)
    this.grArmed = false;
    const S = (this.stats.gl ??= glStats());
    S.enter++;
    if (!(Math.random() < this.level.read)) return false;
    S.go++;
    msDebanaOpen(this); // 간격과 박자 걸음에 치기 (11/17 — msRead · anticStep 과 같은 차례): 들어옴 하나 열기 → 칼끝 + 0.3 안이면 줄 닫기 앞에 굴림 · 아직 멀면 들 때 굴림(msDebanaTick — 덮은 줄 icpPre 에서도)
    if (d < this.M.reach + 0.3 && msDebanaTry(this, s)) return void S.debana++, true;
    this.anticGo(s, G.line);
    return true;
  }

  /**
   * 시험: 헛스윙 연습의 간 보기 (src/whiff_drill.js — drillOut 일 때만 watch 가 부른다). 자세 바꾸기는 평소 간 보기와 같고,
   *  때가 되고(drill.next) 드릴 거리 근처면 그 자리에서 보통 기술로 친다 — 걸음·다가가기 없음(drillAtk: attack·stepTime·moveFeet). 닿지 않으면 afterStrike 가 헛침을 알린다
   */
  drillWatch(dt, s, d) {
    this.guardTimer -= dt;
    if (this.guardTimer <= 0) {
      this.guardTimer = realS(this.pers.rhythm * rand(0.6, 1.4)); // 자세 바꾸는 박자 rhythm = 실제 초
      this.guard = this.pickGuard(s);
    }
    this.hand.set(this.guard.pad[0], this.guard.pad[1]);
    this.handSpeed = this.pers.guardSpeed;
    if (this.drill.due(this, d) && this.startAttack(this.pickTech(s, 'drill'), 'drill', { noFeint: true, noPending: true, drill: true })) this.drill.fired();
  }

  /** 간을 볼 거리: 상대 칼이 닿는 거리 + 여유. 인내심이 줄수록 여유를 줄여 간격 끝에 선다 */
  holdDist() {
    if (this.drillOut) return this.drill.dist(this); // 시험: 헛스윙 연습 — 드릴 거리 (물러남이 거기서 끝난다)
    // 싱지르 무장 + 기다리지 않는 인물(pers.spinHold false — 10/29 15:5x ~ 21:0x 베르나르도 · 지금 쓰는 인물 없음): 내기 거리(칼끝 거리 + aiFire)의 절반 안쪽까지 걸어 들어가 상대를 넣는다 — 들어서면 spinTick 이 낸다
    if (this.spinArm?.armed && !this.pers.spinHold && !this.chasing) return this.M.reach + SECRET.altib.aiFire * 0.5;
    if (this.mindStayT > this.sense.t && this.me.armed && !this.chasing) return CLOSE.pommelDist; // 유파 마음가짐 (11/19 — 거리): 내 칼 뒤 붙어 남는 동안은 손잡이 찍기 거리
    const L = this.level;
    let m = (this.mind ? mindMargin(this) : this.pers.margin) * (0.3 + 0.7 * this.patience) * (0.6 + 0.4 * L.discipline * (1 - 0.3 * this.anger)); // 화나면 규율이 흐트러진다 · 유파 마음가짐(11/18): 거리 — 집요함이 옮긴 몫까지
    if (this.guard?.name === 'alber') m -= 0.12; // 바보 자세: 머리를 비워 두고 조금 더 다가가 유인한다
    if (this.cautious && !this.mind) m += 0.2; // 유파 마음가짐(11/18): 피를 더 흘리는 상대 반응은 집요함이 갈음
    m += this.fear * 0.35; // 겁먹으면 상대 칼에서 더 멀찍이 선다
    m -= this.obsession * 0.15; // 물고 늘어질 땐 간격 끝보다 조금 더 안쪽에 선다
    m += (1 - this.me.vigor) * 0.3; // 다쳐서 힘이 빠지면 더 조심스럽게 선다
    if (!this.me.armed && !this.mind) m += 0.6; // 칼을 놓쳤으면 상대 칼이 닿지 않게 멀찍이 선다 (마음가짐 몸은 아래 묶음 뒤에 더함)
    const mW = m; // 고노센 경계 선 밖 여유 (10/25 사장님 '⑤' — 경계를 지키는 동안은 아래 무모 몫을 얹지 않음 · 무 · 낮음이 선을 넘는 것은 굴림 W.reck 하나로 — 11/14 '고노센도 무모하게 넘고')
    if (this.plan && this.planLuck > 0) m *= 1 - 0.5 * this.planLuck; // 무모 (11/14 — 유파 플랜 굴림 몫): 상대 칼끝 거리 밖 여유를 덜 셈 (낮음 ⅔ → 여유 ⅔) · 플랜 없는 몸은 이 줄을 안 탐
    if (this.planCn) m = cnHoldM(this, m); // 동방 플랜 (11/14): 가까운 간격 · 유도 동안 상대 칼끝 바로 밖
    if (this.planDe) m = deHoldM(this, m); // 독일 플랜 (11/14 3 단계): 상대 칼끝 바로 밖 · 기력 열세면 칼끝 밖에서 숨 고름
    if (this.mind) m = Math.min(m, mindMargin(this) + MINDSET.planOut) + (this.me.armed ? 0 : 0.6); // 유파 마음가짐 (11/18 — 거리 '새 점수가 이김'): 플랜이 더한 여유(숨 고름 등) · 겁 · 다침 몫도 마음가짐 여유 + planOut 을 넘지 않음 — 칼을 놓친 몸의 0.6 만 그 위에 (몸을 지킴)
    if (DIG_PROTO.ai && this.dig && !this.Mup && !this.chasing) m = digMix(m, Math.min(m, DIG_PROTO.holdM), this.digW); // 파고들기 A1 (11/14 사장님 'A안 켜고' — 기본 켬): 짧은 칼은 상대 칼끝 바로 밖에 섬
    // 빈손 상대는 칼이 닿지 않는다: 내 칼이 닿는 거리까지 다가선다
    const W = this.gnsW;
    const wary = !!W && ((W.ready && !W.reck) || W.cut) && !this.chasing; // 무모(W.reck — 11/14 플랜 유파 무 · 낮음)는 준비된 선을 안 셈 (그 발도에 막 베인 뒤 W.cut 은 그대로 물러섬) · 고노센 경계 (10/25): 준비된 고노센 상대(또는 그 발도에 막 베임)면 상대 발도 선 밖에 선다 — 여유는 위와 같은 m (최소 0.08)
    const h = (this.chasing ? this.M.contact : this.foeReach) + Math.max(this.mind ? 0.08 + mindGap(this) : 0.08, m); // 유파 마음가짐 (11/18 — 거리): 바닥 여유 = 선 여유 + 0.08 (거리 1 은 상대 칼끝 안 −0.12 까지 · 옛 0.08 하나)
    const H = msHold(this, wary ? Math.max(h, W.line + Math.max(0.08, mW)) : h); // 간격과 박자 (11/17): 바닥 = 선(상대 칼끝 어림 + 유파 여유) + 0.08
    return this.tsFree ? ambushHold(this, H) : H; // 무리 싸움 판단 기습 자리 (11/18 — 셋 이상 판 · 숙련 3 부터): 겨눈 상대가 남과 붙었으면 그 칼끝이 아니라 내 칼끝 + ambush.near 에 섬
  }

  /**
   * 고노센 경계 (10/25 08:0x 사장님 '⑤ AI 쪽 — 서 있는 사람에게 같은 걸음으로 거듭 걸어 드는 것' · SECRET.gnsWary — docs/strike/school_secret_2026-10-09.md §17):
   *  상대가 고노센을 쓰는 몸(secret.js gnsUser)일 때만 일한다 — 아니면 첫 스텝에 W.user 거짓으로 끝(난수 · 값 그대로).
   *  준비 읽기: AI 상대 = 그 AI 의 발도 대기(iaiArm — 웅크린 자세로 보임) · 사람 상대 = 사람 창(PlayerSecretWatch)과 같은 셈(IaiArm · gnsArmTick — 10/25 22:3x 'idle' 거리와 상관없이
   *   iaiArmTime 이동 입력 · 공격 · 막기 · 맞음 · 비기 없음 · 준비된 뒤엔 걸어도 유지 · 'dist' 옛 판 상대 칼 거리 밖에 서서 휘두르지 않음)을 상대 자리에서 쌓음(d = 내가 본 두 가슴 사이). 선 = 상대 발도가 닿는 거리(gnsEnterLine — 상대의 맞닿기 + iaiStep + iaiMargin).
   *  준비된 동안: ① 기다림 — holdDist 가 선 + 여유(있는 m) · 선 언저리 잔걸음이 선 안으로 들지 않음(moveFeet) ② 칠 때(watch 의 기회 — 참을성 · 빈틈 그대로)면 gnsAct(결행 · 속임) ·
   *  ③ 그 발도에 베이면(hurt · iaiBusy(상대)) 선 밖까지 물러남(W.cut — holdDist) · 참을성 되채움(주고받은 뒤와 같은 셈 — afterStrike). 재기 W.n (판정에는 안 씀)
   *  (첫 꼴 '꾀기' — 기는 빠르기로 선을 넘었다가 곧장 물러남 — 는 뺐다: 걸음 한 디딤이 끝나기 전엔 몸이 돌아서지 못해(스틱 −1 뒤 0.3 s 동안도 0.1 ~ 0.2 m/s 로 다가옴) 발도가 늘 닿았다 — §17)
   */
  gnsWatch(dt, d, hurt) {
    const foe = this.foe;
    const W = (this.gnsW ??= { user: gnsUser(foe), arm: null, line: 0, ready: false, cut: false, plan: null, feinted: false, n: { commit: 0, feint: 0, cut: 0 } });
    if (!W.user) return;
    // 공정함 (3 단계 11/14 — 설계 §4-3 둘째 곳): 상대 준비를 사람 스틱 · 공격 상태(또는 AI 의 속 셈) 대신 늦게 본 준비 자세(웅크림 · 허리 대기 — ai_sense ready)로 읽음 · 선은 보이는 칼(검술 풀이)로
    const sv = this.sense.seen(this.level.reaction);
    const M = foe.swordArt?.measure;
    W.line = M ? gnsEnterLine({ reach: M.reach, contact: M.contact }) : W.line;
    W.ready = sv.ready >= 0.5 && sv.state === 'stand' && sv.armed && foe.alive && !secretSpent(foe);
    if (hurt && iaiBusy(foe)) {
      W.cut = true;
      W.n.cut++;
      W.plan = null;
      this.patience = Math.max(this.patience, rand(0.45, 0.75) * (1 - 0.7 * this.anger)); // 주고받은 뒤와 같은 셈 (afterStrike)
    }
    if (W.cut && this.mode === 'watch' && d > W.line) W.cut = false;
    // 무모 (11/14 사장님 '권고대로 고노센도 무모하게 넘고' — 유파 플랜이 켜진 몸의 무 · 낮음 띠만): 상대 준비가 켜질 때마다 한 번 굴려 굴림 몫(planLuck)만큼 경계를 접고 선을 넘는 쪽 · 가운데 · 높음 · 플랜 없는 몸은 굴리지 않고 늘 경계
    if (W.ready && !W.wasReady) W.reck = !!this.plan && bandOf(this.proficiency) <= 1 && this.planLuck > 0 && Math.random() < this.planLuck;
    if (!W.ready) W.reck = false;
    W.wasReady = W.ready;
    if (!W.ready) W.feinted = false; // 속임은 준비 한 번에 한 번 (상대가 준비를 풀면 다시)
    if (W.plan && this.mode !== 'attack') W.plan = null; // 결행 · 속임은 그 공격 꼴 동안만
  }

  /**
   * 고노센 경계 — 칠 때 (watch 의 기회가 찬 순간 · 상대 준비됨): 성격 pers.vor(달려드는 상대를 맞받는 쪽 1 · 물러나 헛치게 하는 쪽 0 — 있는 값)로 한 번 굴림.
   *  결행(Vor): 빠른 준비(fastChamber)로 공격 — 준비 · 다가가는 걸음이 스틱 끝(기어 들지 않음)이고 내 칼끝 거리(M.reach)에서 벤다(attack · moveFeet) — 긴 칼이면 상대 발도 선 밖에서 친다.
   *  속임: 선 밖에 선 채 칼을 준비 자세로 들었다가(보통 준비 빠르기 — 읽히는 들기) 거둔다(attack — 들기가 끝나면 abortAttack). 선 밖이라 상대 창은 안 열린다 —
   *   사람이 그 들기에 먼저 휘두르면 준비가 풀린다. 속임은 준비 한 번에 한 번 — 다음 칠 때는 결행. 돌려줌: 이번 기회를 가져갔나
   */
  gnsAct(s, opp) {
    const W = this.gnsW;
    const commit = W.feinted || Math.random() < this.pers.vor;
    if (!this.startAttack(commit ? this.pickTech(s, opp.kind) : this.gnsFeintTech(), opp.kind, commit ? { fastChamber: true } : { noFeint: true })) return false;
    if (this.mode !== 'attack' || this.secretRun) return true; // 미룬 패시브 · 비기가 이 기회를 가져감 — 그대로
    W.plan = { kind: commit ? 'commit' : 'feint' };
    W.n[W.plan.kind]++;
    W.feinted = !commit;
    return true;
  }

  /** 고노센 경계 속임의 들기: 베기 기술 가운데 준비 자세가 지금 손에서 가장 먼 것 (크게 드는 것이 보이는 위협 — 굴림 없음) */
  gnsFeintTech() {
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    let best = null;
    let bd = -1;
    for (const t of this.school.tech) {
      if (t.kind === 'thrust') continue;
      const cd = padDist(hand, t.from);
      if (cd > bd) (bd = cd), (best = t);
    }
    return best ?? this.school.tech[0];
  }

  /**
   * 감정층 (공포·분노·집념). 눈에 보이는 사건으로만 켜지고, 시간이 지나면 가라앉는다. 세기(0~1)는 저마다의
   * 문턱값(pers.fearful·angry·dogged: 이 인물이 그 감정에 얼마나 잘 빠지는가)로 곱해진다.
   * 아래 사건·세기·감쇠·지배·텀 규칙은 emotions.js Emotions.update 한 곳에 있다 — 여기서는 사건을 모아 넘기고 AI 몫만 더한다.
   *  공포: 베였다(+0.4), 피가 계속 난다(+0.12/s), 상대 칼이 코앞까지 왔다(+0.3/s). 9초 감쇠
   *  분노: 10초 안에 두 번 이상 막혔다(+0.35), 이기고 있는데 맞았다(+0.3). 12초 감쇠
   *  집념: 상대가 피 흘린다(+0.2/s), 방금 맞혔다(+0.3). 8초 감쇠
   * (자포자기는 공포와 겹치고 교활함은 감정보다 성격·격투 스타일에 가까워 뺐다 — 교활함은 feint·alber 취향으로,
   *  자포자기는 hurry()의 desperate로 이미 표현된다)
   * 지배 감정은 하나: 0.3을 넘은 것 중 생존 우선(공포 > 분노 > 집념). 지배 감정이 바뀌려면 새 감정이 0.15 이상
   * 더 세야 한다(왔다 갔다 하지 않게). 지배 감정이 0.15 아래로 가라앉으면 물러난다. 풀리거나 자리를 뺏긴 감정은 EMO_REST(9초)
   * 동안 다시 지배하지 못하고, 어떤 감정이든 직전 감정이 풀린 뒤 EMO_REST_ALL(6초)은 쉰다 — 연달아 켜지지 않게 하는 텀.
   *
   * 검술에 효과를 내는 것은 공포(this.fear — 다른 감정이 지배하면 0)와 분노(this.anger — 분노가 지배할 때만)다.
   *  공포: holdDist(간격을 더 둔다), pickGuard(칼끝으로 겨누는 자세만 잡는다), watch(헛친 상대·쓰러진 상대 말고는
   *   안 들어간다), respond(막기보다 물러나 피하고, 맞받아치지 않는다), preThreat(달려드는 상대를 맞받지 않고
   *   물러난다), moveFeet(잔걸음이 뒷걸음으로 기운다).
   *  분노: 켜지는 순간 인내심 0.2로 + 주고받은 뒤 인내심이 덜 돌아온다(afterStrike), 속임수 안 씀(startAttack),
   *   무거운 베기 ×1.6(pickTech), 이어치기 +0.2(afterStrike), 규율 ×0.7(holdDist·moveFeet: 덜 물러난다),
   *   반응 +0.04s(step), 지붕 자세 선호(pickGuard).
   *  집념(this.obsession — 집념이 지배할 때만): 이어치기 최대 2→3, 물러남 0.9→0.5s(afterStrike), 접근 포기 문턱
   *   ×1.5(attack), 간격 −0.15m(holdDist). 막기·피하기(respond)는 그대로 — 방어는 유지한다.
   * 문턱값이 전부 0이면 this.fear·this.anger·this.obsession이 늘 0이라 모든 곳이 예전과 똑같이 계산된다.
   */
  emote(dt, hurt, nearMiss) {
    const me = this.me;
    const foe = this.foe;
    const C = this.emoCore;
    const E = this.emo;
    const cur = this.emotion;
    // 사건 (무기 사건 — 무기·검술 담당 추가: 내 무기가 부러졌다·칼을 놓쳤다는 한 번만. 상대가 레전드 무기(진품 엑스칼리버 —
    //  겉으로 빛나 누구나 알아본다)를 들고 사정거리 근처에 있으면 위압. 상대 무기가 부러지면 한숨 돌리고 집념이 오른다)
    const ev = this.emoEv;
    ev.hurt = hurt;
    ev.bleeding = me.bleed > 0.01;
    ev.nearMiss = nearMiss;
    ev.weaponBroken = me.weaponBroken;
    ev.disarmed = !me.armed;
    ev.foeLegendNear = foe.armed && foe.weapon?.tier === 'legend' && this.d < this.M.reach + 0.5;
    ev.foeBroke = foe.weaponBroken;
    ev.parried = this.evParried;
    ev.winning = foe.blood < me.blood;
    ev.foeBleeding = foe.bleed > 0.01;
    ev.landed = this.evLanded;
    if (!C.update(dt / TIME.k, ev)) return; // 감정 시계 = 실제 초 (표준 시간 10/25 — 사람 감정은 main.js 가 화면 dt 로 돌려 원래 실제 초 · emotions.js 의 9 · 12 · 8 초 감쇠 · 10 초 · 텀이 둘 다 실제 초) · 문턱값이 전부 0 (기본 AI): 감정층이 꺼져 있다
    this.evParried = this.evLanded = false;

    // 아래는 AI 에만 있는 것: 지배 감정이 없으면 공포 세기가 그대로 검술에 걸린다, 발끈한 순간 참을성, 관찰 통계
    const order = ['fear', 'anger', 'obsession'];
    this.fear = this.emotion === 'fear' || this.emotion === null ? E.fear : 0;
    this.anger = this.emotion === 'anger' ? E.anger : 0;
    this.obsession = this.emotion === 'obsession' ? E.obsession : 0;
    // 고유 능력(emotions.js 배율표): 상처 판정(combat.js)과 발놀림(moveFeet)이 읽는다. 감정이 없으면 전부 1
    this.me.emoMods = C.mods;
    if (this.emotion === 'anger' && cur !== 'anger') this.patience = Math.min(this.patience, 0.2); // 발끈한 순간: 참을성이 바닥난다

    // 관찰용 통계: 감정별 최고 세기, 지배한 시간, 지배 감정으로 켜진 횟수
    const S = this.stats;
    if (!S.emoPeak) {
      S.emoPeak = { fear: 0, anger: 0, obsession: 0 };
      S.emoTime = { fear: 0, anger: 0, obsession: 0 };
      S.emoCount = { fear: 0, anger: 0, obsession: 0 };
    }
    for (const k of order) if (E[k] > S.emoPeak[k]) S.emoPeak[k] = +E[k].toFixed(2);
    if (this.emotion) S.emoTime[this.emotion] += dt;
    if (this.emotion && this.emotion !== cur) S.emoCount[this.emotion]++;
    S.fearPeak = S.emoPeak.fear;
  }

  /** 급한 정도: 내가 피를 더 흘리면 서두르고(>1), 상대가 더 흘리면 기다린다(<1) */
  hurry() {
    const me = this.me;
    const foe = this.foe;
    const myLoss = 1 - me.blood + me.bleed * 8;
    const foeLoss = 1 - foe.blood + foe.bleed * 8;
    // 기다리면 상대가 쓰러질 만큼 피를 쏟고 있을 때만 기다린다 (피는 곧 굳는다)
    this.cautious = foeLoss > myLoss + 0.12 && foe.bleed > 0.01 && me.blood > 0.7;
    this.desperate = myLoss > foeLoss + 0.12 && me.blood < 0.75;
    if (this.desperate) return 2.2;
    if (this.cautious && !this.mind) return 0.6; // 유파 마음가짐 (11/18): 피를 더 흘리는 상대 반응은 집요함(상대 상태 → 선공 · 거리 옮김)이 갈음 — 마음가짐 없는 몸만 옛 셈
    return 1;
  }

  /** 자세 고르기: 성격 + 상대 자세에 맞서는 자세. keep = 지금 자세도 후보 (③ 자세 → 칼길 공격 직전 자세 — 11/17 · 간 보는 박자는 늘 다른 자세로) */
  pickGuard(s, keep = false) {
    const L = this.level;
    const cls = s ? this.foeClass(s) : null;
    const guards = this.school.guards;
    let best = guards[0];
    let bestW = -1;
    for (const g of guards) {
      if (g === this.guard && !keep) continue;
      let w = this.pers.guardPref[g.name];
      if (g.w != null) w *= g.w; // 유파 자세 가중치 (10/10 이베리아 몬탄테 고증 — schools.js IBERIAN_GUARDS 의 w. 칸 없는 자세는 전과 같음)
      if (cls) {
        // 상대가 칼을 높이 들면 칼끝으로 겨누는 자세(들어오면 찔린다)나 아래 자세, 낮추면 위에서 내려칠 자세
        if (cls.high) w *= 1 + L.read * (g.threat * 0.8 + g.low * 0.4);
        if (cls.low) w *= 1 + L.read * g.high * 0.9;
        if (cls.online) w *= 1 + L.read * g.high * 0.6; // 칼끝이 나를 겨누면 위에서 눌러 벨 준비
      }
      // 인내심이 떨어지면 가장 믿는 기술(분노의 베기)을 준비하는 자세
      const ready = g.name === 'tagR' || g.name === 'ochsR' || g.name === 'tag';
      if (ready) w *= 1 + (1 - this.patience) * 0.8 + this.foeAggro * 2.5 * L.read;
      // 겁먹으면 칼끝으로 겨누는 자세(쟁기·긴 자세·황소)만 잡는다: 들어오지 못하게 막대기를 세워 두는 셈
      w *= 1 + this.fear * 2 * g.threat;
      // 화나면 지붕 자세(내려칠 준비)로 간다
      if (g.name === 'tag' || g.name === 'tagR') w *= 1 + this.anger * 1.5;
      // 가까운 자세로 옮기는 것을 좋아한다 (칼을 크게 휘저으며 자세를 바꾸지 않는다). guardStick이 클수록 이 버릇이 강하다
      if (this.guard) w /= 1 + this.pers.guardStick * Math.hypot(g.pad[0] - this.guard.pad[0], g.pad[1] - this.guard.pad[1]);
      w *= rand(0.5, 1.5);
      if (w > bestW) {
        bestW = w;
        best = g;
      }
    }
    return best;
  }

  /** 상대 자세 읽기 (상대 기준 패드: x + = 상대의 칼 든 쪽 = 내 쪽에서 보면 왼쪽) */
  foeClass(s) {
    const bx = s.tx - s.mx;
    const by = s.ty - s.my;
    const bz = s.tz - s.mz;
    const c = this.me.bodies.chest.translation();
    const qx = c.x - s.mx;
    const qy = c.y - s.my;
    const qz = c.z - s.mz;
    const cos = (bx * qx + by * qy + bz * qz) / (Math.hypot(bx, by, bz) * Math.hypot(qx, qy, qz) + 1e-6);
    return {
      high: s.hy > 0.28, // 칼을 높이 들었다 → 아래가 빈다
      low: s.hy < -0.18, // 칼을 낮췄다 → 위가 빈다
      right: s.hx > 0.22, // 칼이 상대 오른쪽 → 상대 왼쪽이 빈다
      left: s.hx < -0.22,
      online: cos > 0.88, // 칼끝이 나를 겨눈다 (곧장 들어가면 찔린다)
    };
  }

  // ───────────────────────── 빈틈 읽기 ─────────────────────────
  /** 지금 칠 만한가: { score, kind } */
  opportunity(s, d) {
    const L = this.level;
    let score = 0;
    let kind = 'patience';
    let top = 0;
    const cls = this.foeClass(s);
    const handSp = Math.hypot(s.hvx, s.hvy);
    const swungRecently = this.sense.recentHandSpeed(L.reaction, realS(0.7)) > 3.5;
    const mk = this.mind ? mindOppK(this) : null; // 유파 마음가짐 (11/18 — 선공): 먼저 치는 빈틈(참다 · 칼끝 비킴 · 다침 · 기우뚱) × 앞 · 받아 치는 빈틈(헛친 뒤 · 들어옴) × 뒤
    const add = (v, k) => {
      if (mk) v *= k === 'recover' || k === 'stepin' ? mk[1] : k === 'finish' ? 1 : k === 'patience' ? Math.max(1, mk[0]) : mk[0]; // 참다는 1 밑으로 줄이지 않음 — 선공이 낮아도 참을성이 다 닳으면 먼저 들어감 (사장님 11/14 '절대적 규칙은 빼' · 선공 낮은 쪽은 참을성 길이 patienceTime 이 늦춤 — 이탈리아 거울판이 60 s 마주 서던 것)
      if (v > top) {
        top = v;
        kind = k;
      }
      score += v;
    };
    // 무모 (11/14 — 유파 플랜 · 굴림 몫 Lk): 상대 칼끝이 나를 겨눠도(준비된 때) 그 몫만큼 빈틈으로 셈 · 플랜 없으면 Lk 0 — 겨누면 0 · 아니면 1 (옛 줄 그대로)
    const Lk = this.plan ? this.planLuck : 0;
    const onl = cls.online ? Lk : 1;
    // 1) 헛친 뒤: 칼이 길 밖에 있고 손이 멈췄다 (다시 자세를 잡기 전) → 뒤(Nach)
    //  파고들기(11/14 — this.dig · 내 칼이 뚜렷이 짧음): 상대 칼끝 어림 + 0.45 안이면 그 틈에 건너 들어감 · 점수에 띠 기울기(digK)
    const rr = this.dig ? digMix(this.M.reach, digRecoverReach(this), this.digW) : this.M.reach; // 파고들기 A2(11/14 사장님 'A안 켜고' · DIG_PROTO.ai 기본 켬 — 끄면 옛 셈 그대로: 내 칼끝 · 상대 칼끝 어림 가운데 먼 쪽): 건널 수 있는 거리까지만
    if (swungRecently && handSp < 1.8 && onl > 0 && d < rr + 0.45) add((0.7 + 0.3 * L.read) * onl * (this.dig ? 1 + this.digK * this.digS : 1), 'recover'); // 상대가 길 때의 대처 (11/14): 띠 기울기 × 길이 몫
    // 2) 간격 안으로 걸어 들어온다 → 들어오는 순간(Vor)
    //  유파 플랜 받기 (11/14 이탈리아 — planC.receive): 문턱을 걸음 문턱(GAIT.walkMin) · 내 칼끝 거리로 옮기고 점수에 띠 기울기 — 플랜 없는 유파는 아래 옛 줄 그대로
    const RC = this.plan ? this.planC?.receive ?? 0 : 0;
    if (RC > 0) {
      if (this.foeClosing >= GAIT.walkMin && d < Math.max(this.foeReach, this.M.reach) + 0.3 && onl > 0) add((0.55 + 0.35 * L.read) * (1 + this.planK * RC) * onl, 'stepin');
    } else if (this.foeClosing > 0.45 && d < this.foeReach + 0.3 && !cls.online) add(0.55 + 0.35 * L.read, 'stepin');
    // 3) 비틀거리거나 쓰러져 있다, 칼을 놓쳤다
    if (s.state !== 'stand' || !s.armed) add(1.2, 'finish');
    else if ((s.offBalance > 0.03 && Math.hypot(s.vx, s.vz) < 0.8) || s.balance < 65) add(0.6, 'offbalance');
    // 4) 칼끝이 나를 겨누지 않는다 (들어가도 찔리지 않는다)
    if (onl > 0) add((0.15 + 0.15 * L.read) * onl, 'open');
    // 5) 다쳐서 약하다
    add((1 - s.vigor) * 0.5, 'weak');
    // 6) 인내심이 떨어지면 먼저 들어간다 (주도권)
    add((1 - this.patience) * 1.1, 'patience');
    if (this.desperate) add(0.25, 'patience');
    // 7) 무리 싸움 판단 기습 · 방패 (11/18 — 셋 이상 판만 · src/team_sense.js ambushOpp · shieldOpp): 겨눈 상대가 내 동료와 붙었고 내가 그 앞 밖 — 숙련 3 부터 (몫 k) · 6 은 칼 내는 순간 · 방패
    if (this.me.foes && this.me.teamSense) {
      const A = ambushOpp(this);
      if (A?.kind) add(A.v, A.kind), (this.stats.team ??= teamStats()).ambush++;
      if (A?.hold) score -= A.hold; // 6: 칼 내는 순간을 기다림 (TEAM_SENSE.ambush.wait 까지)
      const Sh = shieldOpp(this); // 6: 방패 — 지금 상대 뒤로 다른 적이 한 줄이면 앞 적을 몰아침
      if (Sh) add(Sh.v, Sh.kind);
      const Su = supportOpp(this); // 서포트 (11/19 — team_support.js): 독일 동료와 같은 박자 · 동방 동료를 치는 적의 틈
      if (Su) add(Su.v, Su.kind);
    }
    if (this.cautious && !this.mind) score -= 0.2 * (1 - Lk); // 무모(굴림 몫): 피를 덜 흘린 우위도 덜 아낌 · 유파 마음가짐(11/18): 집요함이 갈음
    // 내 상태가 나쁘면 참는다 (무모 — 그 몫만큼 덜 참음)
    if (this.me.offBalance > 0.03 || this.me.pain > 0.9) score -= 0.5 * (1 - Lk);
    // 마른 길 (라트나 · 잠든 습지만): 상대가 젖은 자리(진흙 감속 자리)에 서 있으면 발이 묶인 틈 — 작은 가산점 (기회 종류는 그대로)
    const ds = this.drySense;
    if (ds) score += DRYPATH.bonus * ds * this.dryFoeWet(s);
    if (this.foe.state === 'dead') score = -1;
    return { score, kind };
  }

  /**
   * 가까이서 곧장 치는 순간: 상대가 헛치고 다시 자세를 잡기 전(Nach)이거나,
   * 몸을 붙여 밀고 들어오면 물러나기만 하지 않고 짧게 벤다 (붙은 싸움, Krieg)
   */
  seize(s, d, dt) {
    this.seizeT -= dt;
    if (this.seizeT > 0) return false;
    this.seizeT = realS(rand(0.08, 0.16));
    if (d > this.M.reach + 0.2 || d < 0.9 || !this.foe.alive) return false;
    const L = this.level;
    const swung = this.sense.recentHandSpeed(L.reaction, realS(0.6)) > 3.5;
    const recovering = swung && Math.hypot(s.hvx, s.hvy) < 1.8;
    const pressing = d < 1.5 && this.foeClosing > 0.1;
    if (!recovering && !pressing) return false;
    // 패시브 foeRecover (독일 Nachreisen — 10/9 13:xx): 있으면 이 굴림 앞에 한 번
    const P = recovering && this.passives.length ? this.passiveFor('foeRecover') : null;
    if (P && this.passiveRoll(P) && this.passiveGo(P, s, 'recover')) return true;
    if (Math.random() > (recovering ? 0.3 + 0.5 * L.read : 0.1 + 0.35 * L.read) * (this.mind ? mindAnsK(this) : 1)) return false; // 유파 마음가짐 (11/18 — 선공): 받아 치는 몫 × answer
    return this.startAttack(this.pickTech(s, 'recover'), recovering ? 'recover' : 'press', { noFeint: true });
  }

  /** 기술 고르기: 노리는 빈틈 × 상대 자세 × 준비 자세까지의 거리 × 성격. prefer(패시브, 이 한 번만): { thrust, fast, presses } 곱 — 없으면 전과 같은 셈.
   *  고유 동작의 fit 칸({ online·high·low·left·right·parried: 곱 }) — parried 는 바로 앞 내 공격이 막혔나(bound, 다음 startAttack 이 지우기 전) */
  // ───────────────────────── 특수 공격 AI 몫 식힘 · 비기 다 씀 (10/29 19:4x · 19:5x) ─────────────────────────
  /** 특수 공격 AI 몫 식힘 중인가 (사람 PlayerUniqueAssist.cooling 과 같은 수 — UNIQUE_ASSIST.specialCooldown · 끝난 때부터 · 도는 동안 Infinity) */
  specCooling(name, now = this.sense.t) {
    const t0 = name ? this.specCool[name] : null;
    return t0 != null && UA.specialCooldown > 0 && now - t0 < UA.specialCooldown;
  }

  /** 고르는 기술 t 를 지금 낼 꼴로: 식는 특수 공격이면 바탕 동작(강화동작의 plain — 머리 위 돌려 베기 → 왼 가로베기 · sword_art.js) 또는 null(고르지 않음 — 사람의 '보통 동작'과 같은 뜻) */
  techNow(t) {
    return t && SPECIALS.has(t.name) && this.specCooling(t.name) ? t.plain ?? null : t;
  }

  /** 지금 칼이 나가는 공격의 특수 공격 이름 (startStrike): 속임(날개 접기 · 칼끝 돌려 빼기) · 패시브(겹치기 · 빼서 찌르기 · 되받아 치기) · 기술 이름(제비 베기 · 겹치기 · 머리 위 돌려 베기) — 비기가 낸 칼은 아님 */
  specialNow() {
    if (this.secretRun) return null;
    if (this.feint) return SPECIAL_FEINT.get(this.feint.name) ?? null;
    const P = this.passiveAtk ? this.passives.find((x) => x.name === this.passiveAtk) : null;
    const ps = P ? passiveSpecial(P) : null;
    if (ps) return ps;
    return SPECIALS.has(this.tech?.name) ? this.tech.name : null;
  }

  /** 특수 공격이 나감 (칼이 실제로 나가는 순간 — startStrike): 'fire' 면 지금부터 · 아니면 끝날 때까지 식힘 중(specTick 이 끝난 때를 적음) */
  specStart(name) {
    const now = this.sense.t;
    (this.stats.specials ??= {})[name] = (this.stats.specials[name] ?? 0) + 1;
    if (this.specRun) this.specEnd(this.specRun, now, now); // (한 유파에 특수 공격 하나 — 오지 않는 길)
    this.specCool[name] = Infinity;
    this.specRun = { name, seq: this.atkSeq, t0: now, motion: null };
  }

  /**
   * 나간 특수 공격이 끝났나 (update 머리 — 사람 coolTick 과 같은 셈): 동작 = 그 공격의 베는 길(attack 꼴의 follow 앞 단계) · 끌고 가는 칼(me.iai · iaiReq — 진 · 츠바메가에시 되돌림 칼) ·
   *  풀기 = 뒤따름(follow — 칼이 다 지나갈 때까지 · afterStrike 앞) · 끝 자세 붙잡기 · 풀기(iaiHoldT · iaiFade). 그 공격이 끝나면(다음 공격 · 이어 치기 · 흐름 · 물러남 · 거둠) 끝
   */
  specTick() {
    const R = this.specRun;
    if (!R) return;
    const me = this.me;
    const now = this.sense.t;
    const live = this.mode === 'attack' && this.atkSeq === R.seq;
    const moving = (live && this.phase !== 'follow') || !!me.iai || !!me.iaiReq;
    if (R.motion == null) {
      if (moving) return;
      R.motion = now;
    }
    if (live || moving || me.iaiHoldT > 0 || me.iaiFade > 0) return;
    this.specEnd(R, R.motion, now);
  }

  specEnd(R, motion, now) {
    this.specCool[R.name] = now;
    (this.stats.specRuns ??= []).push({ name: R.name, motion: (motion ?? now) - R.t0, free: now - R.t0 });
    this.specRun = null;
  }

  /**
   * 이 판 비기를 다 씀 (사장님 10/29 19:5x '비기는 … 판당 1회만 쓸 수 있게 하자.(동방 격살은 3회)' · 19:4x 'AI의 모든 쿨타임은 사람과 맞춰.' — UNIQUE_ASSIST.secretUses · secret.js secretSpent):
   *  비기 없는 AI(숙련도 밑 · 닫힌 유파)와 같은 길로 — 상대 사건 · 발도 대기(웅크림) · 길목 · 싱지르 무장 · 모르트슐라크 누르기 · 맺힘 셈 모두 없음. 판마다 새 AI · 새 몸이라 다음 판엔 다시
   */
  dropSecret() {
    if (this.iaiArm) iaiReadyPose(this.me, false, 1); // 발도 대기가 남아 있으면 풀기 (덧씌우기 칸을 가졌을 때만)
    this.secret = null;
    this.iaiArm = this.spinArm = this.binds = null;
    this.riso = null; // 안다레 리솔루토 (11/14)
    if (this.press && !('tech' in this.press)) this.press = null; // 모르트슐라크 누르기 셈 (자연 바인드 밀기 칸은 10/31 부터 따로 this.natP — 이 칸에 tech 가 있는 꼴은 이제 없음)
    this.stats.secretDropped = (this.stats.secretDropped ?? 0) + 1;
  }

  pickTech(s, why, prefer) {
    const L = this.level;
    const cls = this.foeClass(s);
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    // 기술 목록(school.tech)은 롱소드(찌르기·베기 모두 배율 1)를 기준으로 짜여 있다. 찌르기 전용에
    // 가까운 무기(에스톡·레이피어 등)는 실제로 찌르기가 훨씬 잘 먹히는데 기술을 고를 때 이걸 몰라
    // 베기만 골라 쓰다 지는 일이 있었다 — 무기의 mThrust/mCut 배율 그대로 찌르기 기술 선호도에 곱한다.
    const cfg = this.me.weaponCfg;
    const thrustBias = cfg ? cfg.mThrust / cfg.mCut : 1;
    // 약한 자세 겨눔 (10/12 — 샛별 저장소 ccea5855 pickTech 의 뜻): 상대가 무릎 꿇음·일어나는 중이고 목·얼굴·머리가 열려 있으면
    //  찌르기 무기(찌르기 배율이 더 큰 칼)는 찌르기 기술만 고른다 (AI 목 가로 베기 갈래는 11/17 걷음 — 끈 판 그대로)
    const vt = aiVitalCandidate(this, s);
    const vKind = vt && this.school.tech.some((t) => t.kind === vt.kind) ? vt.kind : null;
    const Lk = this.plan ? this.planLuck : 0; // 무 · 낮음 띠 굴림 몫 (11/14 — 플랜 없는 몸은 0 · 셈 그대로)
    // ③ 자세 → 칼길 (11/17 — guard_line.js · [사장님 11/17 결정]): 보이는 내 손 자세(nearGuard — 읽는 쪽과 같은 함수)가 약속한 줄 — 무게 × W^τ · κ (τ = read · 헛스윙 연습은 그대로)
    const near = why === 'drill' ? null : nearGuard(this.me, this.art.tradition);
    const schielOk = cls.online && this.d <= this.M.contact; // 곁눈 베기 제자리 (11/19 E1 짝 — 아래 고르기)
    const dupOk = (this.bound || !!this.me.feel?.touching) && this.me.foeDistance() <= UA.dupBandMax; // 겹치기는 칼이 맞물렸고 가슴 사이가 사람 겹치기 띠(dupBandMax) 안일 때만 (11/19 A9 — 사람 겹치기는 맞댄 칼에서만 나감 · 운동학 칼이 맞물린 자리에서 시작)
    const swK = this.me.foes && this.me.teamSense ? sweepOf(this) : 0; // 서포트 (11/20 7 차 — team_support.js): 이베리아 마구잡이 베기 — 서 있는 동료가 있으면 크게 휩쓰는 베기를 더 고름 (셋 이상 판만)
    // 유파 마음가짐 (11/18 — 일격): 후보마다 입힐 피해 · 받을 피해를 먼저 어림 (평균으로 나눠 견줌 · 마음가짐 없으면 null — 셈 그대로)
    const stakes = this.mind ? mindStakes(this, this.school.tech.map((t0) => { let t = this.techNow(t0); if (t?.name === 'cingir' && t.plain && !SLOW_WHY.has(why)) t = t.plain; return t && !(vKind && t.kind !== vKind) && !(t.name === 'schielhau' && !schielOk) && !(t.name === 'duplieren' && !dupOk) ? t : null; }), hand, padDist) : null; // B7 갈음 · 곁눈 베기 제자리 · 겹치기 맞물림(아래 고르기와 같게) 뒤 칼로
    let best = null;
    let bestW = -1;
    for (let ti = 0; ti < this.school.tech.length; ti++) {
      const t0 = this.school.tech[ti];
      let t = this.techNow(t0); // 식는 특수 공격은 바탕 동작 또는 건너뜀 (10/29 19:4x — 사람과 같게)
      if (!t) continue;
      if (t.name === 'cingir' && t.plain && !SLOW_WHY.has(why)) t = t.plain; // 11/19 B7 (사장님 '권고대로' — 기록 docs/strike/de_band3_2026-11-19.md §B7): 이어 돌리기 칼(왼 가로베기 자리 강화동작)은 짧은 틈 공격(헛친 틈 · 들어옴 · 되받기 … SLOW_WHY 밖)엔 고르지 않음 — 바탕 동작(왼 가로베기)의 몫 그대로
      if (vKind && t.kind !== vKind) continue;
      if (t.name === 'duplieren' && !dupOk) continue; // 11/19 A9: 겹치기는 칼이 맞물렸을 때만 (사람과 같음 — 그 밖의 겹치기는 사람에게 없는 칼)
      if (t.name === 'schielhau' && !schielOk) continue; // 11/19 E1 짝 (감독 · 기록 docs/strike/human_ai_parity_2026-11-19.md): 곁눈 베기는 제자리(상대 칼끝이 나를 겨눔 · 맞닿기 거리 안 — 칼끝을 눌러 비키며 베는 기술)에서만 · 밖에선 다른 칼 — 분노의 베기는 남기지 않음(사람은 곁눈 베기를 익히면 분노의 베기가 안 나감)
      let w = this.pers.techPref[t0.name] * t.base;
      if (t.kind === 'thrust') w *= thrustBias;
      // 빈틈: 상대 칼이 높으면 아래·찌르기, 낮으면 위, 한쪽으로 치우치면 반대쪽
      const o = t.open;
      const up = o === 'UL' || o === 'UR' || o === 'H';
      const low = o === 'LL' || o === 'LR';
      let fit = 1;
      if (cls.high) fit *= low ? 1.8 : o === 'C' ? 1.6 : up ? 0.7 : 1;
      if (cls.low) fit *= up ? 1.6 : low ? 0.5 : 0.8;
      if (cls.right) fit *= o === 'UL' || o === 'LL' ? 1.5 : 0.8;
      if (cls.left) fit *= o === 'UR' || o === 'LR' ? 1.5 : 0.8;
      // 칼끝이 나를 겨누면: 위에서 그 칼을 눌러 비키며 베는 기술이 낫다. 찌르기는 서로 찔린다
      if (cls.online) fit *= t.presses ? 1.5 : t.kind === 'thrust' ? 0.5 : 0.9;
      if (why === 'finish') fit *= up ? 1.5 : 0.6; // 쓰러진 상대: 위에서 내려친다
      if (why === 'windup' || why === 'stepin') fit *= t.fast ? 1.6 : 1; // 짧은 순간: 빠른 기술
      if (why === 'stop') fit *= t.presses ? 2 : t.kind === 'thrust' ? 0.3 : 1; // 달려드는 몸을 맞받는다: 무거운 베기
      if (t.presses) fit *= 1 + 0.6 * this.anger; // 화나면 무거운 베기(분노의 베기·내려베기)만 찾는다
      // 고유 동작 상황 선호(schools.js unique 의 fit 칸, 10/9 13:xx): 상대 자세가 그 기술이 깨는 꼴이면 곱한다. 칸이 없으면 지나친다(셈 그대로)
      if (t.fit) for (const k in t.fit) if (k === 'parried' ? this.bound && !this.hitLanded : cls[k]) fit *= t.fit[k];
      w *= Math.pow(fit, Lk > 0 ? (0.3 + 0.7 * L.read) * (1 - Lk) : 0.3 + 0.7 * L.read); // 무계획(11/14 — 유파 플랜 굴림 몫 Lk): 상대 자세에 맞춰 고르는 몫이 줄어듦
      if (prefer) w *= (t.kind === 'thrust' ? prefer.thrust ?? 1 : 1) * (t.fast ? prefer.fast ?? 1 : 1) * (t.presses ? prefer.presses ?? 1 : 1);
      if (this.planJp) w *= jpTechK(this, t); // 일본 (11/14): 스택이 쌓일수록 크고 단순한 내려베기
      if (this.planCn) w *= cnTechW(this, t0, why); // 동방 플랜 (11/14): 허리 베기 계열(사냥 겹을 쌓는 칼)을 더 고름
      if (DIG_PROTO.ai && this.dig && !this.Mup) w *= digTechW(this, t0); // 파고들기 A3 (11/14 사장님 'A안 켜고' — 기본 켬): 걸음 실린 기술을 더 고름
      if (this.read) w *= readTechK(this, t); // 수 읽기 (3 단계): 독일 상대엔 칼끝 밖 큰 칼을 덜 · 동방 상대엔 지친 채 큰 칼을 아낌 · 대가 창엔 빠른 칼
      if (near) w *= lineW(this, near, t); // ③ 자세 → 칼길: 기본 1 · 보조 0.35 · 드묾 0.08 의 τ 제곱 × 버릇 고정 몫 (묶지 않은 고유 기술 = 1)
      // 준비 자세가 멀면 크게 들어 올려야 한다 (속내가 드러나고 늦다) → 짧은 기회일수록 지금 자세에서 바로 친다
      const cd = padDist(hand, t.from);
      const quick = why === 'recover' || why === 'stepin' || why === 'windup' || why === 'riposte' || why === 'stop';
      w *= Math.exp(-cd / ((quick ? 0.3 : 0.55) + 0.4 * (1 - L.read)));
      if (swK > 0) w *= sweepW(swK, t);
      if (stakes) w *= mindTechW(stakes, ti); // 유파 마음가짐 (11/18 — 일격): 입힐 피해 · 받을 피해 가운데 무엇으로 판단하나 (큰 칼은 그 결과)
      const noise = 0.2 + 0.5 * (1 - L.read) + (Lk > 0 ? 0.3 * Lk : 0); // 무계획: 흩어지게 고름 (굴림 수는 그대로 — 폭만)
      w *= rand(1 - noise, 1 + noise);
      if (w > bestW) {
        bestW = w;
        best = t;
      }
    }
    return best;
  }

  // ───────────────────────── 공격 ─────────────────────────
  /** 공격 시작. why: 어떤 기회였나 (recover/stepin/finish/patience/counter/...) */
  startAttack(tech, why, opt = {}) {
    if (!tech || atkGate(this, why, opt)) return false;
    if (this.secretRun && !opt.secret) this.secretAbort(); // 비기가 아닌 공격이 시작되면 비기는 끝 (보통은 걸쇠로 오지 않는다)
    if (!opt.chain && !opt.secret) this.restBefore = this.sense.t - this.lastAtkT; // 중국 연환삼격: 이번 칼 앞에 쉰 시간
    this.atkClash = false;
    this.digDef = false; // 파고들기 받으며 들어감 막기는 새 공격에서 끝
    this.digD0 = this.d; // 파고들기 시간 한도의 시작 거리 (11/14)
    this.atkWounds0 = this.foe.wounds?.length ?? 0; // 이베리아 '피해' = 이 칼이 상대에게 낸 벤 상처 (SECRET.iberianHurt 'wound')
    // 이베리아 (10/10): 맺힘 셋이 차 있으면 다음 공격(이어 치기 아닌 새 공격)이 비기 — 못 내면 원래 공격 그대로
    if (this.binds?.ready && !opt.chain && !opt.secret && !opt.passive && !opt.drill && !this.secretRun && this.mode !== 'secret' && this.me.state === 'stand' && this.secretGo(this.secret)) return true; // 헛스윙 연습 공격(opt.drill)은 비기로 바꾸지 않는다
    // 미룬 패시브(斂翅 물러남 끝 등 — 10/9 13:xx): 그 패시브가 나기 전에 내 공격 기회(되받기·seize·맞받기)가 오면 그 기회를 패시브가 가져간다
    //  (이어 치기·흐름·패시브가 낸 공격은 건드리지 않는다). 못 내면 원래 공격 그대로
    const PP = this.pendingPassive;
    if (PP && !opt.passive && !opt.chain && !opt.noPending) {
      this.pendingPassive = null;
      if (this.passiveGo(PP.P, null, PP.why ?? why)) return true;
    }
    const L = this.level;
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    this.atkSeq++; // 특수 공격이 끝났나 보는 공격 번호 (10/29)
    this.mode = 'attack';
    this.drillAtk = !!opt.drill; // 시험: 헛스윙 연습 공격 — 그 자리에서 친다 (attack 다가가기·stepTime·moveFeet)
    this.tech = tech;
    this.why = why;
    this.artRun = false; // 운동학 칼이 끄는 중 (비껴서며 찌르기 11/15 — inqGo · 탭 고유 동작 셋 11/19 — artGo)
    this.finRun = false; // 마무리 탭이 끄는 중 (11/22 — finGo)
    this.tapLine = null; // 찌르기 탭 앞 손가락 뗌 (확인표 28 — tapLineHold)
    this.hitLanded = false;
    this.bound = false;
    this.chain = opt.chain ?? 0;
    this.attackT = 0;
    this.stepT = 0;
    this.path.length = 0;
    this.pointBlocked = false;
    // 약한 자세 겨눔: 찌르기로 목·얼굴·머리 점을 노린다 (startStrike). 없으면 null
    this.vital = !opt.secret ? aiVitalPrepare(this, this.vitalS, tech) : null;
    this.techStepTry = false; // 기술 걸음을 이번 공격에 부탁해 봤나 (재기만)
    this.sideStepT = null; // 기술 걸음 'approach'(비껴 딛고 친다): 걸음을 부탁한 뒤 흐른 시간. null = 아직 (step 칸 없는 기술은 읽지 않는다)
    this.passiveAtk = null; // 패시브가 시작했으면 부른 쪽이 다시 적는다
    this.passiveLock = null; // 패시브가 시작했으면 passiveFired 가 다시 건다
    this.strikeTallied = false; // 이 칼의 맞힘·막힘을 이미 셌나 (비기가 길 끝에서 곧장 이을 때 — afterStrike 가 두 번 세지 않게)
    this.standoffArmed = true;
    if (!opt.chain) this.stats.attacks++;
    // 속임수: 먼저 다른 곳을 치는 척하다가 바꾼다 (상대가 잘 막을수록 자주)
    this.feint = null;
    if (!this.vital && !opt.noFeint && (why === 'patience' || why === 'open' || why === 'weak')) { // 약한 자세 겨눔 중엔 속이지 않는다 (샛별 쪽 그대로)
      const want = L.feint * (1 + Math.min(2, this.foeParried * 0.4));
      if (Math.random() < want * (1 - this.anger)) { // 화나면 속임수를 안 쓴다 (곧장 친다)
        const byName = this.school.techByName;
        const cands = this.school.feints.filter((f) => byName[f.fake] && padDist(hand, byName[f.fake].from) < 0.45 && !this.specCooling(SPECIAL_FEINT.get(f.name))); // 식는 특수 공격 속임(날개 접기 · 칼끝 돌려 빼기)은 빼고 (10/29 19:4x) · 유파 기술표에 없는 가짜 기술의 속임은 빼고 (감사 N-020 — 브론 · 광기의 브론 칼 열아홉의 stichPflug: 지금은 속임 0 이라 안 닿음)
        if (cands.length) {
          this.feint = cands[Math.floor(Math.random() * cands.length)];
          if (this.planCn) this.feint = cnFeint(this, cands, this.feint); // 동방 플랜 (11/14): 날개 접기 쪽으로 (허리 몫)
          this.tech = byName[this.feint.fake];
          this.stats.feints++;
        }
      }
    }
    // 준비 자세가 가까우면 곧바로 친다 (숙련자는 크게 들어 올리지 않는다)
    const cd = padDist(hand, this.tech.from);
    this.phase = cd > 0.06 && !opt.skipChamber ? 'windup' : 'approach';
    this.quick = !SLOW_WHY.has(why); // 헛스윙 연습 공격도 보통 빠르기로 준비 자세를 잡는다 (읽히는 공격) — 셈은 SLOW_WHY (전 이 줄의 같은 다섯 이름)
    // 빈틈을 잡아 순간적으로 치는 공격(recover/stepin/press/counter/stop 등)은 준비 자세로 옮기는 손도
    //  빠르게 움직여야 한다. 느린 chamberSpeed로 챔버하면 정작 순간을 놓친다
    this.fastChamber = !!opt.fastChamber || this.quick;
    this.timer = this.phase === 'approach' && !this.quick ? realS(L.windup * 0.15) : 0; // 준비 자세 멈칫 = 실제 초
    // 풍차 베기 AI 몫 (사장님 10/31 08:xx '누가봐도 레돈두 준비처럼' — UNIQUE_ASSIST.rdAiWind): 머리 위 돌려 베기는 패드 길 대신 사람과 같은 감기로 (아래 rdWindTick)
    if (this.tech?.name === 'redondo' && !this.feint && !this.secretRun && !(why === 'finish' && this.finPosture()) && this.me.sword && this.me.armed && !this.me.weaponBroken && !this.me.rdWind && !this.me.iai && !this.me.iaiReq) this.rdBegin(); // 부러진 칼은 옛 길 (사람도 부러지면 감기를 그만둠 — windStop 'armed') · 마무리 자리(11/22)면 감지 않고 칼이 나갈 때 마무리 탭 (finGo)
    // 이어 돌리기 (11/14 IB_LINK.ai — 기본 켬 · 사장님 11/14 확인 'ai에게도 똑같이' · 사람 unique_assist.js linkTry 와 같은 뜻 · 원 동안 맞바꿈도 사람과 같음 — fighter.js ibTradeTry): 이베리아 AI 가 앞 공격이 끝나고 이어짐 창(afterWindow) 안에 큰 칼(시작 자리가 가슴 높이 이상인 베기)을
    //  새로 시작하는데 손이 그 시작 자리에서 떨어져 있으면 — 준비 자세로 손을 옮기는 대신 칼을 머리 위로 돌려 시작 자리로(iberian_link.js) · 다 돌면 곧장 친다(linkTick)
    //  11/19 B7 (사장님 '권고대로'): AI 는 원을 사슬 안의 다리로만(이어 치기 opt.chain) — 짧은 틈 공격(헛친 틈 · 되받기 …)이 원을 그리는 0.4 s 에 틈을 놓치지 않게 (사람 이어 돌리기는 그대로)
    else if (this.kitLink && this.art.tradition === 'iberian' && this.phase === 'windup' && opt.chain && !opt.secret && !opt.passive && !this.feint && !this.secretRun && this.tech?.kind === 'cut' && this.tech.from[1] > 0 && cd > UA.padRadius && this.sense.t - this.lastAtkT <= UA.afterWindow && this.me.state === 'stand' && this.me.sword && this.me.armed && !this.me.weaponBroken && !this.me.rdWind && !this.me.ibLink && !iaiBusy(this.me) && linkStart(this.me, this.tech.from, { tech: this.tech.name, bridge: this.linkBridge(L) })) {
      this.phase = 'ibLink';
      (this.stats.ibLink ??= { fired: 0, done: 0, cancel: {} }).fired++;
    }
    // 기술 알림: 고유 동작 이름은 칼이 실제로 나갈 때(startStrike — 10/9 13:xx 옮김). 패시브 이름은 passiveFired 가 여기(결정)에서
    msAttackStart(this); // 간격과 박자 (11/17): 박자 걸음 칸
    okoriStart(this, opt); // 오코리 (11/17): 칼보다 먼저 움직이는 몸 · 반대로 감기 (비기 · 이어 치기 · 흐름 · 맞받아 베기 빼고)
    return true;
  }

  /** 패시브가 낸 공격의 걸쇠 (0.5 s): 준비·다가가는 동안 새 위협에 공격을 거두지 않는다 (맞는 것은 물리 그대로 끊는다) */
  /** 공격적 기질 (기력 쉼 문턱과 같은 셈 — 공격 성향 pers.aggr × 실력 aggression > 1.15 면 기력 −10 까지 새 공격 · 아니면 20 에서 쉼) */
  get aggressiveTemper() {
    return this.pers.aggr * this.level.aggression > 1.15;
  }
  /** 이 AI 가 새 공격을 멈추고 물러나는 기력 (STAMINA.aiRestAt · aiAggressiveRestAt) */
  get restAt() {
    return this.aggressiveTemper ? STAMINA.aiAggressiveRestAt : STAMINA.aiRestAt;
  }

  get passiveLocked() {
    return !!this.passiveLock && this.mode === 'attack';
  }

  /** 걸음 결심: 패시브 걸쇠 또는 비기가 낸 공격 — 준비·다가가는 동안 새 위협에 거두지 않는다 (비기 없으면 passiveLocked 그대로) */
  get actLocked() {
    return this.passiveLocked || (!!this.secretRun && this.mode === 'attack');
  }

  /** 기술 알림을 몸에 적는다 (me.techCue — main.js 가 상대 것만 화면 가운데에 잠깐 보인다). 새 것이 옛 것을 덮는다. 난수·결정과 상관없음 */
  setTechCue(text, kind) {
    const T = TRADITIONS[this.art.tradition];
    this.me.techCue = { text, kind, school: this.art.tradition, schoolKo: T?.nameKo ?? '', t: performance.now() };
  }

  /**
   * 칼이 나가는 순간의 기술 알림 (startStrike): 유파 고유 동작이면 그 이름(kind 'unique' — 속임수면 속임수 이름으로 찾는다, 그때 tech 는 가짜 기술).
   *  패시브가 낸 공격이면 패시브 이름이 이미 떠 있어 덮지 않는다. 그 밖의 기술은 me.techAll 에만 적는다 — 설정 '모든 기술 이름 표시'(디버그, 기본 끔)일 때
   *  main.js 가 흐리게 보인다(공용 동작은 유파 말 이름 TECH_NAMES, 없으면 코드 이름). 난수·결정과 상관없음
   */
  strikeCue(t) {
    if (this.passiveAtk || this.secretRun) return; // 비기 이름은 비기를 낼 때 이미 떠 있다
    const key = this.feint ? this.feint.name : t.name;
    const U = this.uniqueByName.size ? this.uniqueByName.get(key) : null;
    if (U) {
      this.setTechCue(U.nameKo ?? U.feint?.name ?? U.name, 'unique');
      return;
    }
    const T = TRADITIONS[this.art.tradition];
    const text = this.feint ? this.feint.name : T?.techNames?.[t.name]?.name ?? t.name;
    this.me.techAll = { text, kind: 'all', school: this.art.tradition, schoolKo: T?.nameKo ?? '', t: performance.now() };
  }

  attack(dt, s, d, th) {
    const L = this.level;
    const me = this.me;
    const t = this.tech;
    this.attackT += dt;
    if (this.phase === 'rdWind') return this.rdWindTick(dt, d, th); // 풍차 베기 AI 몫 감기 (10/31 — 아래)
    if (this.phase === 'rdStrike') return this.rdStrikeTick();
    if (this.phase === 'ibLink') return this.linkTick(dt); // AI 이어 돌리기 (11/14)
    if (this.okori && !this.okori.done && (this.phase === 'windup' || this.phase === 'approach') && okoriTick(this, dt, s, d, th)) return; // 오코리 (11/17): 몸 시작 동안 칼이 나가지 않음
    // 약한 자세 겨눔: 준비하는 동안 다시 본다 (늦게 본 모습으로). 빈틈이 닫히면 보정만 내려놓고 하던 공격은 그대로 (치기 시작한 뒤엔 고정)
    if (this.vital && !this.vital.started && (this.phase === 'windup' || this.phase === 'approach')) this.vital = aiVitalPrepare(this, s, t);
    const tF = this.okori ? okoriFrom(this, t.from) : t.from; // 오코리 (11/17): 준비 자리 너머 베기 반대쪽 몫 (오코리 없는 공격은 기술 from 그대로)
    if (this.phase === 'windup') {
      // 준비 자세로 (다가가며)
      this.hand.set(tF[0], tF[1]);
      this.handSpeed = this.fastChamber ? L.parrySpeed : L.chamberSpeed;
      if (this.secretRun) this.handSpeed *= this.secretVal(this.secretRun.S.do.hand ?? 'handSpeed'); // 비기: 손 속도 최대
      // 준비하는 동안 상대 칼이 들어오면: 숙련자는 공격을 거두고 막는다 (패시브가 낸 공격은 걸쇠 0.5 s 동안 거두지 않는다 — passiveLock)
      //  무모(11/14 — 유파 플랜 굴림 몫): 위협 하나를 그 몫만큼 접지 않고 넘김 (planReck — 플랜 없으면 굴림 없이 false)
      if (th && !this.actLocked && this.noticedThreat(th) && !this.planReck(th) && !(this.deNach && deNachKeep(this, th)) && this.respond(th, d)) return; // 11/19 §8 뒤 칼은 비낀 칼의 꼬리를 다시 막지 않음 (deNachKeep)
      if (padDist([me.handOffset.x, me.handOffset.y], tF) < 0.03) {
        if (this.gnsW?.plan?.kind === 'feint') return this.abortAttack(); // 고노센 경계 속임 (10/25): 들기를 마치면 거둔다 (선 밖 — 상대 창 없음)
        this.phase = 'approach';
        this.timer = this.quick ? 0 : realS(L.windup * 0.25); // 잠깐 자세를 잡는다 (쉬운 상대일수록 길다 = 읽기 쉽다)
      }
      if (this.attackT > realS(1.2 * (this.plan ? 1 + this.planLuck : 1))) this.abortAttack(); // 무모(유파 플랜 굴림 몫)만큼 더 (11/19 — 터뜨림 창 비기 몫은 창과 함께 지움)
    } else if (this.phase === 'approach') {
      if (this.tapLine) {
        // 찌르기 탭 앞 손가락 뗌 (확인표 28): 탭을 내기로 했으면 칼이 선에 올 때까지 다가감 꼴 그대로 기다렸다 친다 (막기로 돌아서지 않음)
        if (this.tapLineHold(dt)) return;
        this.pointBlocked = s.state === 'stand' && this.foeClass(s).online;
        this.startStrike();
        return;
      }
      if (this.gnsW?.plan?.kind === 'feint') return this.abortAttack(); // 고노센 경계 속임 (10/25): 이미 준비 자세였으면 들기 없이 거둠
      this.hand.set(tF[0], tF[1]);
      this.timer -= dt;
      // 닿을 거리까지 다가간다. 베는 동안(0.3초) 서로 좁혀지는 거리까지 생각해서 미리 친다
      // 달려드는 상대를 맞받을 때는 조금 일찍 친다: 상대가 휘두르기 전에 내 칼이 먼저 앞에 있어야 한다 (Vor)
      this.need = this.M.contact + t.reach * this.reachScale + 0.05 + (this.why === 'stop' ? 0.2 : 0);
      if (this.secretRun?.S.do.lead) this.need += this.secretVal(this.secretRun.S.do.lead); // 비기 앞당김: 긴 길(脇 → 上段 → 真向)이 닿기까지 다가오는 상대를 셈 — 그만큼 일찍 친다
      if (this.gnsW?.plan?.kind === 'commit') this.need = Math.max(this.need, this.M.reach); // 고노센 경계 결행 (10/25): 내 칼끝 거리(간격 끝)에서 벤다 — 긴 칼은 상대 발도 선 밖에서
      if (DIG_PROTO.ai && this.dig && !this.Mup) this.need += digStepIn(this, t); // 파고들기 A3 (11/14 사장님 'A안 켜고' — 기본 켬): 걸음 실린 기술은 그 앞 걸음 몫만큼 칼끝 밖에서 냄
      if (this.planFree) freeBeatOnWay(this, s, d); // 무유파 플랜 (3 단계): 다가가다 상대 칼끝 안에서 막히면 그 칼을 쳐내기로 (굴림 — AI_PLAN.beat 마다 한 번)
      if (this.planFree) this.need = freeNeed(this, this.need); // 무유파 플랜 (3 단계): 쳐내기 칼은 지금 거리에서 곧장 (상대 칼을 침)
      // 비껴서며 찌르기 = 사람과 같은 운동학 칼 (11/15 — UNIQUE_ASSIST.inqAi · inqGo): 몸 빼기 · 찌름이 한 칼이라 먼저 비껴 딛지 않음 — 옛 판이 비껴 딛기 시작하던 거리(+ 걸음 앞 몫)에서 곧장 냄
      const inqArt = this.inqArtOn(t);
      if (inqArt) this.need += Math.max(0, t.step?.fwd ?? 0);
      // 기술 걸음 'approach'(유파 고유 동작 step 칸): 닿기 조금 전에 먼저 비껴 딛고, 발이 닿으면 곧장 친다 (step 칸 없는 기술은 이 줄을 지나치기만 한다)
      if (!inqArt && t.step?.when === 'approach' && !this.feint && !this.drillAtk && this.approachStep(dt, s, th, d)) return;
      if (this.timer <= 0 && (this.drillAtk || this.contactDist() <= this.need)) { // 헛스윙 연습 공격은 닿는 거리를 기다리지 않는다 (그 자리에서 — 허공)
        // 상대 칼끝이 나를 겨누고 있으면 베며 내딛지 않는다 (칼끝으로 뛰어드는 꼴). 먼저 그 칼을 쳐서 비킨다
        this.pointBlocked = s.state === 'stand' && this.foeClass(s).online;
        if (this.tapLineHold(dt)) return; // 찌르기 탭 앞 손가락 뗌 (확인표 28)
        this.startStrike();
        return;
      }

      if (th && !this.actLocked && this.noticedThreat(th) && !this.planReck(th) && !(this.deNach && deNachKeep(this, th)) && this.respond(th, d)) return; // 11/19 §8 뒤 칼은 비낀 칼의 꼬리를 다시 막지 않음 (deNachKeep)
      // 상대가 물러나 따라잡을 수 없거나 너무 오래 걸리면 그만둔다 (좀비처럼 쫓지 않는다)
      const keep = (1 + 0.5 * this.obsession) * (this.plan ? 1 + this.planLuck : 1); // 물고 늘어질 땐 접근을 쉽게 포기하지 않는다 · 무모(11/14 유파 플랜 굴림 몫): 끝까지 밀어붙임
      const hold = this.secretRun?.S.do.loop ? 1 : 0; // 이베리아 비기: 고리를 준비로 도는 몫만큼 1 s 더 버틴다 (다른 공격·비기는 0 — 같은 수)
      let lim = (this.chasing ? 3 : 1.4) * keep + hold;
      // 파고들기 (11/14): 다가감 시간 한도를 건너야 할 거리 몫으로 — 시작 거리 − 칠 거리를 digCross(0.6 m)마다 1.4 s (짧으면 옛 한도 그대로)
      if (this.dig) {
        const dl = (1.4 * keep * (this.digD0 - this.need)) / AI_PLAN.digCross + hold;
        if (dl > lim) {
          if (this.attackT > realS(lim) && this.attackT - dt <= realS(lim)) (this.stats.dig ??= digStats()).long++; // 재기: 옛 한도였으면 여기서 접었음
          lim = digMix(lim, dl, this.digW); // 상대가 길 때의 대처 (11/14): 몫만큼 늘림
        }
      }
      if (this.attackT > realS(lim) || d > this.holdDist() + (this.chasing ? 1.4 : 0.8) * keep + hold) this.abortAttack();
    } else if (this.phase === 'strike') {
      if (this.finRun) {
        // 마무리 탭이 끄는 동안 (11/22 — finGo): 칼 · 팔 · 몸은 검술 층(skill.js plungePose · cleavePose)이 쥠 · 탭이 끝나면(거둠 포함) 뒤따름 — 운동학 칼과 같은 꼴
        if (me.skill.tap) return;
        this.finRun = false;
        this.phase = 'follow';
        this.timer = 0.05;
        return;
      }
      if (this.artRun) {
        // 운동학 칼이 끄는 동안 (비껴서며 찌르기 11/15 — inqGo · 탭 고유 동작 셋 11/19 — artGo): 칼 · 팔 · 몸 빼기는 검술 층(secret_instant.js)이 쥠 · 끝나면 뒤따름(칼이 다 지나가면 afterStrike — 풍차 베기 rdStrikeTick 과 같음)
        if (me.iai || me.iaiReq) return;
        this.artRun = false;
        this.phase = 'follow';
        this.timer = 0.05;
        return;
      }
      this.handSpeed = L.strikeSpeed;
      if (this.secretRun) this.secretStrike(dt); // 비기: 손 속도 배율 · 서보 힘 창 · 재기
      this.checkBind();
      // 진 · 츠바메가에시 (10/21 — 무기 비검 kin): 내려 벤 칼이 끝나 되돌림 몫(기술 chain 점부터)에 들면 남은 길을 끌고 가는 되돌림 칼로
      const SBk = me.weapon?.secretBlade;
      if (SBk?.kin && this.tech?.name === SBk.tech && !this.feint && !this.sbFired && this.path.length && this.path.length <= (this.tech.path?.length ?? 0) - (this.tech.chain ?? 0)) {
        this.sbFired = true;
        if (requestArtReturn(me, [me.handOffset.x, me.handOffset.y], this.path.map((p) => p.slice()), SBk)) this.path.length = 0;
      }
      if (this.natPress(dt)) return; // 자연 바인드 실험 ②③: 막힌 칼을 노리던 자리로 밀고 · 독일은 느낌으로 감거나 밀고 들어감
      if (!this.path.length) {
        // 유파 비기 (10/9): 베기 길이 끝난 순간 — 비기가 이어 칠 수(連環·Duplieren)가 있으면 곧장, 첫 칼이 닿았으면 連環三擊 을 낸다
        if (this.secret && this.secretStrikeEnd(d)) return;
        // 손은 끝 자세에 닿았지만 무거운 칼은 아직 날아가는 중이다 → 칼이 지나갈 때까지 버틴다
        this.phase = 'follow';
        this.timer = 0.3;
      }
    } else if (this.phase === 'follow') {
      this.timer -= dt;
      if (this.secretRun) {
        me.powerMul = 1; // 서보 힘 창은 베기 길 동안만
        this.secretStrength(1);
        this.secretTrack();
      }
      this.checkBind();
      if (this.natPress(dt)) return; // 자연 바인드 실험 ②③: 손이 길 끝에 먼저 닿고 무거운 칼이 아직 날아가다 막힌 때 (맞닿음 대부분이 이 단계)
      // 칼이 다 지나가고(칼끝이 느려지고) 나서 다음을 정한다
      if ((this.timer <= 0 && me.tipVel.length() < 6) || this.timer < -0.2) this.afterStrike(d);
    }
  }

  /**
   * 자연 바인드 ②③ (본판 10/31 — docs/strike/natural_bind_2026-10-11.md). 베는 중(phase strike) 칼끼리 맞닿으면:
   *  ② 미는 뜻 — 베기 길을 끝까지 따라가 칼을 지나쳐 버리지 않고, 손 빠르기를 BIND.pressSpeed 로 줄여 노리던 자리(길의 가운데 점 = 상대 빈틈)까지 밀고 거기서 멈춰 민다(pressAim — 손이 길 끝에 먼저 닿은 뒤 무거운 칼이 막힌 follow 단계도).
   *   막는 쪽 칼이 버티면 두 서보가 맞서 칼이 붙어 있고, 힘·각이 한쪽으로 기울면 칼이 미끄러져 떨어진다(물리의 결과) → 떨어지면 원래 손 빠르기로 길을 마저 간다.
   *  ③ 느낌 (독일만 — Lichtenauer 「Fühlen」·「Indes」·「Vor/Nach, Schwach/Stark」): 맞닿고 BIND.feelT 뒤 한 번 —
   *   상대가 세다(누르는 힘 feel.force ≥ BIND.strongN 이고 맞닿은 자리가 내 칼 약한 쪽 feel.at ≥ 0.5) → 감아 돌아감(Duplieren — 고유 동작, 없으면 가로베기) ·
   *   상대가 약하다(내 강한 쪽 at < 0.5 로 상대 칼을 쥠) → 밀고 들어감(밀기를 그치고 원래 빠르기로 빈틈까지) · 그 밖 → 계속 민다.
   *  10/31 본판(사장님 19:xx): 밀기 손 빠르기 · 상한은 성향에 따른 미는 뜻 w 를 곱함(pressWill — 바인드마다 처음 한 번).
   *  BIND.holdMax × w 를 넘도록 붙어 있으면 그만 밀고 길을 마저 간다(뗌). 끝난 방식은 me.natEnd = { why: slip|wind|push|release, t } (측정 도구가 읽는다). 비기 베기 동안은 하지 않는다.
   *  돌려줌: 이번 스텝을 다른 공격(감기)이 가져갔으면 true
   */
  natPress(dt) {
    const me = this.me;
    this.pressAim = null;
    if (this.secretRun) return false;
    const touch = !!me.feel?.touching && me.armed && this.foe.armed;
    // 10/31 고침: 밀기 칸은 this.natP — 10/11 판은 this.press 를 썼는데 10/24 부터 모르트슐라크 누르기 셈(mordTick)이 같은 칸이라, 켜면 독일 숙련 5 AI 의 누르기 · 창 셈을 베는 스텝마다 지우고 덮어썼다
    let P = this.natP;
    if (P?.tech !== this.tech || P?.n !== this.stats.attacks) P = this.natP = null; // 새 공격
    if (!touch) {
      if (P && !P.done && (P.gone += dt) > 0.034) {
        P.done = true; // 떨어짐 (4 스텝 — STEEL.rearmSteps 와 같은 틈): 밀어붙이던 중이면 밀어냄, 아니면 칼이 미끄러져 풀림
        this.natEndAs(P.push ? 'push' : 'slip');
      }
      return false;
    }
    if (!P) P = this.natP = { tech: this.tech, n: this.stats.attacks, t: 0, gone: 0, felt: false, done: false, push: false, w: this.pressWill() };
    if (P.done) return false;
    P.gone = 0;
    P.t += dt;
    if (P.t > BIND.holdMax * P.w) {
      P.done = true;
      this.natEndAs('release');
      return false;
    }
    if (this.art?.tradition === 'german' && !P.felt && P.t >= BIND.feelT) {
      P.felt = true;
      const at = me.feel.at ?? 1;
      if (at >= 0.5 && me.feel.force >= BIND.strongN) {
        const t = this.techNow(this.uniqueByName.get('duplieren') ?? null) ?? this.school.techByName?.zwerch; // 식는 동안은 가로베기 (10/29 19:4x)
        P.done = true;
        if (t && this.startAttack(t, 'follow', { chain: this.chain + 1, noFeint: true, skipChamber: true, noPending: true })) {
          this.natEndAs('wind');
          return true;
        }
        this.natEndAs('release');
        return false;
      }
      if (at < 0.5) P.push = true; // 상대가 약하다: 밀고 들어감 — 노리던 자리로 원래 손 빠르기로 (아래)
    }
    // 노리던 자리 = 찌르기는 길 끝(겨눈 곳), 베기는 길의 가운데 점(칼이 상대 몸을 지나는 곳) + 옆으로 비낀 상대 몫 (moveHand 와 같은 셈)
    const T = this.tech?.path;
    if (!T?.length) return false;
    const a = this.tech.kind === 'thrust' ? T[T.length - 1] : T[Math.floor((T.length - 1) / 2)];
    this.pressAim = [clamp(a[0] + clamp(this.foeLat, -0.4, 0.4) * 0.5, -0.6, 0.6), a[1]];
    this.pressAimT = this.sense.t; // 이 스텝에만 (모드가 바뀐 뒤 묵은 목표를 쓰지 않게)
    if (!P.push) this.handSpeed = Math.min(this.handSpeed, BIND.pressSpeed * P.w);
    if (this.phase === 'follow') this.timer = Math.max(this.timer, 0.05); // 미는 동안은 다음을 정하지 않는다
    return false;
  }

  /** 자연 바인드 끝난 방식 적기 (측정용 — 물리·난수 무관) */
  natEndAs(why) {
    this.me.natEnd = { why, t: this.sense.t };
    const N = (this.stats.natBind ??= { slip: 0, wind: 0, push: 0, release: 0, hold: 0 });
    N[why]++;
  }

  /** 자연 바인드 ② 막는 쪽: 이 막기에서 칼이 맞붙어 있는 동안(BIND.holdMax × 미는 뜻 w 까지) 막기를 끝내지 않는다 — 손은 막는 자리 패드(defend 가 둔 그대로)를 지키며 서보가 민다 */
  natHoldDef(dt) {
    const me = this.me;
    if (this.natDef?.id !== this.threatSeen) this.natDef = { id: this.threatSeen, t: 0, w: null };
    if (this.defVoid || !me.feel?.touching || !this.foe.armed) return false;
    this.natDef.w ??= this.pressWill(); // 이 막기에서 처음 붙은 때 한 번
    this.natDef.t += dt;
    if (this.natDef.t > BIND.holdMax * this.natDef.w) return false;
    this.timer = Math.max(this.timer, 0.05);
    return true;
  }

  /**
   * 자연 바인드 ②′ 미는 뜻 w (사장님 10/31 19:xx 'ai가 밀지의 여부는 기본적으로 키되 성향에 따라 그 정도가 조절되면 좋겠네' — config BIND.will · 셈 · 수는 사장님 확인 전 · 확인표 3313 ~ 3315):
   *  공격 성향(pers.aggr × level.aggression — aggressiveTemper 와 같은 곱) × 맞받기 성향(pers.vor) × 지금 감정(분노 · 집념은 더 밀고 · 공포는 덜)을 [lo, hi] 로 자름.
   *  치는 쪽 natPress: 밀기 손 빠르기 · 밀기 상한 × w / 막는 쪽 natHoldDef: 붙어 버팀 상한 × w. 성격 칸 · 감정 세기를 읽기만(난수 없음)
   */
  pressWill() {
    const W = BIND.will;
    const a = 1 + W.aggrK * (this.pers.aggr * this.level.aggression - W.aggr0);
    const v = 1 + W.vorK * ((this.pers.vor ?? W.vor0) - W.vor0);
    const e = (1 + W.emoK * (this.anger ?? 0)) * (1 + W.emoK * (this.obsession ?? 0)) * (1 - W.emoK * (this.fear ?? 0));
    const w = clamp(a * v * e, W.lo, W.hi);
    const S = (this.stats.natWill ??= { n: 0, sum: 0, min: Infinity, max: -Infinity }); // 재기만 (측정 도구가 읽음)
    S.n++, (S.sum += w), (S.min = Math.min(S.min, w)), (S.max = Math.max(S.max, w));
    return w;
  }

  // ───────────────────────── 풍차 베기 AI 몫 (사장님 10/31 08:xx '풍차 b는 칼을 어깨 위로 올리거나 들지 않던데? 플레이어만 그런 건가? 누가봐도 레돈두 준비처럼 보여야해.') ─────────────────────────
  //  UNIQUE_ASSIST.rdAiWind (확인표 3127 · 기록 docs/strike/redondo_hold_2026-10-29.md §8-12): 머리 위 돌려 베기(redondo — 왼 가로베기 강화동작)를 고르면 사람과 같은 감기(iberian_redondo.js windStart —
  //   rdWindMode 꼴 · 물리 스텝마다 skill.js update 가 windStep 으로 두 팔 · 칼을 놓음)로 다가가며, 감은 셈 ≥ 1(사람 흐름 셈 '감음')이고 닿는 거리면 사람과 같은 내려침(requestArtRedondo — 곧장 사선).
  //   감는 동안: 발은 다가감(approach 와 같은 걸음) · 기력 rdDrain 초당(바닥이면 저절로 내려침 — 사람과 같음) · 위협을 보거나 맞거나 넘어지거나 칼을 세게 맞으면 그만둠(식힘 없음 — 사람 windStop) ·
  //   감음 뒤 rdAiMaxT 넘게 못 닿으면 그만둠. 뗀 밧줄은 내려침 · 덧씌우기 칸 내려놓기가 끝나면 다시 (rdKeep — update 머리)
  rdBegin() {
    const me = this.me;
    if (this.rd?.ropes) { windRopesBack(me, this.rd.ropes); this.rd.ropes = null; } // 앞 감기에 뗀 밧줄이 아직이면 먼저 되걸고
    windStart(me);
    this.rd = { ropes: null, fade: 0, wounds0: me.wounds?.length ?? 0, woundT: null };
    this.phase = 'rdWind';
    if (this.tech?.from) this.hand.set(this.tech.from[0], this.tech.from[1]); // 손 목표 = 오른 어깨 지붕 (그만두면 서보가 그리로 — 놓는 동안은 읽지 않음)
    (this.stats.rdWind ??= { begin: 0, fire: 0, cancel: {} }).begin++;
  }

  /** 감기 그만둠 (식힘 없음) — 팔 · 칼은 서보로 (덧씌우기 칸 0.12 s 에 내려놓음 · 밧줄은 그 뒤) */
  rdCancel(why) {
    const me = this.me;
    const R = windEnd(me, true);
    this.rd = { ...(this.rd ?? {}), ropes: R ?? this.rd?.ropes ?? null, fade: 0.12 };
    if (!me.alive || !me.armed) { windRopesBack(me, this.rd.ropes); this.rd.ropes = null; }
    const C = (this.stats.rdWind ??= { begin: 0, fire: 0, cancel: {} }).cancel;
    C[why] = (C[why] ?? 0) + 1;
  }

  /** update 머리: 감기 지킴(공격 꼴을 벗어났는데 감고 있으면 그만둠) · 덧씌우기 칸 내려놓기 · 뗀 밧줄 다시 걸기 (사람 holdTick 머리 · ropesBack 과 같은 셈) */
  rdKeep(dt) {
    const me = this.me;
    if (me.rdWind && !(this.mode === 'attack' && this.phase === 'rdWind')) this.rdCancel('mode');
    const R = this.rd;
    if (!R) return;
    const busy = !!me.iai || !!me.iaiReq || me.iaiHoldT > 0 || me.iaiFade > 0;
    if (R.fade > 0 && !busy && !me.rdWind) {
      R.fade = Math.max(0, R.fade - dt);
      const th = me.skill.thrustPose;
      th.w = Math.min(th.w, R.fade / 0.12);
    }
    if (R.ropes && !me.rdWind && !busy && !(R.fade > 0)) {
      windRopesBack(me, R.ropes);
      R.ropes = null;
    }
  }

  /** 감는 동안 (attack 꼴 · phase 'rdWind') */
  rdWindTick(dt, d, th) {
    const me = this.me;
    const W = me.rdWind;
    if (!W) return this.abortAttack();
    const stop = !me.alive || !me.armed || !me.sword || me.weaponBroken ? 'armed' : me.state !== 'stand' ? 'down' : (me.wounds?.length ?? 0) > this.rd.wounds0 ? 'hit' : me.jolt > 0.5 ? 'jolt' : null;
    if (stop) {
      this.rdCancel(stop);
      return this.abortAttack();
    }
    if (th && this.noticedThreat(th)) {
      // 상대 칼이 들어옴: 감기를 그만두고 막는다 (사람이 막기 단추로 그만두는 것과 같은 뜻)
      this.rdCancel('parry');
      if (this.respond(th, d)) return;
      return this.abortAttack();
    }
    const S = me.stamina;
    S.spent.wind ??= 0;
    S.spend('wind', realRate(STAMINA.cutCost) * S.weight * dt); // 11/01 메는 동안 초당 베기 한 번 값 — 사람과 같게
    this.rd.base += realRate(STAMINA.cutCost) * dt; // 11/11 알티바슈 포르트 무게 보정 셈 (사람 holdTick 과 같음)
    if (!S.infinite && S.value <= 0) return this.altibFire('empty');
    const t = this.tech;
    this.need = this.M.contact + (t?.reach ?? 0) * this.reachScale + 0.05;
    if (W.turns >= 1) {
      this.rd.woundT ??= this.attackT;
      if (this.contactDist() <= this.need) return this.altibFire('release');
      if (this.attackT - this.rd.woundT > UA.rdAiMaxT || d > this.holdDist() + 1.4) {
        this.rdCancel('far');
        return this.abortAttack();
      }
    } else if (d > this.holdDist() + 2.0) {
      this.rdCancel('far');
      return this.abortAttack();
    }
  }

  /**
   * 비기 알티바슈 포르트 내려침 (11/11 — 사람 unique_assist.js altibFire 와 같은 칼): 칼끝 · 판정 배율 = altibShot(11/16 빠르기 판 SECRET.altib.speed · 옛 판 share × 기력 몫 위력) ·
   *  끝 자세 붙듦 altib.hold · 판당 쓸 수 · 비기 셈 · 터뜨림 수 · 비기 알림 · 칼 하나 기력 뒤 기력 0 · 특수 공격 식힘 없음. 못 내면 그만둠(쓸 수 안 씀)
   */
  altibFire(why) {
    const me = this.me;
    const W = me.rdWind;
    const shot = altibShot(me, this.rd); // 11/16 빠르기 판(SECRET.altib.speed — 사람 altibFire 와 같은 셈) · 옛 판은 기력 몫 위력
    const k = shot.k;
    const R = windEnd(me, true);
    this.rd = { ...(this.rd ?? {}), ropes: R ?? this.rd?.ropes ?? null, fade: 0.12, secret: false };
    const A = SECRET.altib;
    const ok = UA.enhance > 0 && requestArtRedondo(me, rdReleaseOpt(me, W, { share: shot.share, tech: 'redondo', hitMul: shot.hitMul, hold: SECRET.stiff.iberian ?? 0, secret: 'altib' }));
    if (!ok) {
      const C = (this.stats.rdWind ??= { begin: 0, fire: 0, cancel: {} }).cancel;
      C.noStrike = (C.noStrike ?? 0) + 1;
      return this.abortAttack();
    }
    me.stamina.attack('cut');
    altibAfter(me); // 11/16 기력 −35 까지 (SECRET.altib.drop · 사람과 같음)
    this.phase = 'rdStrike';
    this.path.length = 0;
    const S = this.secret;
    this.secretStat(S).fired++;
    useSecret(me);
    this.secretBursts = (this.secretBursts ?? 0) + 1; // 결정타 연출 · 비기 소리 (낸 순간)
    this.setTechCue(S.nameKo ?? S.name, 'secret');
    const st = (this.stats.altib ??= { begin: 0, fired: 0, k: [] });
    st.fired++;
    st.k.push(+k.toFixed(3));
    (st.s ??= []).push(+(shot.s ?? 0).toFixed(1)); // 11/16 뗀 순간 기력 · 칼끝 몫 (재기)
    (st.share ??= []).push(+shot.share.toFixed(3));
    (st.why ??= {})[why] = (st.why[why] ?? 0) + 1;
  }

  /**
   * 싱지르 특수 공격 (11/11 사장님 '싱지르를 제비베기와 같은 위계의 특수공격으로' — 'altib' 판 · 사람 unique_assist.js circleTick 과 같은 실행부): 왼 가로베기 자리에서 고른 싱지르(cingir)가
   *  다가가 칼을 낼 거리(approach — 칼끝 거리 + SECRET.ibSpin.aiFire)에 들면 길 대신 skill.secret 의 싱지르 대본(special — 칼끝 고노센 × specialShare.cingir · 한 걸음 나가며 · 비기 셈 · 판정 배율 · 굳음 없음)으로.
   *  특수 공격 식힘(specStart — 대본 · 따라 지나감이 끝난 때부터) · 기술 알림. 실행 동안은 전 비기 싱지르와 같은 꼴(mode 'secret' · secretRun stage 'spin' · special)
   */
  /** 이 기술을 사람과 같은 운동학 비껴서며 찌르기로 내나 (11/15 — UNIQUE_ASSIST.inqAi · 속임 · 비기 · 헛스윙 연습 칼은 아님) */
  inqArtOn(t) {
    return UA.enhance > 0 && t?.name === 'inquartata' && !this.feint && !this.secretRun && !this.drillAtk;
  }

  /**
   * 비껴서며 찌르기 = 사람과 같은 운동학 칼 (11/15 감독 — 사장님 '1. 모두 해' 뒤 · 사람 unique_assist.js launchTap 의 tapVoid 와 같은 부름): 몸을 상대 칼 줄 밖으로 빼며(옆 · 앞 = schools.js inquartata step ·
   *  뒷발을 그쪽으로 돌려 디딤) 넷째 자세로 가슴을 찌름 — 칼끝 = 고노센 × specialShare.inquartata · 시간 상한 inqSnapTime · 몸 꼴 = 사람 표 body. 이름 · 식힘 · 칼 우위는 그대로(startStrike 와 같은 셈).
   *  빼는 쪽 = 늦게 본 상대 칼(타격점)의 반대쪽 (공정함 — 반응 시간만큼 늦은 눈 · 칼을 못 보면 오른쪽 = 기술 표 쪽). 못 내면(끌고 가는 칼이 있음 · 서 있지 않음 · 상대가 서 있지 않게 보임) false
   */
  inqGo() {
    const me = this.me;
    const s = this.sense.seen(this.level.reaction);
    if (me.state !== 'stand' || !me.armed || !me.sword || me.weaponBroken || s.state !== 'stand') return this.inqRefuse();
    const t = this.tech;
    const e = PLAYER_UNIQUE.italian?.find((x) => x.name === 'inquartata');
    const st = t.step ?? { lat: 0.3, fwd: 0.15 };
    const sg = this.inqSide(s);
    const B = e?.body ? [Math.abs(e.body[0]) * sg * (e.bodyMirror ?? 1), Math.abs(e.body[1]) * sg * (e.bodyMirror ?? 1), e.body[2], e.body[3]] : null;
    if (!requestArtThrust(me, { share: specialShare('inquartata'), tech: 'inquartata', under: false, capFromCut: true, voidStep: { lat: Math.abs(st.lat) * sg, fwd: st.fwd ?? 0 }, bodyPose: B })) return this.inqRefuse();
    me.stamina.attack('thrust'); // 찌르기 한 번 (사람 탭 하나와 같은 값)
    this.phase = 'strike';
    this.artRun = true;
    this.path.length = 0;
    this.sbFired = false;
    this.stepT = 0; // 걸음은 칼이 딛음 (몸 빼기 · 모자라면 런지)
    this.feintPts = 0;
    this.strikeCue(t); // 기술 알림 = 옛 판과 같은 이름 (schools.js 기술 이름)
    const sp = this.specialNow(); // 'inquartata' → 식힘 (사람과 같은 수)
    if (sp) this.specStart(sp);
    const S = (this.stats.inqArt ??= { fired: 0, refused: 0, left: 0 });
    S.fired++;
    if (sg < 0) S.left++;
    return true;
  }

  /**
   * 고유 동작 강화의 몸 (11/19 보정 v2 묶음 A7 — 사람 unique_assist.js ② 몸과 같은 칸 · 같은 빠르기 · 기록 docs/strike/human_ai_parity_2026-11-19.md §7 #10):
   *  고유 동작 칼이 나가는 동안(공격 꼴 strike — 속임 · 비기 · 운동학 칼 · 헛스윙 연습 빼고) 표의 body 만큼 몸통 돌림 · 숙임 · 낮춤을 UA.bodyIn 초에 얹고,
   *  끝나면 UA.bodyOut 초에 걷음 → skill.uniqBody (fighter.js updateBodyPose · 날 세우기 앞당김 yawRate 가 읽음 — 사람과 같은 자리). bodyMirror = 기술 걸음 쪽(step.lat)에 맞춤
   */
  uniqBodyTick(dt) {
    const E = UA.enhance;
    const t = E > 0 && this.mode === 'attack' && this.phase === 'strike' && !this.feint && !this.secretRun && !this.artRun && !this.finRun && !this.drillAtk ? this.tech : null;
    const e = t ? UNIQUE_BODY.get(this.art?.tradition)?.get(t.name) ?? null : null;
    let B = e?.body ?? null;
    if (B && e.bodyMirror) {
      const lat = t.step?.lat ?? 0;
      if (lat) {
        const sg = Math.sign(lat) * e.bodyMirror;
        B = [Math.abs(B[0]) * sg, Math.abs(B[1]) * sg, B[2], B[3]];
      }
    }
    const body = (this.uqBody ??= [0, 0, 0, 0]);
    const k = Math.min(1, dt / (B ? UA.bodyIn : UA.bodyOut));
    let any = false;
    for (let i = 0; i < 4; i++) {
      const tgt = B ? B[i] * (i < 3 ? D2R_UB : 1) * E : 0;
      body[i] += (tgt - body[i]) * k;
      if (Math.abs(body[i]) > 1e-4) any = true;
      else if (!B) body[i] = 0;
    }
    const sk = this.me.skill;
    if (any) {
      const ub = (sk.uniqBody ??= { pelvisYaw: 0, chestYaw: 0, pitch: 0, drop: 0 });
      ub.pelvisYaw = body[0];
      ub.yawRate = dt > 0 ? (body[1] - ub.chestYaw) / dt : 0;
      ub.chestYaw = body[1];
      ub.pitch = body[2];
      ub.drop = body[3];
    } else if (sk.uniqBody) sk.uniqBody = null;
  }

  inqRefuse() {
    (this.stats.inqArt ??= { fired: 0, refused: 0, left: 0 }).refused++;
    return false;
  }

  /**
   * 탭 고유 동작 셋을 사람과 같은 운동학 칼로 내나 (11/19 사람 · AI 같게 A9 — unique_assist.js tapArt · 비껴서며 찌르기 inqGo 와 같은 꼴 · 속임 · 비기 · 헛스윙 연습 칼은 아님):
   *  칼이 나가는 순간(startStrike)의 칼 — 'cav' = 빼서 찌르기 패시브(칼이 맞물린 뒤 — parried · bindDef) · 'dup' = 겹치기 기술 · 없으면 null. 언제 내나는 AI 판단 그대로 · 패드 길 대신 그 칼
   *  (속임 꼴 둘 — 칼끝 돌려 빼기 · 날개 접기 — 은 가짜 칼 뒤 moveHand 가 FEINT_ART 로 부름)
   */
  artKey() {
    if (!(UA.enhance > 0) || this.feint || this.secretRun || this.drillAtk) return null;
    if (this.passiveAtk === 'cavazione') return 'cav';
    if (this.tech?.name === 'duplieren') return 'dup'; // 겹치기 — 맞물린 칼에서 고른 것(pickTech dupOk · 독일 느낌 감아 돌아감 natPress)
    return null;
  }

  /**
   * 탭 고유 동작 = 사람과 같은 운동학 칼 (11/19 A9 — 사람 launchTap 과 같은 tapArt): 칼끝 돌려 빼기의 비킨 쪽 = 마지막으로 칼끼리 닿은 쪽(feel.normal 의 반대 — 사람 touchTick 과 같은 셈 ·
   *  닿은 지 UA.cavTo 안 · 없으면 상대 칼 쪽 기본). 기력 · 기술 알림 · 특수 공격 식힘은 startStrike 와 같은 셈(feint = 속임의 가짜 칼 뒤 — startStrike 가 이미 냄) ·
   *  칼끝 돌려 빼기 심화 · 헛누름(cavDeep — 사람은 I8 을 익혀야 · AI 는 칼끝 돌려 빼기가 꾸러미에 듦)은 사람 탭과 같이 돌려 빼는 순간. 못 내면(서 있지 않음 · 끌고 가는 칼이 있음) false
   */
  artGo(key, feint = false) {
    const me = this.me;
    const s = this.sense.seen(this.level.reaction);
    const st = ((this.stats.tapArt ??= {})[key] ??= { fired: 0, refused: 0 });
    const side = key === 'cav' && this.touchN && this.sense.t - this.touchT <= UA.cavTo ? this.touchN : null;
    if (me.state !== 'stand' || !me.armed || !me.sword || me.weaponBroken || s.state !== 'stand' || !tapArt(me, key, { side })) {
      st.refused++;
      return false;
    }
    if (!feint) {
      me.stamina.attack(key === 'cav' ? 'thrust' : 'cut'); // 탭 하나와 같은 값 (찌르기 · 베기)
      this.strikeCue(this.tech);
      const sp = this.specialNow();
      if (sp) this.specStart(sp);
    }
    if (key === 'cav' && this.cavDeep && UA.cavArmSlow > 0 && beginFlowRecovery(this.foe, me, UA.cavArmSlow)) {
      this.stats.cavArmSlow = (this.stats.cavArmSlow ?? 0) + 1;
      itEdgeGrant(me, 'feint');
    }
    this.phase = 'strike';
    this.artRun = true;
    this.path.length = 0;
    this.sbFired = false;
    this.stepT = 0; // 걸음은 칼이 딛음 (날개 접기 · 겹치기 앞 걸음 — 없으면 제자리)
    this.feintPts = 0;
    this.feintHold = 0;
    st.fired++;
    return true;
  }

  /** 몸 빼는 쪽 (+1 오른쪽 · −1 왼쪽 — 늦게 본 모습으로): 본 상대 칼 타격점이 내 가슴 → 본 상대 가슴 줄의 오른쪽이면 왼쪽으로 */
  inqSide(s) {
    if (!s.armed || s.mx == null) return 1;
    const c = this.me.bodies.chest.translation();
    const ux = s.cx - c.x;
    const uz = s.cz - c.z;
    const d = Math.hypot(ux, uz) || 1;
    return (s.mx - c.x) * (-uz / d) + (s.mz - c.z) * (ux / d) > 0 ? -1 : 1;
  }

  /** 내려침이 끝날 때까지 (운동학 칼) → 뒤따름 (follow — 칼이 다 지나가면 afterStrike) */
  /** AI 이어 돌리기 끝 보기 (11/14 — 놓기는 skill.js 가 스텝마다 linkStep): 맞음 · 넘어짐 · 칼을 세게 맞음 · 다른 칼 길이면 그만둠(공격을 거둠) · 다 돌면 손 목표를 시작 자리로 놓고 곧장 친다 */
  /** 넘기기 길 (11/15 넘기기 판 — iberian_link.js bridgePlan · 사람 unique_assist.js linkTry 와 같은 셈): 지금 손 목표 · 걸러진 손 목표 빠르기(관성) → 이 칼 시작 자리 · 이 칼 첫 방향 × 베기 손 빠르기. 원 판이면 null */
  linkBridge(L) {
    const me = this.me;
    const d = techDir(this.tech);
    const v = L.strikeSpeed * me.stamina.attackSpeed;
    return bridgePlan([me.handOffset.x, me.handOffset.y], [me.skill.aimVel.x, me.skill.aimVel.y], this.tech.from, [d[0] * v, d[1] * v]);
  }
  linkTick(dt) {
    const me = this.me;
    const K = me.ibLink;
    const st = (this.stats.ibLink ??= { fired: 0, done: 0, cancel: {} });
    const why = !K ? 'lost' : !me.alive || !me.armed || !me.sword ? 'armed' : me.state !== 'stand' ? 'down' : (me.wounds?.length ?? 0) > K.wounds0 ? 'hit' : me.jolt > 0.5 && !K.bridge ? 'jolt' : me.iai || me.iaiReq || me.skill.sec ? 'busy' : null;
    if (why) {
      if (K) linkEnd(me);
      st.cancel[why] = (st.cancel[why] ?? 0) + 1;
      return this.abortAttack();
    }
    if (K.bridge) {
      // 11/15 넘기기 판: 손 목표를 길 위로 (서보가 칼을 몲) · 다 오면 붙들지 않고 곧장 친다(손 목표 빠르기 그대로 — 아래 approach 가 거리를 보고 strike)
      const p = bridgeStep(me, dt);
      me.handOffset.set(p[0], p[1]);
      this.hand.set(p[0], p[1]);
      if (!K.done) return;
      linkEnd(me);
      linkBoost(me); // 사슬 칼 빠르기 시제품 (IB_LINK.chainSpeed — 기본 끔 · 사람 linkRelease 와 같은 셈)
      st.done++;
      st.touch = (st.touch ?? 0) + K.touch;
      this.phase = 'approach';
      this.timer = 0;
      return;
    }
    if (!K.done) return;
    linkEnd(me);
    st.done++;
    const p = this.tech.from;
    snapAim(me, p);
    this.hand.set(p[0], p[1]);
    this.phase = 'approach';
    this.timer = 0;
  }

  rdStrikeTick() {
    const me = this.me;
    if (me.iai || me.iaiReq) return;
    this.phase = 'follow';
    this.timer = 0.05;
  }

  abortAttack() {
    this.stats.aborted++;
    if (this.secretRun) this.secretAbort();
    this.mode = 'watch';
    this.phase = 'ready';
    this.guardTimer = realS(rand(0.2, 0.6));
  }

  /** 사람 탭이 지금 마무리가 될 상대 꼴인가 (11/22 — 몸 높이 · 상태만 · 닿는 곳은 skill.thrust 가 봄): 대검 = 쪼개 내려치기 문(cleaveFoe) · 그 밖 = 낮은 상대 진입(lowFinishPosture) */
  finPosture() {
    return cleaveFinish(this.me) ? cleaveFoe(this.foe) : lowFinishPosture(this.me, this.foe);
  }

  /**
   * 마무리 탭 (11/22 사장님 'ai 찍게 해' · '가급적 ai와 사람이 같아야 한다' — 감사 N-015 · 기록 docs/strike/ai_finish_2026-11-22.md):
   *  '마무리'(why 'finish')로 고른 공격의 칼이 나가는 순간(startStrike), 사람 탭이 마무리가 되는 자리면 자세 지도 내려베기 대신 사람 탭과 같은 skill.thrust 마무리를 낸다.
   *  무기마다 사람 탭과 같은 길(skill.js thrust 의 down): 날 있는 칼 = 내리찍기(낮은 상대 진입 · 칼끝이 몸 겉면에 닿음) · 대검(몸 틀 heavy · 무기 칸 finishCleave) = 쪼개 내려치기
   *  (무릎 꿇음 · 일어나는 중 · 쓰러짐) · 날 없는 무기 · 부러진 칼 = 머리 내려찍기. 찍기 힘(FINISH.power · cleave.power)은 combat.js 가 사람과 같은 조건으로 — AI 만의 힘 없음.
   *  언제 · 어디서 치나(까닭 · 다가감 · 쓰러진 상대 간격)는 AI 판단 그대로. 탭은 사람 탭과 같은 부름(내딛기 칸 그대로 — 닿는 곳 밖이면 탭이 스스로 걸어 들어감 · 무릎 꿇은 채는 그 자리)이고
   *  탭이 도는 동안 AI 는 사람처럼 스틱을 놓는다(moveFeet 끝 — 걸어 들어가기는 skill.js walkIn 이 민다).
   *  사람 탭이 마무리가 아닌 자리(서 있는 상대 · 칼만 놓친 상대 · 대검 아닌 칼에 무릎 꿇은 상대 · 닿지 않음)는 false → 예전 길(자세 지도 기술 길). 탭이 끝날 때까지 칼이 나가는 꼴(strike — finRun)
   */
  finGo() {
    const me = this.me;
    if (this.feint || this.secretRun || !me.skill.thrust({ finish: true })) return false;
    me.stamina.attack('thrust'); // 사람 탭 하나와 같은 값 (탭은 늘 찌르기 갈래로 청구)
    this.phase = 'strike';
    this.finRun = true;
    this.path.length = 0;
    this.sbFired = false;
    this.stepT = 0; // 사람 마무리 탭은 내딛지 않음 (닿는 곳 밖이면 탭의 걸어 들어가기)
    this.feintPts = 0;
    return true;
  }

  /**
   * 찌르기 탭 앞 손가락 뗌 (확인표 28 — 사장님 11/28 '28, 18도 권고대로 해' · 기록 physics-2 가지의 docs/strike/physics2_notes/r35_ai_tip.md §9-1 · §10):
   *  사람은 손가락을 떼면 쉼 무게가 자세 지도로 돌아와 칼이 선 가까이 오고, 그때 탭하면 찌르기가 된다. AI 는 공격 꼴 동안 늘 '손가락 댐'(skill.js aiFingerHeld)이라
   *  칼이 날것 패드 자리(선 밖 30 ~ 80°)에서 탭을 시작했다 → 탭 찌르기를 내기로 한 때(다가감 끝 · startStrike 바로 앞)부터 탭을 낼 때까지 손가락을 뗀 것으로 셈(tapLine).
   *  칼이 선에 옴 = 쉼 무게(bodyPose.idle)가 자세 쪽 절반 이상(fighter.js pronateRest 와 같은 두 쪽의 가운데 — 새 수 아님)이고
   *   명령 칼 방향(aimDirW) ↔ 찌르기 선(칼 → 탭이 겨눌 점 — skill.js thrustTarget 과 같은 점) 각이 더 줄지 않음 · 상한 AI_TAP_LINE.wait [확인 전].
   *  탭이 아닌 칼(베기 · 기술 길 · 마무리 탭 · 운동학 칼 · 속임 · 비기)은 지나침 — 손가락 · 길 그대로. 몸에는 아무것도 걸지 않음(입력 뜻만). 기다리면 true
   */
  tapLineHold(dt) {
    const me = this.me;
    const sk = me.skill;
    if (!this.tapLine) {
      const t = this.tech;
      if (!t || t.kind !== 'thrust' || this.feint || this.secretRun || this.drillAtk || this.why === 'finish' || this.inqArtOn(t) || this.artKey()) return false;
      if (!(me.weaponCfg.thrustStyle || this.vital?.kind === 'thrust')) return false; // startStrike 가 skill.thrust 를 부르는 칼만
      if (!(sk.corr === 'v2' && sk.level > 0) || sk.tap || sk.pom || me.stamina.exhausted) return false; // 쉼 무게가 없는 몸 · 탭이 못 나가는 몸
      this.tapLine = { t: 0, ang: null };
      return true;
    }
    const L = this.tapLine;
    L.t += dt;
    const foe = this.foe;
    const V = this.vital?.kind === 'thrust' ? this.vital : null;
    const head = !V && sk.aimRaw.y > THRUST.headPad && me.swordArt?.tradition !== 'italian'; // skill.js thrust 의 머리 겨눔과 같은 가름
    const P = V?.target ?? foe?.bodies?.[head ? 'head' : 'chest']?.translation();
    let ang = null;
    if (P && me.sword) {
      const sp = me.sword.translation();
      const lx = P.x - sp.x;
      const ly = P.y - sp.y;
      const lz = P.z - sp.z;
      const ln = Math.hypot(lx, ly, lz) || 1;
      const a = me.aimDirW;
      const an = a.length() || 1;
      ang = Math.acos(Math.max(-1, Math.min(1, (a.x * lx + a.y * ly + a.z * lz) / (an * ln))));
    }
    const on = me.bodyPose.idle >= 0.5 && ang != null && L.ang != null && ang >= L.ang;
    L.ang = ang;
    if (!on && L.t < realS(AI_TAP_LINE.wait)) return true; // 상한은 실제 초 (config.js 표준 시간 · 다른 다가감 시계와 같게)
    this.tapLine = null;
    return false;
  }

  startStrike() {
    if (this.tech?.name === 'cingir' && !this.feint && !this.secretRun) {
      this.tech = this.tech.plain ?? this.tech;
    }
    if (this.secretRun) bwAtkDrop(this.me); // 뒤 박차기 헛침 경직 (11/19): 비기 칼은 셈하지 않음 (제 경직이 있음)
    else bwAtkStart(this.me); // 칼이 나가는 순간 — 겨눈 상대가 내 칼끝 거리 안이었나
    if (this.okori) okoriEnd(this); // 오코리 (11/17): 칼이 나감 — 감은 몸이 풀림
    if (this.why === 'finish' && this.finGo()) return; // 11/22 사장님 'ai 찍게 해': 마무리 자리면 사람 탭과 같은 마무리 탭 (못 내면 아래 옛 길)
    if (this.inqArtOn(this.tech) && this.inqGo()) return; // 11/15 비껴서며 찌르기 = 사람과 같은 운동학 칼 (못 내면 아래 옛 길 — 탭 찌르기)
    const ak = this.artKey();
    if (ak && this.artGo(ak)) return; // 11/19 A9 탭 고유 동작 = 사람과 같은 운동학 칼 (못 내면 아래 옛 길)
    const t = this.tech;
    this.me.stamina.attack(t.kind === 'thrust' ? 'thrust' : 'cut');
    this.phase = 'strike';
    this.path.length = 0;
    this.sbFired = false; // 진 · 츠바메가에시 되돌림 칼 (한 공격에 한 번)
    this.strikeCue(t); // 기술 알림 (고유 동작 — 칼이 실제로 나가는 순간)
    if (this.planFree) freeStrike(this); // 무유파 플랜 (3 단계): 재기만
    const sp = this.specialNow(); // 특수 공격 AI 몫이 나감 → 식힘 (10/29 19:4x — 사람과 같게)
    if (sp) this.specStart(sp);
    // 칼끝 돌려 빼기 심화 · 헛누름 (10/31 사장님 '1.2초로 할게' — config UNIQUE_ASSIST.cavArmSlow): 빼서 찌르기 패시브(칼이 맞물린 뒤 — parried · bindDef)가 나가는 순간 상대 두 팔 늦춤 (11/19 부터 운동학 칼을 못 낸 옛 길만 — 낸 칼은 artGo) ·
    //  칼끝 돌려 빼기가 숙련도 꾸러미에 든 AI 만(cavDeep — 곁눈 베기 무릎 꺾기 · 허리 베기 출혈처럼 AI 는 그 기술이 있으면 심화 이점도)
    if (this.passiveAtk === 'cavazione' && this.cavDeep && UA.cavArmSlow > 0 && beginFlowRecovery(this.foe, this.me, UA.cavArmSlow)) {
      this.stats.cavArmSlow = (this.stats.cavArmSlow ?? 0) + 1;
      itEdgeGrant(this.me, 'feint'); // 칼 우위 (11/14 'ai에도 적용' — 헛누름이 들면 · 11/14 '리솔루토도 쓰게해' — 숙련도 5 AI 는 그동안 리솔루토 창이 열릴 수 있음 · risoTick)
    }
    if (this.feint) {
      // 속임수: 가짜 기술의 앞부분만 가다가(내딛지 않고) 진짜 길로 바꾼다
      const f = this.feint;
      const a = t.from;
      const b = t.path[0];
      this.path.push([a[0] + (b[0] - a[0]) * f.at, a[1] + (b[1] - a[1]) * f.at]);
      for (const p of f.then) this.path.push(p.slice());
      this.feintPts = 1;
      this.stepT = 0;
    } else {
      for (const p of t.path) this.path.push(p.slice());
      this.feintPts = 0;
      this.stepT = this.stepTime();
    }
    // 서툰 검객은 벨 때마다 손이 조금씩 빗나간다 (정확도 1이면 난수도 안 뽑아 예전과 같다)
    const prec = this.secretRun ? 1 : this.pers.precision; // 비기: 정확도 1 (그 한 번만)
    if (prec < 1) {
      const ex = rand(-1, 1) * 0.2 * (1 - prec);
      const ey = rand(-1, 1) * 0.15 * (1 - prec);
      for (const q of this.path) {
        q[0] = clamp(q[0] + ex, -0.6, 0.6);
        q[1] = clamp(q[1] + ey, -0.6, 0.6);
      }
    }
    if (this.secretRun) this.secretRun.pathN = this.path.length; // 비기 서보 힘 창의 길 점 세기 (이베리아 powerFrom)
    if (this.secretRun && !this.secretRun.burst) {
      // 결정타 연출 (10/9 23:5x): 비기가 터뜨려지는 순간(그 비기의 첫 칼이 나감) — main.js 가 이 수가 바뀌면 화면 시간을 잠깐 늦춘다. 물리·난수와 상관없음
      this.secretRun.burst = true;
      if (this.secretRun.S.do.stance === 'lunge') startLunge(this.me); // 이탈리아 런지 자세 (10/10 04:2x)
      this.secretBursts = (this.secretBursts ?? 0) + 1;
    }
    // 베기가 끝나면 손은 끝 자세에 머문다 (이어 베기는 칼의 관성과 검술 층이 만든다)
    const end = this.path[this.path.length - 1];
    this.hand.set(end[0], end[1]);
    // 칼과 발: 손이 먼저 나가고 발이 뒤따라 내디뎌, 칼이 닿을 때쯤 발이 땅에 닿는다
    this.stepDelay = 0.04;
    this.requestedStep = false;
    // 찌르기 무기(weapons.js THRUST_STYLE: 에스톡·레이피어)는 찌르기 기술을 플레이어의 탭 찌르기와 같은 칼끝 찌르기로 한다
    //  (칼끝을 상대 가슴·머리로 맞추고 칼 선을 따라 뻗는다 — skill.js thrust). 다른 무기는 예전처럼 자세 지도의 길을 따라간다
    //  내딛기는 AI 가 정한다(stepTime·gaitStep) — 검술 층이 따로 내딛지 않게 step: false
    // 약한 자세 겨눔: 치는 순간 목표를 고정한다 (그 뒤 움직이는 상대를 따라가지 않는다). 찌르기는 탭 찌르기 길로 목·얼굴·머리 점을 찌른다
    const V = this.vital;
    if (V && !this.feint) {
      V.started = true;
      this.stats.vital = (this.stats.vital ?? 0) + 1;
      this.vitalStrike = { t: this.sense.t, kind: V.kind, zone: V.zone, tech: t.name };
    }
    if (t.kind === 'thrust' && !this.feint && (this.me.weaponCfg.thrustStyle || V?.kind === 'thrust')) {
      this.me.skill.thrust({ step: false, vital: V?.kind === 'thrust' ? V : null });
      // 이탈리아 찌르기 ③ (config THRUST.itLunge — 10/25): 팔만으로 안 닿으면(skill.js itMeasure > 0) 팔을 뻗은 뒤 몸 · 발이 따라가는 런지로 딛는다 — stepTime 이 0 이어도 (기술 걸음 'strike' 와 같은 STEP_T · 걸음은 gaitStep)
      if (this.me.skill.tap?.it?.fwd > 0 || (this.me.skill.tap?.drive?.step != null && !this.me.skill.tap.it)) this.stepT = Math.max(this.stepT, STEP_T); // AI 몸 싣기 (11/15 시제품 — THRUST.driveAi 걸음 칸)도 늘 한 걸음
    }
  }

  /** 베며 내딛는 시간: 이미 닿는 거리면 내딛지 않는다 (다가오던 걸음의 관성으로 충분하다) */
  stepTime() {
    if (this.drillAtk) return 0; // 시험: 헛스윙 연습 공격은 내딛지 않는다 (whiff_drill.js)
    if (this.why === 'stop') return 0; // 상대가 달려오고 있다: 내가 들어갈 필요가 없다 (옆으로 비켜 선다)
    if (this.planFree && freeStepIn(this)) return STEP_T; // 무유파 플랜 (3 단계): 쳐내기 칼은 칼끝을 쳐 비키며 한 걸음 내딛음
    if (this.pointBlocked && !this.secretRun) return 0; // 칼끝부터 쳐서 비킨다. 들어가는 것은 그다음 칼(이어 치기)에서 (비기는 걸음 결심 — 그대로 딛는다)
    // 기술 걸음 'strike'(step 칸): 닿는 거리여도 딛는다 — 거리를 줄이려는 게 아니라 상대 칼끝 줄에서 벗어나려는 걸음
    if (this.tech.step?.when === 'strike') return STEP_T;
    if (this.me.gait?.P?.bow?.tech?.[this.tech.name]?.fwd) return STEP_T; // 중국 표두격: 닿는 거리여도 반걸음 내딛으며 친다(활 자세 — gait P.bow.tech). 칸 없으면 안 탐
    const short = this.contactDist() - this.M.contact - this.tech.reach * this.reachScale;
    return clamp(short * 0.8, 0, 0.3);
  }

  /**
   * 근접 밀치기 (docs/strike/shove_design_2026-09-30.md): 인물(persona.close = { rate, kind, then }) · 독일 플랜 · 유파 플랜 몸(AI_PLAN.shove — 11/19 E2)이 정한다(closeCfg). 몸은 플레이어와 같은
   *  규칙(fighter.closeStep)이고 AI 는 스틱만 움직인다 (moveFeet). 시간·쿨다운 없이 사건마다 한 번 Math.random() < rate:
   *  E1 닿는 거리 안으로 들어섬, E2 칼이 맞물림(checkBind 와 같은 기하, 읽기만), E4 내 밀치기가 끝났는데 여전히 안쪽.
   *  kind 'kick'(랴오)도 같은 몸 부딪기 (발차기 명령·발 충돌이 없다). 칸이 없는 몸(closeCfg null — 플랜 없는 옛 판)은 첫 줄에서 돌아간다 (난수 없음) · 유파 플랜 몸은 11/19 부터 AI_PLAN.shove (E2)
   */
  closeQuarters(s, d) {
    const C = this.closeCfg(); // 인물 칸 · 독일 플랜 밀치기 · 모든 AI 손잡이 찍기 (3 단계 11/14) — 옛 판은 인물 칸 그대로
    if (!C) return;
    const me = this.me;
    const foe = this.foe;
    // 끝난 밀치기: fighter.closeStep 이 barge 를 지우고 까닭을 bargeEnd 에 남긴다 (같은 스텝에 발사·거절된 것은 shoves 로 본다)
    const ended = (this.closeWasBarge || me.shoves !== this.closeShoves) && !me.barge ? me.bargeEnd : null;
    this.closeWasBarge = !!me.barge;
    this.closeShoves = me.shoves;
    const up = me.state === 'stand' && foe.alive && foe.state === 'stand' && s.state === 'stand' && !foe.revival;
    // then: 인물표 그대로 ('pommel' = 손잡이 찍기)
    const then = C.then;
    let cut = false;
    if (ended) {
      this.closeWant = false;
      // then 'cut': 밀고 곧장 벤다. 'recover' 는 손에서 가까운 기술, 'shove' 는 느린 이유 목록에 없어 바로 친다
      //  모르트슐라크를 내는 동안(10/24 — secretRun 'mord')은 밀치기가 끝나도 베지 · 찍지 않는다(검술 층이 칼을 쥠 — E4 굴림만)
      cut = ended !== 'refused' && then === 'cut' && up && this.mode !== 'attack' && this.secretRun?.stage !== 'mord' && this.secretRun?.stage !== 'riso' && this.startAttack(this.pickTech(s, 'recover'), 'shove', { noFeint: true, fastChamber: true });
      if (cut) this.closeEv.cut++;
      // then 'pommel': 밀고 곧장 폼멜로 찍는다 (베기 대신). 못 찍었으면(멀어짐·공격 중) 아래 E4 로 다시 굴린다
      else if (ended !== 'refused' && then === 'pommel' && up && this.secretRun?.stage !== 'mord' && this.secretRun?.stage !== 'riso') cut = this.closePommel('shove');
    }
    const inside = me.foeDistance() <= closeStartD(me, CLOSE.reach(me.armed ? me.weapon : null)); // 실제 가슴 거리 (플레이어와 같은 안쪽 · 11/14 CLOSE.startAI 견줌이면 그 거리 — 기본 null = reach 그대로)
    this.closeInside = inside;
    // 풀림: 안쪽 밖, 누군가 stand 아님, 발 묶임, 쓰러진 상대 간격(downGap) → 다시 되면 들어섬(E1)으로 본다
    if (!inside || !up || me.feetHeld || this.Mup) {
      this.closeWant = this.closeBind = false;
      this.closeIn = false;
      return;
    }
    // 거절, 막으며 물러섬(defVoid): 접는다. 안쪽에 있는 동안은 다시 들어섬으로 보지 않는다
    if (ended === 'refused' || (this.mode === 'defend' && this.defVoid)) {
      this.closeWant = this.closeBind = false;
      this.closeIn = true;
      return;
    }
    const roll = (ev) => {
      if (this.closeWant) return;
      // persona.close.pommel(확률, 시제품 — 인물표엔 아직 없음): 들어섬(E1)·칼 맞물림(E2)에서 밀지 않고 곧장 찍기를 먼저 굴린다
      if (C.pommel > 0 && ev !== 'E4' && Math.random() < C.pommel && this.closePommel(ev)) return;
      this.closeEv[ev]++;
      if (Math.random() < C.rate) {
        this.closeWant = true;
        this.closeEv.won++;
      }
    };
    if (!this.closeIn) roll('E1');
    this.closeIn = true;
    if (this.press?.go && !this.closeWant && !me.barge) {
      // 모르트슐라크 몸 붙이기 (10/24 — mordPressGo 가 이미 굴림): 닿는 거리 안에 들었으면 민다 (사건 굴림 없이)
      this.closeWant = true;
      this.closeEv.won++;
    }
    if (!me.barge && me.foes && me.teamSense) { const sv = shoveToMate(this); if (sv > 0) this.closeWant = true; else if (sv < 0) this.closeWant = false; } // 서포트 (11/19 — team_support.js): 독일 — 동료 칼끝 쪽 · 동료가 곁이면 · 2:2 의 제 적은 밂(묶음) · 동료 칼길 위에서는 안 밂
    let bind = false;
    if (me.armed && foe.armed && me.tipPrev && foe.tipPrev) {
      me.bladePoint(0.1, _a0);
      foe.bladePoint(0.1, _b0);
      bind = segDist(_a0, me.tipPrev, _b0, foe.tipPrev) < 0.07; // checkBind 와 같은 기하 (this.bound 는 건드리지 않는다)
    }
    if (bind && !this.closeBind) roll('E2');
    this.closeBind = bind;
    if (ended && ended !== 'refused' && !cut) roll('E4'); // then 'none'(또는 벨 수 없었음): 여전히 안쪽이면 다시 굴린다
  }

  /**
   * 붙은 거리 칸 (closeQuarters · mordPressGo — 3 단계 11/14): 인물 칸(persona.close)이 있으면 그것 · 독일 플랜 몸은 인물 칸 없는 밀치기(deCloseCfg — 밀 몫은 기울기 · 기력 차) ·
   *  유파 플랜 판(AI_PLAN.on)의 다른 몸은 밀 몫 AI_PLAN.shove(11/19 E2 — 밀치기를 모든 AI 에) · 손잡이 찍기 AI_PLAN.pommel('붙은 거리 손잡이 찍기를 모든 AI 에') · 옛 판은 인물 칸 그대로(없으면 null)
   */
  closeCfg() {
    if (this.persona.close) return this.persona.close;
    if (!this.planOn) return null;
    if (this.planDe) return deCloseCfg(this, AI_PLAN.pommel ?? 0);
    if (!(AI_PLAN.pommel > 0) && !(AI_PLAN.shove > 0)) return null;
    return (this.pommelCfg ??= { rate: AI_PLAN.shove ?? 0, then: 'none', pommel: AI_PLAN.pommel ?? 0 }); // 11/19 E2: 밀 몫 AI_PLAN.shove (전 0 — 찍기만)
  }

  /**
   * 손잡이 찍기 (시제품, skill.pommel · config.js POMMEL): 붙은 거리(CLOSE.pommelDist 안)에서 폼멜로 찍는다. 공격 중이면 하지 않는다.
   *  기술 고르기·공격 상태는 건드리지 않는다 (덧씌우기가 손·칼끝을 맡는 동안 AI 의 손길은 그 아래에 깔린다). 시작했으면 true
   */
  closePommel(ev) {
    const me = this.me;
    if (this.mode === 'attack' || me.foeDistance() > CLOSE.pommelDist || !me.skill.pommel()) return false;
    this.closeEv.pommel = (this.closeEv.pommel ?? 0) + 1;
    this.stats.pommels = (this.stats.pommels ?? 0) + 1;
    this.lastPommel = ev; // 무엇 뒤에 찍었나 ('shove' 밀치기 끝 | 'E1' | 'E2') — 재기용
    return true;
  }

  /** 지금 베기 시작하면 칼이 닿을 때쯤의 거리 (서로 다가오는 빠르기 × 베는 시간, 멈춰 서는 몫은 뺀다) */
  contactDist() {
    // (쫓을 때는 도망치는 상대가 벌리는 거리도 셈에 넣는다: 그래야 닿기 전에 헛베지 않는다)
    const closing = Math.max(0, this.myClosing) * 0.7 + (this.chasing ? this.foeClosing : Math.max(0, this.foeClosing));
    return this.d - closing * this.M.cutTime;
  }

  /** 칼끼리 닿았나 (내 칼날과 상대 칼날 사이 거리) — 손에 느껴진다 */
  checkBind() {
    if (this.bound) return;
    const me = this.me;
    const foe = this.foe;
    if (!me.tipPrev || !foe.tipPrev) return;
    me.bladePoint(0.1, _a0);
    foe.bladePoint(0.1, _b0);
    if (segDist(_a0, me.tipPrev, _b0, foe.tipPrev) < 0.07) this.bound = true;
  }

  /** 친 뒤: 이어 치기(Nachschlag) 또는 물러나기(Abzug) */
  afterStrike(d) {
    const L = this.level;
    // 헛침(아래 패시브 사건 'missed' 와 같은 가름 — 몸에도 칼에도 안 닿음)이면 상대 걸음에 알린다: 독일 유파 몸이면 간격 잡기 받을 창(gait.js foeWhiff — 10/15).
    //  읽기·알림만(난수·이 AI 상태 그대로)
    if (!this.hitLanded && !this.bound) this.foe.gait?.foeWhiff();
    // 독일 인데스 (10/21 — school_passive.js foeFailed): 내 공격이 상대를 못 벰 — 헛침(위와 같은 가름) · 막힘(칼끼리 닿음) → 상대 몸에 되받아 칠 창. 읽기 · 알림만
    if (!this.hitLanded) this.foe.schoolPassive?.foeFailed(this.bound ? 'blocked' : 'whiff');
    if (this.hitLanded && !this.strikeTallied) {
      this.stats.landed++;
      this.evLanded = true; // 감정층 사건: 맞혔다
    }
    if (this.bound && !this.hitLanded && !this.strikeTallied) {
      this.foeParried++; // 칼로 막혔다 → 다음엔 속임수가 통한다
      this.evParried = true; // 감정층 사건: 막혔다
    }
    // 뒤 박차기 헛침 경직 (11/19 [사장님 결정]): 상대가 뒤 박차서 이 칼이 아무 데도 안 닿고 끝났으면 — 이어 치기 · 패시브 · 물러남 대신 굳음 (사람 whiffEnd 와 같은 셈)
    if (bwAtkEnd(this.me, this.hitLanded)) return void this.bwStiffen(); // 몸에 안 닿았으면 헛침 (칼끼리 맞물림 · 칼 부딪힘은 헛침을 깨지 않음 — 11/19)
    // 유파 비기 (10/9): 비기의 베기가 끝났다 → 비기 몫으로 (이어 칠 수가 남았거나 경직). 비기가 아니면 끊기지 않은 베기를 세고, 비기(combo·firstHit)를 패시브보다 먼저 본다
    if (this.secretRun) {
      this.secretAfter(d);
      return;
    }
    if (this.secret) {
      this.combo++;
      if (this.binds) this.binds.strike((this.foe.wounds?.length ?? 0) > (this.atkWounds0 ?? 0), this.bound || this.atkClash); // 이베리아 맺힘 셈: 칼끼리 닿고 피해 없음 +1 · 피해 0 · 헛침 그대로
      if (this.secretCombo(d) || this.secretFirstHit(d)) return;
    }
    if (this.planDe && this.foe.alive && deKnee(this, this.sense.seen(L.reaction), d, this.chain + 1)) return; // 11/19 G6: 이 칼(곁눈 베기)이 무릎을 꺾었으면 이어 치기 굴림 · 물러남 대신 곧장 끝내기 (ai_plan_de.js deKnee)
    // 모르트슐라크 몸 붙이기 'after' (10/24 14:2x — SECRET.mordNear): 내 칼이 막혀 맞물린 채(칼끼리 닿음 · 못 벰) 붙은 거리(M.clinch) 안에서 끝났으면 — 둘이 엉킨 채 가까움 — 인물 밀치기 확률로 이어 치기 · 물러남 대신 붙어 민다
    if (this.press && this.bound && !this.hitLanded && this.foe.alive && d < this.M.clinch && this.mordPressGo('after')) return;
    // 이어 치기(Nachschlag): 막히거나 헛쳤어도 이어 친다. 완전히 붙어 씨름하는 거리(0.75m 아래)만 거른다 —
    //  간격 끝(clinch 근처)에서도 짧게 이어 칠 수 있어야 몰아치는 상대에게 계속 밀리지 않는다
    const maxChain = this.obsession > 0.5 ? 3 : 2; // 물고 늘어질 땐 한 번 더 이어 친다
    const canChain = this.chain < maxChain && d < this.M.reach + 0.1 && d > this.M.clinch - 0.5 && this.foe.alive;
    // 패시브 (landed·parried·missed — 이 한 번의 부름에 한 번 굴린다. 이 유파에 그 사건의 패시브가 없으면 난수 없이 아래 그대로)
    const ev = this.hitLanded ? 'landed' : this.bound ? 'parried' : 'missed';
    const P = this.passives.length ? this.passiveFor(ev) : null;
    if (P && this.passiveRoll(P)) {
      if (P.do.withdraw) {
        // 残心 꼴: 이어 치지 않고 그 자세로 겨누며 길게 물러난다
        this.passiveFired(P);
        this.patience = Math.max(this.patience, rand(0.45, 0.75) * (1 - 0.7 * this.anger));
        this.startWithdraw(P.do.time ?? 0.9, P.do.withdraw);
        return;
      }
      if (canChain && this.passiveGo(P, null, 'follow', this.chain + 1)) {
        this.stats.followUps++;
        return;
      }
    }
    if (this.planFree && freeAfter(this, d)) return; // 무유파 플랜 (3 단계): 쳐내기 칼 뒤 곧장 스틱 끝으로 건너 들어가 침
    if (this.planJp && jpTsubame(this, canChain)) return; // 일본 (11/14): 빗나가거나 막힌 내려벤 칼 → 제비 베기 (스택을 들고 감)
    if (this.ibPlan && ibAfter(this, d)) return; // 이베리아 플랜 (2 단계): 사슬을 이을 마음 · 원으로 큰 칼 잇기 · 사슬 끝 → 칼끝 밖 무장 (아래 옛 굴림 자리를 갈음)
    let want = (this.hitLanded || this.bound ? L.followUp : L.followUp * 0.4) + 0.2 * this.anger; // 화나면 더 이어 친다
    if (this.plan && this.planLuck > 0) want = want * (1 - this.planLuck) + AI_PLAN.coin * this.planLuck; // 무계획(11/14 — 유파 플랜 굴림 몫): 이어 치기 · 물러남을 칼 끝(맞힘 · 막힘 · 헛침)에 맞춰 고르지 않음
    if (this.planCn) want = cnNext(this, want); // 동방 플랜 (11/14): 겹을 쌓은 뒤 맞혔으면 주고받기보다 빠져 돎
    if (this.me.foes && this.me.teamSense) want = supportChain(this, want); // 서포트 (11/19 — team_support.js): 동방 치고 빠짐 — 내 상대가 동료와 붙어 있으면 이어 치기 마음을 거둠
    if (DIG_PROTO.ai && this.dig && !this.Mup) want = digKeepWant(this, want); // 파고들기 A4 (11/14 사장님 'A안 켜고' — 기본 켬): 붙은 뒤 이어 침
    if (this.planFree) want = freePress(this, want, d); // 무유파 플랜 (3 단계): 붙어 두들김 — 붙은 거리에서 이어 칠 마음
    if (this.read) want *= readChainK(this); // 수 읽기 (3 단계): 독일 상대에게 헛쳤으면 덜 이음 (파고들기 두 걸음)
    if (!this.bound) want = msChainWant(this, want); // 간격과 박자 (11/17): 칼이 안 붙은 채 끝난 주고받기는 띠 기울기만큼 이어 치지 않고 선 밖으로 빠짐
    want = mindChain(this, want); // 유파 마음가짐 (11/18 — 일격): 받을 피해로 판단하면 지지 않는 작은 칼을 잇고 · 입힐 피해로 판단하면 끊음
    if (canChain && Math.random() < want) {
      // 지금 손 위치에서 바로 이어지는 기술 (다시 크게 들지 않는다)
      const hand = [this.me.handOffset.x, this.me.handOffset.y];
      let best = null;
      let bestW = -1;
      for (const t0 of this.school.tech) {
        const t = this.techNow(t0); // 식는 특수 공격 (10/29 19:4x)
        if (!t || t0 === this.tech || t === this.tech) continue;
        const cd = padDist(hand, t.from);
        if (cd > 0.35) continue;
        const w = this.pers.techPref[t0.name] * t.base * Math.exp(-cd / 0.2) * rand(0.6, 1.4);
        if (w > bestW) {
          bestW = w;
          best = t;
        }
      }
      if (best && this.startAttack(best, 'follow', { chain: this.chain + 1, noFeint: true })) {
        this.stats.followUps++;
        return;
      }
    }
    // 한 번 주고받았으니 다시 간을 본다 (인내심이 조금 돌아온다)
    this.patience = Math.max(this.patience, rand(0.45, 0.75) * (1 - 0.7 * this.anger)); // 화나면 간을 볼 참을성이 안 돌아온다
    // 유파 마음가짐 (11/19 — 거리 [사장님 11/19 독일 '붙어서 싸운다']): 내 칼 뒤 stay 몫으로 물러나지 않고 붙어 남음 — stayT 동안 간 보는 거리 = 손잡이 찍기 거리(holdDist)
    //  붙은 거리(CLOSE.startAI 안)에선 공격이 손잡이 찍기 · 밀치기로 (atkGate · closeCfg 그대로). 상대가 서서 칼을 쥐고 · 내가 칼을 쥔 때만
    const stay = this.mind && this.foe.alive && this.foe.state === 'stand' && this.me.armed ? mindStay(this) : 0;
    if (stay > 0 && Math.random() < stay) {
      this.mode = 'watch';
      this.phase = 'ready';
      this.path.length = 0;
      this.guardTimer = realS(rand(0.3, 0.8));
      this.mindStayT = this.sense.t + MINDSET.stayT;
      this.stats.mindStay = (this.stats.mindStay ?? 0) + 1;
      return;
    }
    this.startWithdraw((0.9 - 0.4 * this.obsession) * (this.planFree ? freeBackK(this) : 1)); // 물고 늘어질 땐 짧게만 물러난다 (막기는 그대로) · 무유파 플랜(3 단계): 붙어 두들김 — 짧게
  }

  // ───────────────────────── 흐름 (이음새 없이 다음 수 — 비기 연환이 쓴다) ─────────────────────────
  /**
   * 기술 t 로 흐른다: 멈춰 서서 자세를 잡지 않고, 손이 옆으로 한 바퀴 돌아(물레) 준비 자세를 지나 그대로 벤다.
   *  칼이 쉬지 않고 돌아 나가니 다음 베기도 제 무게를 싣는다 (8자: 분노의 베기 → 왼쪽 분노의 베기 → …)
   */
  flowInto(t, why, chain, extra) {
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    if (!this.startAttack(t, why, { chain, noFeint: true, skipChamber: true, noPending: true, ...extra })) return false; // extra: 비기가 잇는 수({ secret: true })
    this.stats.flows = (this.stats.flows ?? 0) + 1;
    this.startStrike();
    const mx = (hand[0] + t.from[0]) / 2;
    if (t.pre) {
      this.path.unshift(...t.pre.map((p) => p.slice()), t.from.slice()); // 연환삼격 이음새 고리 (10/10 04:4x — 물레 점 대신 머리 위 한 바퀴)
      if (this.secretRun) this.secretRun.powerFrom = 0; // 고리 동안은 힘 창 밖 — secretStrike 가 do.loopHand 빠르기로 (베기 길 점부터 힘·판정 배율)
    } else this.path.unshift([clamp(mx + Math.sign(mx || hand[0] || 1) * 0.12, -0.6, 0.6), (hand[1] + t.from[1]) / 2], t.from.slice());
    return true;
  }

  // ───────────────────────── 물러나기 ─────────────────────────
  /** 물러나기 시작. guardName(패시브 残心 꼴)을 주면 그 자세로 겨누며 물러난다(자세 고르기 굴림 없음) */
  startWithdraw(time, guardName) {
    this.digDef = false;
    if (this.secretRun) this.secretAbort(); // 비기 도중 물러나면(맞음·칼 놓침) 비기는 끝
    const fromPassive = this.mode === 'attack' ? this.passiveAtk : null; // 패시브가 낸 공격 끝의 물러남이면 같은 패시브를 다시 굴리지 않는다
    this.mode = 'withdraw';
    this.phase = 'ready';
    this.timer = realS(time); // 물러남 길이 = 실제 초 (부르는 쪽 0.4 ~ 1.2 · 패시브 do.time)
    this.path.length = 0;
    this.stepT = 0;
    // 물러남 끝 패시브(斂翅)는 지우지 않는다: 몰아치는 상대에게 물러나는 동안 막기·되물러남이 끼어도 끝에 들어간다 (공격을 시작하면 startAttack 이 지운다)
    if (guardName) {
      this.guard = this.passiveGuard(guardName) ?? this.guard;
      return;
    }
    // 물러나면서도 칼끝으로 겨눈다 (쟁기·긴 자세). 몰아치는 상대에겐 곧장 벨 수 있는 황소
    const W = this.school.withdraw;
    const pressed = this.foeAggro > 0.3 && Math.random() < this.foeAggro;
    const name = pressed ? W.pressed : Math.random() < 0.5 ? W.calm[0] : W.calm[1];
    this.guard = this.school.guards.find((g) => g.name === name);
    // 패시브 pressed (몰려 물러남 한 번에 한 번): 곧장 베고 물러나거나(돌려 물러남), 물러남 끝에 들어가 벤다(斂翅 at:'end')
    const P = pressed && this.passives.length && !this.pendingPassive ? this.passiveFor('pressed') : null;
    if (P && P.name !== fromPassive && this.passiveRoll(P)) {
      if (P.do.at === 'end') this.pendingPassive = { P, why: 'press', left: null }; // 물러남 끝까지 (left null = 시간 안 셈)
      else if (P.do.withdraw) {
        this.guard = this.passiveGuard(P.do.withdraw) ?? this.guard;
        if (P.do.time) this.timer = realS(P.do.time); // 패시브 물러남 길이도 실제 초 (startWithdraw 와 같음)
        this.passiveFired(P);
      } else if (!(this.foe.alive && this.d < this.M.reach + 0.2 && this.d > this.M.clinch && this.passiveGo(P, null, 'press'))) {
        this.pendingPassive = { P, why: 'press', left: LOCK_T }; // 간격 밖 → 확정: 0.5 s 안에 낼 수 있으면 낸다 (10/9 13:xx)
      }
    }
  }

  withdraw(dt, s, d, th) {
    const L = this.level;
    this.phase = 'ready';
    this.timer -= dt;
    if (th && this.respond(th, d)) return;
    if (this.pendingPassive?.left != null && this.passivePending(s, d)) return; // 미룬 패시브 (시간이 도는 것만 — 물러남 끝 것은 아래 끝에서)
    if (!this.drillOut && this.seize(s, d, dt)) return; // 헛스윙 연습 동안은 붙잡지 않는다 (whiff_drill.js)
    if (d < this.M.reach + 0.2) {
      // 아직 상대 칼이 닿는 거리: 상대가 칼을 든 쪽에서 올 베기를 가리며 물러난다 (준비 자세를 읽는다)
      const p = this.coverFor(s);
      this.hand.set(p[0], p[1]);
      this.handSpeed = L.parrySpeed * 0.7;
      this.coverLine = p === this.school.pose.point ? null : (COVER_LINES.find((k) => this.school.parry[k] === p) ?? null); // 덮개 watch 칸(독일 왕관)이 이 줄을 같은 꼴로 덮는다 — 읽기만, 손 목표는 그대로
    } else {
      this.hand.set(this.guard.pad[0], this.guard.pad[1]);
      this.handSpeed = 1.4;
    }
    if ((this.timer <= 0 && d > msWdEnd(this)) || d > this.holdDist() - 0.05 || this.timer < -realS(1)) { // 간격과 박자 (11/17): 칼이 안 붙은 주고받기 뒤엔 선 밖까지
      this.mode = 'watch';
      this.guardTimer = realS(rand(0.3, 0.8));
      // 패시브 斂翅 꼴: 물러남 끝에 갑자기 들어가며 벤다 (굴림은 물러남을 시작할 때 이미 했다).
      //  지금 못 내면(상대가 서 있지 않음 등) 0.5 s 동안 간 보기에서 다시 본다 (10/9 13:xx — 막기·물러남이 끼어도 지워지지 않게)
      const PP = this.pendingPassive;
      if (PP) {
        if (PP.left == null) PP.left = LOCK_T;
        this.passivePending(s, d);
      }
    }
  }

  /**
   * 상대 준비 자세를 보고 올 베기를 미리 가리는 손 위치.
   * 상대가 칼을 자기 오른쪽 위에 들고 있으면 내 왼쪽 위로 온다 → 왼쪽에 칼을 세운다. 그 반대도 같다.
   */
  coverFor(s) {
    const PARRY = this.school.parry;
    if (s.hy > 0.15) {
      if (s.hx > 0.15) return PARRY.highL;
      if (s.hx < -0.15) return PARRY.highR;
      return PARRY.highC;
    }
    if (s.hy < -0.2) return s.hx >= 0 ? PARRY.lowL : PARRY.lowR;
    return this.school.pose.point; // 가운데: 칼끝으로 겨누고 있는다
  }

  /**
   * 공격 중에 상대 칼이 들어오는 걸 알아챘나: 같은 공격(threat id) 동안엔 한 번만 굴린다.
   * (매 물리 스텝마다 다시 굴리면 0.3초쯤 되는 베기 동안 수십 번 굴리는 셈이라 사실상 항상 알아채게 된다)
   */
  noticedThreat(th) {
    if (th.id !== this.readRollId) {
      this.readRollId = th.id;
      this.readRollOk = Math.random() < this.level.read;
    }
    return this.readRollOk;
  }

  // ───────────────────────── 막기 ─────────────────────────
  /**
   * 상대 칼이 들어온다 (th = { id, line, thrust }).
   * 한 공격에 한 번만 판단한다: 맞받아 벨지(Indes), 막을지, 물러나 피할지.
   */
  respond(th, d) {
    const L = this.level;
    if (bwStiff(this.me)) return false; // 뒤 박차기 헛침 경직 (11/19): 굳은 동안 막기 · 피하기 · 맞받기 없음 (위협 번호는 그대로 — 풀린 뒤 같은 칼을 다시 봄)
    if (th.id === this.threatSeen) return false;
    if (this.me.iaiDraw) return drawGate(this.me, 'guard') && false; // 11/16 뽑는 중: 이 위협은 뽑은 뒤 다시 봄 (굴림 없음)
    this.threatSeen = th.id;
    const gc = this.planJp ? jpGuardChance(this, th, L.guardChance) : this.planCn ? cnGuardChance(this, th, L.guardChance) : L.guardChance; // 일본 (11/14): 가운데부터 버릇 — 같은 줄이 다시 오면 막을 눈이 조금 큼 (굴림 수 그대로) · 동방 (11/19): expert 의 +0.1 은 격살을 노릴 위협에만
    if (this.planJp) jpSeeThreat(this, th); // 상대 공격 줄 기억 (본 것만)
    if (Math.random() > gc) return false; // 못 봤거나 늦었다
    if (this.planJp && jpGnsVoid(this)) return true; // 일본 고노센 (11/19): 칼집에 든 준비 — 뽑아 받는 대신 물러나 헛치게 (준비 유지 · 헛친 칼은 비기 셈이 냄)
    if (drawGate(this.me, 'guard')) return void (this.threatSeen = null), false; // 11/16 뽑기 (SECRET.gnsDraw): 칼집에 든 채면 먼저 뽑음 · 뽑는 동안 막기 · 맞받기 없음 — 같은 위협은 뽑은 뒤 다시 봄
    this.defLine = th.line;
    // 패시브 threat (이 위협에 한 번 — threatSeen 과 같은 번호): 맞받아치기 목록 바꿈·막기·피하기 강제. 없으면 난수 없이 아래 그대로
    //  맞받아치기 꼴(counter)은 간격(맞받아 벨 거리) 안에서만 굴린다 — 굴려 나오면 확정이라 굴림이 곧 낸 수가 되게 (10/9 13:xx)
    //  시험: 헛스윙 연습 동안(drillOut)은 패시브·맞받아 베기 없이 받기만 (whiff_drill.js — 내 헛스윙이 상대 칼을 쳐 그 칼이 내 쪽으로 튄 것도 위협으로 읽혀 맞받아 들어가 베곤 했다)
    const P = this.passives.length && !this.drillOut ? this.passiveFor('threat', th) : null;
    if (P && (!P.do.counter || this.counterRange(d)) && this.passiveRoll(P) && this.passiveThreat(P, th, d)) return true;
    // 0) 비껴서며 찌르기 기울기 (11/15 사장님 'ai야말로 커맨드를 기계적으로 잘 낼텐데 뭐가 문제야? … 그냥 l9를 더 선호하게 하면 되잖아.' — ai_plan.js itInqP · config AI_PLAN.it.inq):
    //  이탈리아 플랜 몸 · 꾸러미에 있고 · 식지 않고 · 맞받아 벨 거리면 이 위협에 한 번 그 몫(높음 0.6 · 가운데 0.5)으로 비껴서며 찌르기 — 안 나오면 아래 맞받아 베기 · 막기 그대로 (몫 0 이면 굴리지 않음)
    if (this.planIt && !this.drillOut && this.counterRange(d)) {
      const tq = this.school.techByName.inquartata;
      const p = tq && !this.specCooling(tq.name) ? itInqP(this) : 0;
      if (p > 0 && Math.random() < p && this.startAttack(tq, 'counter', { noFeint: true, skipChamber: true })) {
        this.stats.counters++;
        this.stats.plan.inq++;
        return true;
      }
    }
    // 1) 같은 순간에 맞받아 베기 (Indes): 들어오는 칼을 내 칼로 밀어내며 그대로 벤다 (겁먹으면 엄두를 못 낸다)
    if (!this.drillOut && Math.random() < L.counter * (1 - 0.8 * this.fear) * (this.mind ? mindAnsK(this) : 1) && this.counterRange(d)) { // 유파 마음가짐 (11/18 — 선공): 맞받아 베기 몫 × answer
      const t = this.counterTech(th);
      if (t && this.startAttack(t, 'counter', { noFeint: true, skipChamber: true })) {
        this.stats.counters++;
        return true;
      }
    }
    // 偏閃奏進 (11/15 사장님 '동방 유파 설계에 이것도 감안한 전투 스타일과 뛰어들기가 나오도록 해' — ai_plan_cn.js cnDive · 편섬 꺾음):
    //  굴려 나오면 막기 꼴(손은 막는 자리)로 aiT 동안 칼이 오는 반대쪽 옆으로 걸음을 꺾고(moveFeet cnAiTurn) → defend 맨 앞 cnDiveTick 이 곧장 앞 박찬 걸음 + 허리 베기
    const dive = this.planCn && !this.drillOut ? cnDive(this, th, d) : null;
    // 파고들기 (11/14 — this.dig): 다가가다(공격 준비 · 다가감) 받은 위협이면 접지 않고 칼로 받으며 계속 들어감 — 몫 digKeep × 띠 기울기 (파고들기 판에서만 굴림)
    const digKeep = !dive && this.dig && this.mode === 'attack' && (this.phase === 'approach' || this.phase === 'windup') && this.me.armed && Math.random() < AI_PLAN.digKeep * this.digK * this.digS; // 상대가 길 때의 대처 (11/14): × 길이 몫
    this.mode = 'defend';
    this.phase = 'guard';
    this.path.length = 0;
    this.stepT = 0;
    this.defBindSeen = false;
    this.parryComboReset();
    this.digDef = digKeep;
    this.cnDive = dive;
    if (dive) {
      this.defVoid = true; // 꺾는 동안은 물러나 피하기 꼴(손은 막는 자리 · 걸음은 cnAiTurn 이 옆으로)
      this.stats.voids++;
      this.timer = DEF_T;
      return true;
    }
    // 2) 간격 끝에서 오는 공격, 찌르기는 물러나 헛치게 한다 (피하기). 가까우면 칼로 막는다
    const edge = d > this.foeReach - 0.35;
    // AI_THRUST_DEF.lungeParry (11/05 · 기본 끔): 런지 찌르는 상대에게는 물러나 피하기 몫을 가운데 베기와 같게 — 런지는 물러나는 몸을 따라잡는다(피하기 뒤 맞음 57 % · 다른 찌르기 0 ~ 9 % — 재 보니 판 차이는 작음: 기록 §5)
    let pVoid = (edge || th.thrust) && !(AI_THRUST_DEF.lungeParry && lungeFoe(this.foe)) ? 0.8 : 0.3;
    if (this.planJp) pVoid = jpVoid(this, pVoid); // 일본 (11/14): 피하기 대신 칼로 받기 · 흘려 받기 (스택 +2 · +3)
    // 칼이 없으면 막을 수 없으니 물러난다. 겁먹었을 때도 칼로 받기보다 물러나 피한다
    this.defVoid = digKeep ? false : !this.me.armed || Math.random() < pVoid + (1 - pVoid) * this.fear * 0.8; // 파고들기 받으며 들어감은 칼로 받음 (물러나 피하지 않음)
    if (this.defVoid && this.planCn && cnMeet(this, th)) this.defVoid = false; // 동방 플랜 (11/14): 격살 쓰는 때면 물러나 피하기 대신 나서며 받는 쪽으로 (아래 gk)
    if (digKeep) (this.stats.dig ??= digStats()).keep++;
    if (this.defVoid && this.planDe) deBack(this, th, d); // 독일 (11/14 3 단계): 물러나 피하기 → 뒤 박차기로 빠짐 (빠진 뒤 헛침을 꾐 — 파고들기) · 11/19 띠 높음: 닿는 칼을 읽었을 때만 박차고 뒤 칼로 이음
    if (this.defVoid) this.stats.voids++;
    else this.stats.parries++;
    // 동방 격살 (11/14 사장님 '동방도 격살 쓰게 해'): 칼로 받기로 정했고 이 판 격살이 남았으면, 쓸 때(gkWant)엔 나서며 받는다 — 굴림 없음 (gyeoksalAi · moveFeet)
    if (!this.defVoid && this.secret?.when === 'gyeoksal' && !secretSpent(this.me) && !gkCooling(this.me) && this.gkWant(th)) { // 격살 풀기(11/16): 식히는 동안은 나서며 받지 않음
      this.gk = { t: 0, seen: false, pend: null };
      this.stats.gkTry = (this.stats.gkTry ?? 0) + 1;
    }
    this.icpPick(); // 막기 2.0 가로막기 (11/17): 칼로 막기면 가로막기로 할지 띠 기울기만큼 한 번 굴림
    this.timer = DEF_T;
    return true;
  }

  /** 출발 읽기로 뒤 박찬 뒤 (11/19 — ai_plan_de.js deLeaveTick): 물러나 피하기 꼴 (respond 의 피하기와 같은 꼴 · 걸음이 뒤로 — 박찬 걸음을 뗌) */
  voidBurst() {
    this.mode = 'defend';
    this.phase = 'guard';
    this.path.length = 0;
    this.stepT = 0;
    this.defBindSeen = false;
    this.parryComboReset();
    this.defVoid = true;
    this.defLine = null;
    this.cnDive = null;
    this.icpPick();
    this.stats.voids++;
    this.timer = DEF_T;
  }

  /** 막기 2.0 가로막기 (11/17 — ai_intercept.js icpArm): 칼로 막는 막기면 가로막기 굴림 · 물러나 피하기면 끔 */
  icpPick() {
    if (this.defVoid) this.icp = this.icpFree = false;
    else icpArm(this);
  }

  /** 격살 막기의 칼끼리 닿음 (사람 gyeoksalTick 과 같은 기하 — secret.js bladesTouch · 시험이 갈아 끼울 수 있게 메서드) */
  gkTouch() {
    return bladesTouch(this.me, this.foe);
  }

  /** 격살을 지금 쓸까 (11/16 격살 풀기 — 아껴 두기 없이 상대에 쌓인 사냥 겹이 많을수록) */
  gkWant(th) {
    if (this.planCn) return cnWant(this, th); // 동방 플랜 (사장님 11/14 '… 절대적 규칙은 지우자 마음의 기울기로 남겨둬'): 위협 하나에 한 번 굴린 마음 (ai_plan_cn.js cnWill) · 옛 판은 아래 문 그대로
    return Math.random() < 0.2 + 0.6 * (1 - Math.pow(2, -huntN(this.foe))); // 격살 풀기 (11/16): 아껴 두기(판 시간) 없이 겹이 많을수록 — 플랜 몸 cnWill 과 같은 바닥 0.2 · 꼭대기 0.8 (플랜 없는 옛 판 몸만)
  }

  /**
   * 동방 격살 AI (11/14 사장님 '동방도 격살 쓰게 해' — 사람 secret.js PlayerSecretWatch.gyeoksalTick 과 같은 조건 · 같은 칼):
   *  나서며 받는 막기(respond 가 gk 를 둠 · moveFeet 가 앞으로 — 사람의 스틱 앞) → 이 막기에서 칼끼리 처음 닿은 스텝에 ① 막기를 시작한 뒤 gyeoksal.press 초 안 ·
   *  ② 스틱(걸음)이 상대 쪽(stickY > |stickX|) · ③ 상대 칼이 들어오던 중(최근 0.6 s 칼끝 3.5 m/s 이상) · ④ 0.6 s 안에 베이지 않음 · ⑤ 받은 줄이 격살 자세(cond.stances) →
   *  기다림 → 그 사이 베이지 않고 칼이 갈라지는 스텝에 곧장(사람 gyeoksal.auto 와 같음 — 받은 자세의 급소). 냈으면 true. 굴림 없음
   */
  gyeoksalAi(d, dt) {
    const G = this.gk;
    const me = this.me;
    const K = (this.stats.gk ??= { edges: 0, late: 0, notFwd: 0, slow: 0, hurt: 0, noStance: 0, pend: 0, cut: 0, open: 0 });
    G.t += dt;
    if (this.mode === 'attack' || !this.secret || me.state !== 'stand' || !me.armed || !this.foe.alive) {
      this.gk = null; // 내가 공격 · 넘어짐 · 칼 없음 — 사람과 같이 없던 일
      return false;
    }
    const touch = this.gkTouch();
    if (G.pend) {
      if (this.gkWoundAge === 0) {
        K.cut++;
        this.gk = null; // 뚫림 — 창 없음
        return false;
      }
      if (touch) return false;
      const st = G.pend;
      this.gk = null;
      K.open++;
      const ok = this.secretGo(this.secret, { slot: st.stance, stance: st.stance, line: st.line, gk: true });
      if (ok) this.gkRun = true; // 격살 풀기 (11/16): 이 칼이 끝나면 식힘
      return ok;
    }
    if (G.seen || !touch) return false;
    G.seen = true;
    K.edges++;
    if (!(G.t <= SECRET.gyeoksal.press)) return void K.late++, false;
    if (!(me.stickY > Math.abs(me.stickX))) return void K.notFwd++, false;
    if (!(foeRecentTipSp(this.sense, realS(0.6)) >= 3.5)) return void K.slow++, false; // secret.js RECENT(실제 0.6 s) · 3.5 m/s — 사람과 같은 수
    if ((this.gkWoundAge ?? Infinity) < realS(0.6)) return void K.hurt++, false;
    const stance = this.secret.cond.stances[this.defLine];
    if (!stance) return void K.noStance++, false;
    K.pend++;
    G.pend = { stance, line: this.defLine };
    return false;
  }

  defend(dt, s, d, th) {
    const L = this.level;
    this.timer -= dt;
    if (this.cnDive && cnDiveTick(this, dt)) return; // 偏閃奏進 (11/15 — ai_plan_cn.js): 꺾는 시간이 지나면 곧장 뛰어들어 벰
    if (!this.drillOut && this.timer < DEF_SEIZE && this.seize(s, d, dt)) return;
    if (this.icpPre && th) {
      // 막기 2.0 미리 줄 닫기 (11/17): 휘두름이 보임 — 막기 시간을 새로 · 이 위협은 이미 받음(반응 굴림 없이 보통 가로막기로)
      this.icpPre = false;
      this.timer = DEF_T;
      this.threatSeen = th.id;
      (this.stats.icp ??= icpStats()).antTh++;
      if (this.glCover) {
        // ③ 자세 → 칼길 (11/17): 읽은 줄이 맞았나 (재기 — 내 눈의 위협 줄) · 여기부터 가로막기가 실제 칼 길로 고쳐 겨눔
        const G = (this.stats.gl ??= glStats());
        G.th++;
        if (th.line === this.glCover) G.hit++;
        this.glCover = null;
      }
    }
    if (th && th.id !== this.threatSeen && !this.icpPre && this.respond(th, d)) return void (this.stats.icp ??= icpStats()).swRe++; // 막기 2.0 새 휘두름 (11/17): 막는 중 새 번호면 다시 정함
    // 막기 2.0 가로막기 (11/17 — ai_intercept.js icpAim · 굴려 나온 막기만): 위협이 보이는 스텝마다 늦게 본 상대 칼 길을 내 칼이 몸 앞에서 가로지르는 손 자리로 다시 겨눔 (막기 줄 defLine 도 그 자리 줄로)
    if (this.icp && !this.defVoid && th && this.me.armed) icpAim(this, s, th);
    if (this.icpPre) this.glCover ? this.glCoverAim() : anticAim(this, s); // 막기 2.0 미리 줄 닫기 (11/17): 휘두름 전 — 늦게 본 상대 칼에서 내다본 길로 다시 겨눔 · ③ 자세로 읽은 줄은 그 줄 그대로
    const p = (this.icp && !this.defVoid && this.icpPad) || this.school.parry[this.defLine] || this.school.pose.point;
    this.hand.set(p[0], p[1]);
    this.handSpeed = this.defVoid ? L.parrySpeed * 0.6 : L.parrySpeed;
    this.checkBind();
    if (this.icpPre) {
      // 휘두름이 안 옴: 막기 시간이 다 되면 간 보기로 (되받기 굴림 없음 — 받은 칼이 없다)
      if (this.timer <= 0) {
        this.icpPre = false;
        this.icp = false;
        this.icpPad = null;
        this.icpFree = false;
        this.mode = 'watch';
        this.guardTimer = 0;
        (this.stats.icp ??= icpStats()).antEnd++;
        if (this.glCover) (this.stats.gl ??= glStats()).end++, (this.glCover = null);
      }
      return;
    }
    if (this.drillOut) {
      // 시험: 헛스윙 연습 동안은 받기만 (whiff_drill.js) — 막기 연환·버릇·되받기 없이, 칼이 지나가면 물러난다 (드릴 거리에서 곧 간 보기로)
      if ((this.noThreat > QUIET_T && Math.hypot(s.hvx, s.hvy) < 2.5 && this.timer < DEF_MIN) || this.timer <= 0) this.startWithdraw(0.6);
      return;
    }
    // 막기 연환 비기 (10/11 — schools.js *_SECRET_PARRY): 정한 자리로 받아 낸 막기 → 독일은 맞붙은 그 순간, 중국은 칼이 갈라진 순간 곧장. 버릇(bindDef)·흐름 되받기보다 먼저
    if (this.secret?.when === 'parry' && !this.defVoid && this.parryCombo(d, dt)) return;
    const pcWait = !!this.pcPend || !!this.gk?.pend; // 격살 기다림도 막기 연환처럼 버릇 · 흐름 되받기를 걸지 않음 // 기다리는 동안(중국 갈라짐 · 독일 붙음 이어짐)은 맞닿음에 거는 버릇·흐름 되받기를 걸지 않는다 (막기 연환이 그 자리를 맡음)
    // 패시브 bindDef (이번 막기의 처음 맞닿음에 한 번): 받은 칼로 곧장 (返し·cavazione)
    if (!pcWait && this.passives.length && !this.defBindSeen && this.passiveBindDef(s, d)) return;
    if (this.natHoldDef(dt)) return; // 자연 바인드 실험 ②: 칼이 맞붙어 있는 동안은 막는 자리를 지키며 민다 (BIND.holdMax 까지)
    // 공격이 지나갔다(칼끝이 더는 오지 않고 손이 멈췄다) → 상대가 다시 자세를 잡기 전에 되받아 친다 (Nach)
    const swingOver = this.noThreat > QUIET_T && Math.hypot(s.hvx, s.hvy) < 2.5;
    if ((swingOver && this.timer < DEF_MIN) || this.timer <= 0) {
      if (this.digDef && this.digGo(s, d)) return; // 파고들기 (11/14): 칼로 받으며 들어간 막기 → 곧장 다시 들어감
      this.digDef = false;
      const riposte = d < this.M.reach + 0.25 && d > this.M.clinch + 0.1 && this.foe.alive && Math.random() < L.followUp;
      if (!(riposte && this.startAttack(this.pickTech(s, 'recover'), 'riposte', { noFeint: true }))) this.startWithdraw(0.6);
    }
  }

  /** 막기 연환 셈을 새 막기로 (막기에 들어갈 때 — respond·패시브 parry): 이 막기 동안의 내 상처 바탕 · 처음 맞닿음 봄 · 갈라짐 기다림 */
  parryComboReset() {
    this.pcW0 = this.me.wounds?.length ?? 0;
    this.pcDone = false;
    this.pcPend = null;
    this.gk = null; // 동방 격살 시도 (11/14 — respond 가 막기로 정한 뒤 다시 정함)
  }

  /**
   * 막기 연환 (10/11 — schools.js *_SECRET_PARRY, 플레이어 창 secret.js PlayerSecretWatch.parryTick 과 같은 조건): 이 막기에서 칼끼리 처음 맞닿은 스텝에 한 번 —
   *  그 사이 내 몸 상처 없음(막기 성공 · stats.parryOk) → 막은 줄(defLine)이 유파가 정한 자리이고 손이 그 자리 패드 0.15 안(secret.js parrySlotOf · stats.parrySlot) → 기다림(pcPend):
   *   독일(window 'bind'): 칼이 맞붙은 채 cond.min 초(SECRET.deBindMin)가 이어지면 그 순간 곧장 (떨어지면 없던 일) ·
   *   중국(window 'apart'): 칼이 갈라지는 스텝에 곧장. 기다리는 동안 상처면 없던 일. 냈으면 true. 굴림 없음
   */
  parryCombo(d, dt) {
    const S = this.secret;
    const me = this.me;
    const touch = bindTouch(me, this.foe); // 자연 바인드 실험이면 넓은 맞부딪힘(2안)도 붙음으로 센다
    const hurt = (me.wounds?.length ?? 0) > this.pcW0;
    const P = this.pcPend;
    if (P) {
      if (hurt) this.pcPend = null;
      else if (S.cond.window === 'apart') {
        if (touch) {
          P.t += dt;
          return false;
        }
        this.pcPend = null;
        (this.stats.pcBinds ??= []).push(P.t); // 맞닿은 때부터 갈라질 때까지 (재기)
        return this.parryComboGo(S, P.slot, d, 0);
      } else if (!touch) {
        this.pcPend = null;
        (this.stats.pcBinds ??= []).push(P.t); // deBindMin 전에 떨어진 붙음의 길이 (재기)
      } else if ((P.t += dt) >= secretVal(S.cond.min)) {
        this.pcPend = null;
        return this.parryComboGo(S, P.slot, d, 0); // AI 는 창이 열린 순간 곧장 — 붙은 채 더 버티는 몫(어드밴티지)은 0
      }
      return false;
    }
    if (this.pcDone || !touch) return false;
    this.pcDone = true;
    if (hurt) return false;
    this.stats.parryOk = (this.stats.parryOk ?? 0) + 1;
    const slot = parrySlotOf(S, this.defLine, [me.handOffset.x, me.handOffset.y], this.school.parry);
    if (!slot) return false;
    this.stats.parrySlot = (this.stats.parrySlot ?? 0) + 1;
    this.pcPend = { slot, t: 0 };
    return false;
  }

  /** 막기 연환을 낸다 — 거리는 흐름 되받기(flowRiposte)와 같은 창. 창(기회) 수 stats.parryWin · held = 창이 열린 뒤 붙어 있던 시간 (독일 어드밴티지 — secret.js bindGain) */
  parryComboGo(S, slot, d, held) {
    this.stats.parryWin = (this.stats.parryWin ?? 0) + 1;
    if (!this.foe.alive || d > this.M.reach + 0.25 || d < this.M.clinch + 0.1) return false;
    return this.secretGo(S, { slot, held });
  }

  /** 맞받아 벨 거리: 간격 끝 + 0.3 m 안이고 붙은 거리(clinch + 0.1)보다 멀다 */
  counterRange(d) {
    return d < this.M.reach + 0.3 && d > this.M.clinch + 0.1;
  }

  /** 맞받아 베기에 쓸 기술: 들어오는 줄에 맞서 가운데를 차지하며 베는 기술 (지금 손에서 가까운 것). list = 패시브가 준 목록(이 꾸러미에 없는 이름은 건너뜀) */
  counterTech(th, list) {
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    const C = this.school.counter;
    const names = list || C[th.line] || C.default;
    let best = null;
    let bestD = 1e9;
    for (const n of names) {
      const t = this.techNow(this.school.techByName[n]); // 식는 특수 공격 (10/29 19:4x)
      if (!t) continue;
      const cd = padDist(hand, t.from);
      if (cd < bestD) {
        bestD = cd;
        best = t;
      }
    }
    // 막기 2.0 덮는 맞받기 (11/17 — ai_intercept.js coverTech · Versetzen): 띠 기울기만큼 굴려 나오면 그 칼 길이 상대 칼 길을 내 몸 앞에서 가로지르는 칼을 먼저 (없으면 아래 그대로)
    if (!list) {
      const cv = coverTech(this, th, hand);
      if (cv) {
        if (cv === (bestD < 0.3 ? best : null)) this.stats.icp.cvSame++;
        return cv;
      }
    }
    // 준비 자세가 너무 멀면 제때 못 친다 → 그냥 막는다
    return bestD < 0.3 ? best : null;
  }

  /**
   * ① 둥근 칼 읽기 (11/15 사장님 '둥근 칼 읽기 모든 유파에 넣어' — config AI_ARC · 기록 docs/strike/ai_arc_2026-11-15.md): 곧은 줄 눈이 못 잡은 칼만 —
   *  늦게 본 칼끝 · 타격점 빠르기로 칼의 순간 회전(축 ω = (칼끝 − 타격점) × 빠르기 차 ÷ 길이² · 중심 = 타격점 + ω × 타격점 빠르기 ÷ |ω|² · 축 방향 흐름)을 셈해
   *  물리 한 스텝(PHYSICS.timestep 1/120 s)마다 horizon 까지 칼끝 · 타격점을 돌려 보고 몸통 원통(곧은 줄 눈과 같은 0.55 m · 높이 −1.3 ~ 0.75)에 처음 든 자리 · 아니면 null.
   *  문턱은 모두 곧은 줄 눈 것 그대로: 칼끝 3.5 m/s · 찌르기(칼날 쪽으로 곧게 — along > 0.75)는 곧은 줄 눈 몫. 새 객체는 처음 한 번(this.arcH) · 삼각함수는 두 번(각 칸은 덧셈 정리)
   */
  arcHit(s, c) {
    const sp = Math.hypot(s.tvx, s.tvy, s.tvz);
    if (sp < 3.5) return null;
    const ex = s.tx - s.mx, ey = s.ty - s.my, ez = s.tz - s.mz;
    const e2 = ex * ex + ey * ey + ez * ez;
    if (e2 < 1e-6 || (ex * s.tvx + ey * s.tvy + ez * s.tvz) / (Math.sqrt(e2) * sp) > 0.75) return null; // 찌르기 — 곧은 줄 눈 몫 (threat 의 찌르기 가름 0.75 그대로)
    const dvx = s.tvx - s.mvx, dvy = s.tvy - s.mvy, dvz = s.tvz - s.mvz;
    const wx = (ey * dvz - ez * dvy) / e2, wy = (ez * dvx - ex * dvz) / e2, wz = (ex * dvy - ey * dvx) / e2; // ω = e × Δv / |e|²
    const w2 = wx * wx + wy * wy + wz * wz;
    if (w2 < 1e-9) return null; // 돌지 않는 칼 (셈 지킴 — 값 아님)
    const wn = Math.sqrt(w2);
    const ax = wx / wn, ay = wy / wn, az = wz / wn;
    const ox = s.mx + (wy * s.mvz - wz * s.mvy) / w2, oy = s.my + (wz * s.mvx - wx * s.mvz) / w2, oz = s.mz + (wx * s.mvy - wy * s.mvx) / w2; // 순간 중심
    const drift = s.mvx * ax + s.mvy * ay + s.mvz * az; // 축 방향 흐름
    const dt = PHYSICS.timestep;
    const n = Math.max(1, Math.round(AI_ARC.horizon / dt));
    const c1 = Math.cos(wn * dt), s1 = Math.sin(wn * dt);
    let cs = 1, sn = 0;
    for (let k = 1; k <= n; k++) {
      const cn = cs * c1 - sn * s1;
      sn = sn * c1 + cs * s1;
      cs = cn;
      const t = k * dt;
      for (let p = 0; p < 2; p++) {
        const qx = (p ? s.mx : s.tx) - ox, qy = (p ? s.my : s.ty) - oy, qz = (p ? s.mz : s.tz) - oz;
        const qa = (qx * ax + qy * ay + qz * az) * (1 - cs) + drift * t;
        const hx = ox + qx * cs + (ay * qz - az * qy) * sn + ax * qa - c.x;
        const hz = oz + qz * cs + (ax * qy - ay * qx) * sn + az * qa - c.z;
        if (hx * hx + hz * hz > 0.3025) continue; // 0.55² — 곧은 줄 눈과 같은 원통
        const hy = oy + qy * cs + (az * qx - ax * qz) * sn + ay * qa - c.y;
        if (hy < -1.3 || hy > 0.75) continue;
        const H = (this.arcH ??= { tc: 0, hx: 0, hy: 0, hz: 0, vx: 0, vy: 0, vz: 0, sp: 0 });
        H.tc = t;
        H.hx = hx;
        H.hy = hy;
        H.hz = hz;
        H.vx = s.tvx;
        H.vy = s.tvy;
        H.vz = s.tvz;
        H.sp = sp;
        this.stats.arcSeen = (this.stats.arcSeen ?? 0) + 1;
        return H;
      }
    }
    return null;
  }

  /** ① 칼끝 틈 건너기 — 참으면 true (셈은 아래 arcGapHold · 시험이 부름) */
  gapHold() {
    return arcGapHold(this);
  }

  // ───────────────────────── 위험 읽기 ─────────────────────────
  /**
   * 상대 칼끝·타격점이 지금 속도 그대로 0.45초 안에 내 몸(가슴 축 주위 0.55m 원통)에 닿는가.
   * 닿으면 { id, line(내 몸 어디로 오나), thrust }
   */
  threat(s, c, r, d) {
    if (d > this.foeReach + 0.9) return null;
    let hit = null;
    for (let k = 0; k < 2; k++) {
      const px = k ? s.mx : s.tx;
      const py = k ? s.my : s.ty;
      const pz = k ? s.mz : s.tz;
      const vx = k ? s.mvx : s.tvx;
      const vy = k ? s.mvy : s.tvy;
      const vz = k ? s.mvz : s.tvz;
      const sp = Math.hypot(vx, vy, vz);
      if (sp < 3.5) continue;
      const rx = px - c.x;
      const ry = py - c.y;
      const rz = pz - c.z;
      const vh2 = vx * vx + vz * vz;
      const tc = clamp(vh2 > 1e-3 ? -(rx * vx + rz * vz) / vh2 : 0, 0, 0.45);
      const hx = rx + vx * tc;
      const hy = ry + vy * tc;
      const hz = rz + vz * tc;
      if (Math.hypot(hx, hz) > 0.55 || hy < -1.3 || hy > 0.75) continue;
      if (!hit || tc < hit.tc) hit = { tc, hx, hy, hz, vx, vy, vz, sp };
    }
    if (!hit) hit = this.arcHit(s, c); // ① 둥근 칼 읽기 (11/15 — 곧은 줄이 못 잡을 때만 · 같은 늦게 본 모습)
    if (!hit && d < this.foeReach + 0.3) hit = thrustTell(s, c); // 찌르기 낌새 (11/15 시제품 — 칼이 칼날 줄로 나오기 시작함 · 같은 늦게 본 모습 · 상대 칼끝 어림 + 0.3 안)
    if (!hit) return null;
    if (this.noThreat > NEW_THREAT_T) {
      this.threatId++; // 잠깐 조용했다가 다시 오면 새 공격
      swingMark(this, s); // 막기 2.0 새 휘두름 (11/17): 이 휘두름의 방향
    } else if (swingTurn(this, s)) this.threatId++; // 막기 2.0 새 휘두름 (11/17 — ai_intercept.js swingTurn): 칼 가는 방향이 꺾이면 띠 기울기만큼 새 휘두름 = 새 번호
    const lat = hit.hx * r.x + hit.hz * r.z; // + = 내 오른쪽
    // 찌르기: 칼끝이 칼날 방향으로 곧게 움직인다
    const bx = s.tx - s.mx;
    const by = s.ty - s.my;
    const bz = s.tz - s.mz;
    const along = (bx * hit.vx + by * hit.vy + bz * hit.vz) / ((Math.hypot(bx, by, bz) || 1) * hit.sp);
    const thrust = !!hit.tell || along > 0.75;
    if (hit.tell) this.stats.tell = (this.stats.tell ?? 0) + 1; // 재기: 낌새로 본 스텝
    let line;
    if (thrust) line = 'thrust';
    else {
      // 베기가 어느 쪽에서 올지는 칼끝을 내다보는 것보다 "어디서 칼을 들었었나"(준비 자세)가 더 확실하다.
      //  상대가 칼을 자기 오른쪽 위에 들었다가 휘두르면 내 왼쪽 위로 온다
      const ch = this.sense.seen(this.level.reaction + 0.15);
      if (ch.hy > 0.15) line = ch.hx > 0.15 ? 'highL' : ch.hx < -0.15 ? 'highR' : 'highC';
      else if (ch.hy < -0.2) line = ch.hx >= 0 ? 'lowL' : 'lowR';
      else if (hit.hy > -0.1) line = lat > 0.12 ? 'highR' : lat < -0.12 ? 'highL' : 'highC';
      else line = lat >= 0 ? 'lowR' : 'lowL';
    }
    return { id: this.threatId, line, thrust, tc: hit.tc }; // tc = 늦게 본 모습에서 칼끝이 가장 가까워지는 데 남은 초 (11/19 — 독일 띠 높음 읽고 박차기 ai_plan_de.js deBackRead 가 읽음 · 읽기만)
  }

  /**
   * 치려는 낌새: 간격 가까이에서 손을 빠르게 들어 올리거나(준비), 칼을 든 채 빠르게 다가온다.
   * 먼저 읽은 검객은 그 순간을 친다(Vor: 칼을 드는 순간은 빈틈) — 아니면 한 걸음 물러나 헛치게 한다.
   */
  preThreat(s, d, dt) {
    const L = this.level;
    const closing = Math.max(0, this.foeClosing);
    const raising = (s.hvy > 1.6 && s.hy > 0.05) || okoriCue(this, s); // 칼을 들어 올린다 (준비) · 오코리 (11/17): 보이는 몸 시작(띠 문턱 · 기울기) · 어느 쪽으로든 느린 감기 (사람 몸도 — 늦게 본 손)
    const charging = closing > 0.9; // 달려든다
    const near = d < this.foeReach + closing * 0.4 + 0.3;
    if (!near || (!raising && !charging)) {
      this.preOff += dt;
      if (this.preOff > EV_REARM) this.preArmed = true;
      return false;
    }
    this.preOff = 0;
    if (!this.preArmed) return false;
    this.preArmed = false; // 한 번 몰아칠 때 한 번만 판단한다
    // 달려드는 것은 누구나 알아본다. 제자리에서 칼을 드는 낌새는 숙련될수록 잘 읽는다
    if (Math.random() > (charging ? Math.max(0.9, L.guardChance) : L.guardChance)) return false;
    if (this.planJp && jpGnsVoid(this)) return this.stats.voids++, true; // 일본 고노센 (11/19): 칼집에 든 준비 — 맞받아 치기 · 줄 닫기는 뽑기부터(0.6 s · 준비만 풀림) → 물러나 헛치게 (준비 유지)
    // 패시브 foeRaise·foeCharge (이 낌새에 한 번 — preArmed 걸쇠): 치기 가지를 늘 고른다(prefer 는 기술 고르기 곱). 없으면 난수 없이 아래 그대로
    const P = this.passives.length ? this.passiveFor(charging ? 'foeCharge' : 'foeRaise') : null;
    if (P && (charging || d < this.M.reach + 0.3) && this.passiveRoll(P) && this.passiveGo(P, s, charging ? 'stop' : 'windup')) {
      this.stats.preempts++;
      return true;
    }
    // 달려드는 상대: 성격에 따라 들어오는 순간을 맞받아 베거나(Vor), 한 걸음 물러나 헛치게 한 뒤 친다(Nach).
    //  (물리로 재 보면 둘이 비슷하다: 맞받으면 서로 베일 때가 많고, 물러나면 첫 칼은 피하지만 붙은 싸움이 된다)
    // 제자리에서 칼을 드는 상대는 한 걸음 물러나 헛치게 하거나, 드는 순간을 먼저 친다
    // 계속 몰아치는 상대(foeAggro가 쌓여 있을수록)일수록 물러나기보다 맞받아치는 쪽으로 기운다 —
    //  성격은 그대로 두되, 지금 상대가 얼마나 몰아치는지를 보고 판단을 조금 더 얹는다
    const brave = 1 - 0.8 * this.fear; // 겁먹으면 맞받아치지 않고 물러난다
    const stopBias = Math.max(this.pers.vor, this.foeAggro * 0.75) * brave;
    const ak = this.mind ? mindAnsK(this) : 1; // 유파 마음가짐 (11/18 — 선공): 받아 치는 몫 × answer (1 점 기다렸다 받아 침 · 5 점 덜)
    const strike = charging ? Math.random() < stopBias * ak : d < this.M.reach + 0.3 && Math.random() < (L.counter + 0.15) * brave * ak;
    if (strike) {
      const t = this.pickTech(s, charging ? 'stop' : 'windup');
      if (t && this.startAttack(t, charging ? 'stop' : 'windup', { noFeint: true, fastChamber: true })) {
        this.stats.preempts++;
        return true;
      }
    }
    if (this.me.armed && anticRoll(this)) return this.anticGo(s), true; // 막기 2.0 미리 줄 닫기 (11/17): 물러나기 대신 띠 기울기만큼 칼로 그 줄을 미리 닫음
    this.stats.voids++;
    this.startWithdraw(0.5);
    return true;
  }

  /**
   * 막기 2.0 미리 줄 닫기 — 걸어 들어옴 (11/17 · AI_INTERCEPT.antic · watch 의 preThreat 앞): 상대가 칼끝을 내 줄에 둔 채(foeClass online — 덮은 채) 상대 칼끝 어림 + 0.3 안으로
   *  걸어 들어오면(빈틈 읽기 '들어옴'과 같은 0.45 m/s · 덮지 않은 들어옴은 들어오는 순간을 침 — Vor) 들어옴 하나에 한 번 띠 기울기만큼 굴려 그 칼 길을 미리 닫음. 걸쇠 = preThreat 와 같은 EV_REARM
   */
  anticStep(s, d, dt) {
    const step = this.foeClosing > 0.45 && d < this.foeReach + 0.3 && s.state === 'stand' && s.armed && this.me.armed && this.foeClass(s).online;
    if (!step) {
      this.anOff = (this.anOff ?? 0) + dt;
      if (this.anOff > EV_REARM) this.anArmed = true;
      return false;
    }
    this.anOff = 0;
    if (this.anArmed === false) return false;
    this.anArmed = false;
    if (!anticRoll(this)) return false;
    msDebanaOpen(this); // 걸음에 치기 (11/17): 덮은 채 걸어 듦도 들어옴 하나 — 칼끝 + 0.3 안이면 줄 닫기 앞에 · 아직 멀면 들 때 굴림 (msDebanaTick)
    if (d < this.M.reach + 0.3 && msDebanaTry(this, s)) return true;
    this.anticGo(s);
    return true;
  }

  /** 막기 2.0 미리 줄 닫기 들어감: 막는 꼴(칼로 막기 · 가로막기)로 그 줄을 미리 — 휘두름이 보이면 보통 가로막기(defend 의 icpAim)로 이어짐 · 안 오면 막기 시간 뒤 간 보기로.
   *  line (③ 자세 → 칼길 11/17 — guardRead): 칼 길 내다보기 대신 읽은 자세의 기본 줄 막기 자리로 (휘두름 전까지 그 줄 그대로) */
  anticGo(s, line = null) {
    this.mode = 'defend';
    this.phase = 'guard';
    this.path.length = 0;
    this.stepT = 0;
    this.defBindSeen = false;
    this.parryComboReset();
    this.digDef = false;
    this.cnDive = null;
    this.defVoid = false;
    this.icp = true;
    this.icpPre = true;
    this.glCover = line;
    if (line) this.glCoverAim();
    else anticAim(this, s);
    this.timer = DEF_T;
    (this.stats.icp ??= icpStats()).ant++;
  }

  /** ③ 자세 → 칼길: 읽은 줄 막기 자리 그대로 (가로막기 패드 칸 없음 — 그 줄 막기 자리 · 유파 막기 몸꼴) */
  glCoverAim() {
    this.defLine = this.glCover;
    this.icpPad = null;
    this.icpFree = false;
  }

  // ───────────────────────── 유파 비기 (10/9 유파 설계 v3 — schools.js *_SECRET, config.js SECRET, docs/strike/school_secret_2026-10-09.md) ─────────────────────────
  //  유파 = 기질(temper + 버릇 passives) + 비기(secret) + 동작(공용 + 고유). 비기는 조건이 차면 그 유파의 대표 동작을 '완벽 실행'한다 — **굴림이 없다**.
  //  완벽 실행 = 실행만: 반응 지연 0(상대 사건을 지금 모습 sense.seen(0) 으로 본다 — secretScan) · 정확도 1(startStrike) · 손 속도 최대(빠른 준비 + SECRET.handSpeed) ·
  //   걸음 결심(actLocked — 비기 동안 막기로 거두지 않는다) · 서보 힘 창(베기 길 동안만 me.powerMul = SECRET.power). 맞고 안 맞고는 물리가 정한다.
  //  자리: 상대 사건(threat·foeRaise·foeCharge·foeRecover)은 update 의 secretScan(모드 분기 앞 = 패시브 자리들보다 먼저) · 내 베기 사건(combo·firstHit)은
  //   베기 길 끝(secretStrikeEnd)과 afterStrike(패시브 굴림 앞). 끝나면 경직(SECRET.stiff — 공격·응답 없음, 칼은 그 자리에 멈춤, 걸음 없음 — 10/10 20:5x).
  //  재기: stats.secrets[이름] = { fired 낸 수, landed 맞힌 수(그 비기의 칼 가운데 하나라도 맞힘), E 맞힌 비기의 칼끝 추정 에너지 합 ½·m·v²(J), Emax }

  /** 칸 값: 문자열이면 SECRET 의 열쇠 (schools.js 는 수를 갖지 않는다) */
  secretVal(v) {
    return secretVal(v);
  }

  /** 비기 재기 칸 */
  secretStat(S) {
    const T = (this.stats.secrets ??= {});
    return (T[S.name] ??= { fired: 0, landed: 0, E: 0, Emax: 0 });
  }

  /** 상대 사건을 지금 모습으로 본다 (반응 지연 0). 사건 한 번에 한 번 — 조건이 안 찼으면 사건이 이어지는 동안 다시 본다. 냈으면 true */
  secretScan(dt, c, r) {
    const S = this.secret;
    const W = [].concat(S.when);
    const foeEv = W.includes('threat') || W.includes('foeRecover') || W.includes('foeRaise') || W.includes('foeCharge') || W.includes('inside'); // inside: 이베리아 호 안쪽 (10/10 04:4x)
    if (!foeEv) return false;
    const E = this.secretEv;
    const lag = this.secretLag(); // 공정함 (3 단계 11/14): 비기 조건을 알아채는 눈에 반응 시간 — 실행은 그대로 완벽 (옛 판 0)
    const s0 = this.secretSeen(); // 손 · 칼 · 자세는 늦게 · 몸 자리는 간 보기 거리 셈처럼 앞질러 봄
    const dx = s0.cx - c.x;
    const dz = s0.cz - c.z;
    const d0 = Math.max(0.01, Math.hypot(dx, dz));
    const { on, ctx } = secretEvent(S, this.sense, this.foe, s0, c, r, d0, this.foeReach, this.me, { lag, reach: this.M.reach, dt, st: E }); // 사건 판정은 플레이어 창과 같은 함수 (secret.js) · ex: 이베리아 호 안쪽 · 길목 (준비) · 일본 들어옴 (10/25 — SECRET.gnsEnterAI 일 때만 · 10/25 22:3x 들어옴 창 gnsWalkIn 0 기본이면 안 봄)
    if (!on) {
      E.off += dt;
      if (E.off > EV_REARM) E.armed = true;
      return false;
    }
    E.off = 0;
    if (!E.armed || !this.secretFree() || !this.foe.alive || s0.state !== 'stand' || !this.me.armed) return false;
    if (!this.secretCond(S, ctx, d0)) return false;
    if (!this.secretGo(S, { th: ctx, s: s0, d: d0 })) return false;
    E.armed = false;
    return true;
  }

  /** 상대 칼끝 추정 에너지 ½·m·v² 의 최고 (지금부터 span 초 앞까지, 지금 모습 — 반응 지연 0) */
  foeRecentTipE(span) {
    return foeRecentTipE(this.sense, this.foe, span);
  }

  /** 비기 조건을 알아채는 눈의 늦음 (3 단계 11/14 공정함 — AI_PLAN.read.fair: 숙련도 반응 시간 · 5 = 0.1 s · 6 = 0.05 s) · 옛 판 0 (완벽한 눈) */
  secretLag() {
    return this.level.reaction;
  }

  /**
   * 비기 조건을 보는 눈의 모습 (3 단계 공정함): 반응 시간만큼 늦게 본 모습 — 몸 자리(가슴 cx · cz)만은 간 보기 거리 셈(update — 본 자리 + 골반 속도 × 반응 시간 × predict ·
   *  쫓을 땐 1)과 같은 꼴로 앞질러 봄(걸어오는 사람이 지금 어디쯤인지는 사람도 내다봄). 손 · 칼 · 자세 · 상태는 늦은 그대로. 옛 판(늦음 0)은 지금 모습 그대로.
   *  AI 하나에 덧칸 하나를 다시 씀 (새 객체 없음 — 이 스텝 안에서만 읽음)
   */
  secretSeen() {
    const lag = this.secretLag();
    const s = this.sense.seen(lag);
    if (!(lag > 0)) return s;
    const a = lag * (this.chasing ? 1 : this.level.predict);
    const o = Object.assign((this.secretSnap ??= {}), s);
    o.cx = s.cx + s.vx * a;
    o.cz = s.cz + s.vz * a;
    return o;
  }

  /** 리솔루토 맞춤 걸음을 본 걸음으로 읽나 — 플랜 몸(1 단계)은 늘 · 플랜 없는 몸은 공정함 스위치가 켜졌을 때 (3 단계 셋 합침 감독 11/14 결정 — 공정함 ①) */
  risoSeen() {
    return true;
  }

  /** 상대가 휘두르는 중인가 — 늦게 본 손 빠르기 (3 단계 공정함 — 박자 찌르기 셈 · 위협 · 헛친 뒤와 같은 3.5 패드 m/s) */
  seenSwing() {
    const s = this.sense.seen(this.level.reaction);
    return Math.hypot(s.hvx, s.hvy) > 3.5;
  }

  /** 비기를 낼 수 있는 꼴: 간 보기·물러남·막기, 또는 공격 준비·다가가기(패시브 걸쇠가 아닐 때) */
  secretFree() {
    const m = this.mode;
    if (m === 'watch' || m === 'withdraw' || m === 'defend') return true;
    if (m === 'attack' && this.phase === 'follow' && this.secret?.do?.flow && !this.passiveLocked) return true; // 이베리아 흐름 (10/11): 손은 끝 자세에 닿고 칼이 아직 지나가는 중 — 그 칼을 이어받는다
    return m === 'attack' && (this.phase === 'windup' || this.phase === 'approach') && !this.passiveLocked;
  }

  /** threat() 와 같은 셈을 지금 모습으로 (위협 번호는 건드리지 않는다): { line, thrust, sp, E(칼끝 추정 에너지 ½·m·v²), high(상대 손이 높음) } 또는 null */
  threatNow(s, c, r, d) {
    return threatNow(this.sense, this.foe, s, c, r, d, this.foeReach);
  }

  /** 비기 조건 (cond) — 굴림 없음 */
  secretCond(S, ctx, d) {
    return secretCond(S, ctx, d, { reach: this.M.reach, foeReach: this.foeReach, clinch: this.M.clinch, contact: this.M.contact, armed: !!this.iaiArm?.armed }); // 플레이어 창과 같은 함수 (secret.js) · armed: 발도 대기 (일본)
  }

  /**
   * 싱지르 무장 · 내기 (10/24 사장님 02:5x '싱지르 ai에게도 열어' — SECRET.aiOpenSchools 'iberian' · 숙련도 AI_PROFICIENCY.secretAt 이상 · TRADITIONS.iberian.secret 'spin'):
   *  무장은 사람과 같은 셈(secret.js IaiArm — 상대 가슴이 내 칼끝 거리 M.reach 밖에 SECRET.ibSpin.armTime 초 · 들어와도 armGrace 초 남음 · 무장 동안 상처 나면 풀림 hurtDisarm) —
   *  공격 · 막기 · 비기 중이면 풀림(사람의 '휘두르면 풀림'과 같은 몫 · 발도 대기 iaiArm 과 같은 칸). 무장된 채 상대 가슴이 칼끝 거리 + SECRET.ibSpin.aiFire 안에 들면
   *  (지금 모습 — 반응 지연 0, 다른 비기 secretScan 과 같은 '완벽 실행') 칼 든 쪽으로 한 바퀴. 굴림 없음. 간 보는 거리(holdDist)는 바꾸지 않는다 — 무장은 물러났을 때 · 판 시작처럼 저절로 밖에 선 때 켜진다
   */
  spinTick(dt, kneeling) {
    const me = this.me;
    const s0 = this.secretSeen(); // 공정함 (3 단계): 상대가 들어옴을 알아채는 눈에 반응 시간 — 몸 자리는 앞질러 봄 (옛 판 지금 모습)
    const c = me.bodies.chest.translation();
    const d0 = Math.hypot(s0.cx - c.x, s0.cz - c.z);
    const nw = me.wounds?.length ?? 0;
    const hurt = nw > this.spinW;
    this.spinW = nw;
    const busy = this.mode === 'attack' || this.mode === 'defend' || !!this.secretRun || this.drillOut || kneeling;
    this.spinArm.tick(dt, d0 > this.M.reach && !kneeling, busy || hurt || armHold(me)); // 판 시작 정지 동안 셈 0 (10/27 23:0x 사장님 '실제 공격이 가능해진 때부터')
    if (!this.spinArm.armed || busy || !this.secretFree() || !this.foe.alive || s0.state !== 'stand' || !me.armed || me.state !== 'stand') return false;
    // 11/11 비기 알티바슈 포르트 (사람과 같은 무장 · 같은 메기 · 같은 내려침): 무장된 채 상대 가슴이 칼끝 거리 + SECRET.altib.aiFire 안이면 메며 다가감(altibGo)
    if (d0 > this.M.reach + SECRET.altib.aiFire) return false;
    return this.altibGo();
  }

  /**
   * 비기 알티바슈 포르트를 연다 (11/11 사장님 '알티바슈 포르트를 고노센 급의 비기로' — SECRET.iberianSecret 'altib'): 정수리 가르기 길(이름 표 redondo — 'altib' 판엔 고르는 목록에서 뺀 길)로
   *  공격을 시작해 사람과 같은 메기(rdBegin — 어깨에 멤 · 메는 동안 기력 rdDrainCut)로 다가가고, 닿으면 비기 내려침(rdFire — rd.secret). 무장은 여기서 씀(사람 — 메기 시작에 씀).
   *  판당 쓸 수는 내려침이 나간 때 셈(사람과 같음). 기력 아낌(rdThrift)은 안 봄 — 비기는 기력을 다 쓰는 칼. 냈으면 true
   */
  altibGo() {
    const me = this.me;
    if (me.stamina.exhausted || (this.staminaRest) || secretSpent(me)) return false;
    if (!me.stamina.secretReady) return this.secretPoor();
    const t = this.school.techByName.redondo;
    if (!t || !this.startAttack(t, 'secret', { secret: true })) {
      this.stats.secretSkipped = (this.stats.secretSkipped ?? 0) + 1;
      return false;
    }
    if (this.phase !== 'rdWind' || !this.rd) {
      this.abortAttack();
      this.stats.secretSkipped = (this.stats.secretSkipped ?? 0) + 1;
      return false;
    }
    this.rd.secret = true;
    this.rd.s0 = me.stamina.value; // 멜 때 기력 (무게 보정 셈 — SECRET.altib.weightFix)
    this.rd.base = 0;
    this.spinArm.consume(); // 한 번 무장에 한 번
    (this.stats.altib ??= { begin: 0, fired: 0, k: [] }).begin++;
    return true;
  }

  /** 기력이 0 이하라 비기를 거절 (사장님 10/30 08:2x · 18:3x — SECRET.secretStamina · 사람 창과 같은 규칙): 재기 stats.secretPoor (0.3 s 안 다시 거절은 한 번) · false */
  secretPoor() {
    const t = this.me.stamina.time ?? 0;
    if (!(t - (this.poorAt ?? -9) <= 0.3)) this.stats.secretPoor = (this.stats.secretPoor ?? 0) + 1;
    this.poorAt = t;
    return false;
  }


  /**
   * 안다레 리솔루토 무장 · 창 · 내기 (11/14 사장님 '리솔루토도 쓰게해' — SECRET.aiOpenSchools 'italian' · 숙련도 AI_PROFICIENCY.secretAt 이상 · schools.js TRADITIONS.italian.aiSecret):
   *  셈은 사람과 같다(secret.js PlayerSecretWatch.risoTick — italian_risoluto.js RisolutoWatch: 칼끼리 붙음 · 둘 다 휘두르지 않음 · 상대 걸음에 맞춘 스틱(AI 스틱 = moveFeet 걸음 뜻) ·
   *   창은 칼 우위 동안만(italian_outbox.js itEdgeOk) · 런지 간격(lungeGapOk — 모자라면 창을 안 엶) · 창 SECRET.playerWindow · 기력 문턱 · 판당 쓸 수).
   *  무장(armed) = 칼 우위 · 칼끼리 가까움(bladesNear — 덮음 거리 risolutoCover) 또는 덮인 채 나아가는 중: 그동안 먼저 치지 않고(watch 걸쇠) 발은 상대 걸음을 맞받는다(moveFeet).
   *  창이 열리면 곧장(반응 지연 0 — 다른 비기와 같은 '완벽 실행') 사람과 같은 실행부(skill.secret — 런지 · 고노센 칼끝 × risolutoShare · 판정 risolutoHitMul · 굳음 risolutoStiff)로 낸다. 굴림 없음
   */
  risoTick(dt, kneeling) {
    const me = this.me;
    const R = this.riso;
    const W = R.W;
    W.foe = this.foe; // 2:2 겨눈 상대 바꿈도 (사람 setFoe 와 같음)
    if (this.secretRun || this.drillOut || kneeling || !me.alive || !me.armed || me.state !== 'stand' || !this.foe.alive || secretSpent(me)) {
      W.reset(); // 비기 · 굳음 동안 · 몸이 비기를 낼 수 없음 = 셈을 새로 (사람 risoTick busy · update 첫머리와 같음)
      R.win = 0;
      R.armed = false;
      return false;
    }
    if (R.win > 0) R.win -= dt; // 사람 창과 같은 차례: 창 시간을 먼저 줄이고 셈
    const edge = itEdgeOk(me);
    R.armed = edge && (W.on || bladesNear(me, this.foe));
    if (R.armed) R.st.armT += dt;
    const gapOk = lungeGapOk(me);
    const ctx = W.tick(dt, !(R.win > 0) && edge);
    if (ctx && !gapOk) R.st.gapBlocked++;
    else if (ctx) {
      if (!me.stamina.secretReady) return this.secretPoor(); // 기력이 0 이하 (사장님 10/30 08:2x — 사람 openWindow 거절과 같음)
      R.win = SECRET.playerWindow;
      R.st.wins++;
      R.ctx = ctx;
      if (SECRET.risoAiWait > 0) R.tgame = Math.random() < (this.planK ?? 1) * 1; // 11/16 3안: 이 창에서 박자 싸움을 할지 (띠 기울기 × risoAiGame — 창 하나에 한 번 굴림 · 끄면 굴림 없음)
    }
    if (!(R.win > 0) || !this.secretFree() || this.foe.state !== 'stand') return false;
    if (!(SECRET.risoAiWait > 0)) return this.risoGo(R.ctx);
    const cue = this.risoTiming(R);
    if (!cue || !this.risoGo(R.ctx)) return false;
    const C = (R.st.cue ??= {});
    C[cue] = (C[cue] ?? 0) + 1;
    return true;
  }

  /**
   * 리솔루토 박자 싸움 (사장님 11/16 3안 '길이 열리고 최소 0.2초 후에 발동 가능하도록 함(ai만) … 이탈리아는 리솔루토를 바로 내지 않고 타이밍 싸움을 할 수 있음' → "3안도 넣어." · SECRET.risoAiWait · 0 = 전 판):
   *  창이 열리고 risoAiWait 초 전에는 내지 않음 · 그 뒤 박자 싸움 몫(R.tgame — 띠 기울기 planK × risoAiGame 로 창 하나에 한 번 굴림)이면 상대가 박자를 낼 때 냄 —
   *  늦게 본 휘두름(seenSwing) · 늦게 본 칼 듦(손이 위로 · readTick 과 같은 꼴) · 늦게 본 걸어 들어옴(seenStep — 걸음 문턱) · 안 나오면 창이 끝나며 흘려보냄
   *  (risoAiMax > 0 이면 창이 열린 지 그 초가 되도록 열려 있을 때 그대로 냄 — 'late'). 나머지 몫은 risoAiWait 에 곧장.
   *  본 것만 읽음(공정함) → 낼 까닭('plain' 곧장 · 'swing' · 'raise' · 'step' · 'late') 또는 null(기다림) · 재기 R.st.cue
   */
  risoTiming(R) {
    const age = SECRET.playerWindow - R.win;
    if (age < SECRET.risoAiWait - 1e-9) return null;
    if (!R.tgame) return 'plain';
    const s = this.sense.seen(this.level.reaction);
    const cue = this.seenSwing() ? 'swing' : s.hvy > 1.6 && s.hy > 0.05 ? 'raise' : seenStep(this.foeClosing) === 'advance' ? 'step' : null;
    return cue ?? null;
  }

  /** 안다레 리솔루토를 낸다 — 검술 층 skill.secret (사람과 같은 실행부: 런지 · 상대 팔 늦춤 · 기력 · 굳음). 냈으면 true */
  risoGo(ctx) {
    const me = this.me;
    const S = this.secret;
    if (me.stamina.exhausted || (this.staminaRest) || secretSpent(me)) return false; // 판당 쓸 수 (10/29 19:5x)
    if (!me.stamina.secretReady) return this.secretPoor();
    if (!me.skill.secret({ S, ctx })) {
      this.stats.secretSkipped = (this.stats.secretSkipped ?? 0) + 1;
      return false;
    }
    const R = this.riso;
    R.win = 0; // 창 하나에 한 번
    R.armed = false;
    R.st.fired++;
    R.st.by[ctx?.path ?? '?'] = (R.st.by[ctx?.path ?? '?'] ?? 0) + 1;
    this.secretRun = { S, stage: 'riso', t: 0, landed: false, peakE: 0, tr: this.art.tradition };
    this.mode = 'secret';
    this.phase = 'ready';
    this.path.length = 0;
    this.stepT = 0;
    this.hand.set(me.handOffset.x, me.handOffset.y);
    this.secretStat(S).fired++;
    useSecret(me); // 판당 쓸 수 셈 (10/29 19:5x — 사람 창과 같은 칸 fighter.secretUsed)
    this.secretBursts = (this.secretBursts ?? 0) + 1; // 결정타 연출 (터뜨림 = 낸 순간)
    this.setTechCue(S.nameKo ?? S.name, 'secret');
    return true;
  }

  /**
   * 모르트슐라크 누르기 · 창 · 내기 (10/24 사장님 12:0x 'ai도 비기 쓰게 해' — SECRET.aiOpenSchools 'german' · 숙련도 AI_PROFICIENCY.secretAt 이상 · TRADITIONS.german.aiSecret):
   *  셈은 사람과 같다(secret.js pressStep — 밀치기 누르기 fighter.barge 'press' 가 끊기지 않고 SECRET.mordPress 초 → 창 SECRET.playerWindow 초 · 창을 열면 셈 0 · 비기 · 굳음 동안 셈 0).
   *  창이 열린 동안 낼 수 있는 꼴이고(secretFree — 다른 비기와 같음) 상대 머리가 칼자루 길에 닿으면(mordschlag.js mordHeadReach) 곧장(반응 지연 0 — 다른 비기와 같은 '완벽 실행') 사람과 같은 실행부로 낸다.
   *  창을 놓치면(머리가 안 닿음 · 낼 수 없는 꼴) 사람처럼 지나간다. 굴림 없음
   */
  mordTick(dt, kneeling) {
    const me = this.me;
    const P = this.press;
    const busy = !!this.secretRun || this.drillOut || kneeling;
    // 몸 붙이기 (mordPressGo): 붙은 거리(clinch — 보통은 물러나는 거리)에 들면 인물 밀치기 확률로 물러나는 대신 붙어 민다
    const inC = this.d < this.M.clinch;
    if (inC && !P.inClinch && !busy && (this.mode === 'watch' || this.mode === 'withdraw')) this.mordPressGo('clinch');
    P.inClinch = inC;
    // 'bind' (10/24 14:2x — SECRET.mordNear): 붙은 거리 안에서 칼끼리 맞닿은 순간(바인드 — 막고 버팀 · 칼 맞대고 버팀) 간 보기 · 물러남 · 막기 중이면 인물 밀치기 확률로 붙어 민다
    const touch = inC && !busy && bladesTouch(me, this.foe);
    if (touch && !P.touch && (this.mode === 'watch' || this.mode === 'withdraw' || this.mode === 'defend')) this.mordPressGo('bind');
    P.touch = touch;
    // 밀치기(닿는 거리 사건 굴림 — closeQuarters)로 민 때도 누르기가 이어지는 동안 먼저 치지 않는다 (몸이 붙으면 계속 민다 — watch 걸쇠)
    if (me.barge && !P.go && !busy) {
      P.go = true;
      P.goWhy = 'barge';
    }
    // 몸 붙이기 끝: 밀치기가 끝났거나(어떤 까닭이든 — 그 뒤는 인물 then 그대로) · 밀기 전에 간 보기를 벗어났거나(막기 · 물러남 · 공격) · 상대가 칠 거리 밖으로 갔으면
    if (P.go) {
      if (me.barge) P.goBarge = true;
      else if (P.goBarge || busy || this.mode !== 'watch' || !this.foe.alive || this.foe.state !== 'stand' || this.d >= (this.M.clinch)) P.go = P.goBarge = false; // 14:2x: 상대가 붙은 거리 밖으로 떨어지면 끝(쫓지 않음) · 12:0x 판은 칠 거리 밖까지
    }
    if (P.win > 0) P.win -= dt; // 사람 창(PlayerSecretWatch.update)과 같은 차례: 창 시간을 먼저 줄이고 셈
    if (pressStep(P, dt, me.barge?.phase === 'press', busy, P.win > 0, secretVal(this.secret.cond.press), me.barge?.phase === 'step' ? me.barge : null)) { // step: 다시 시작한 밀치기 첫 걸음 동안 너그러움 시계 멈춤 (사람과 같은 셈 · 10/27 23:0x)
      P.win = SECRET.playerWindow;
      P.wins++;
    }
    if (!(P.win > 0) || busy || !this.secretFree() || !this.foe.alive || this.foe.state !== 'stand' || !me.armed || me.state !== 'stand') return false;
    if (!mordHeadReach(me)) return false;
    return this.mordGo();
  }

  /**
   * 모르트슐라크 몸 붙이기 (10/24 — 'ai도 비기 쓰게 해'): 이 인물은 몸이 붙는 때가 없었다(아르토리아 60 판 — 누르기 0 · 가슴 사이 가장 가까이 0.89 m > CLOSE.reach 0.77 ·
   *  상대가 붙은 거리 M.clinch 1.2 안에 들면 물러남). 그래서 인물의 밀치기 확률(persona.close.rate — 아르토리아 0.25, 닿는 거리 사건과 같은 굴림)로 몸을 붙인다.
   *  14:2x 판(SECRET.mordNear 1 — 사장님 '경합하다가 자연스럽게 가까워졌을 때 전략적으로 밀기'): 'clinch' 상대가 붙은 거리에 든 순간(간 보기 · 물러남 — 물러나는 대신) ·
   *   'bind' 붙은 거리 안에서 칼끼리 맞닿은 순간(간 보기 · 물러남 · 막기 — mordTick) · 'after' 내 칼이 막혀 맞물린 채 붙은 거리 안에서 끝난 순간(afterStrike) — 상대가 붙은 거리 밖으로 떨어지면 끝.
   *  12:0x 판(mordNear 0): 'watch' 간 보기에서 칠 때를 본 순간(베는 대신 — 멀리서 걸어 들어감) · 'clinch'.
   *  붙이기 = 닿는 거리 밖이면 그만큼 걸어 들어가(moveFeet — 붙은 거리에서는 반 걸음 안팎) 밀치기(closeQuarters — 굴림 없이 closeWant) → 밀치는 동안 먼저 치지 않음(watch 걸쇠). 새 값 없음. 붙이기로 갔으면 true
   */
  mordPressGo(why) {
    const C = this.closeCfg(); // 인물 칸 · 독일 플랜 밀치기 (3 단계 11/14 — 칼 씨름 · 무너진 상대에게 다시 밀치기 → 모르트슐라크) · 옛 판은 인물 칸 그대로
    if (!C || !(C.rate > 0) || this.press.go || this.me.barge || this.me.stamina.exhausted || this.foe.state !== 'stand' || !this.me.armed) return false;
    if (!(Math.random() < C.rate)) return false;
    this.press.go = true;
    this.press.goWhy = why;
    this.press.goes = (this.press.goes ?? 0) + 1;
    const G = (this.stats.mordGo ??= {});
    G[why] = (G[why] ?? 0) + 1; // 재기: 붙이기로 간 사건별 수
    if (this.mode !== 'watch') {
      // 공격 끝(막힘 — afterStrike) · 물러남(붙은 거리)에서 간 보기로 돌아와 붙으러 간다
      this.mode = 'watch';
      this.phase = 'ready';
      this.path.length = 0;
      this.stepT = 0;
    }
    return true;
  }

  /** 몸 붙이기로 걸어 들어가는 중인가 (붙이러 간 뒤 아직 밀치기 전 — 걸어가며 치기 SECRET.mordWalkStrike 가 보는 때). 14:2x 판(mordNear 1)은 멀리서 걸어 들어가는 'watch' 만 —
   *  붙은 거리에서 붙는 반 걸음('clinch' · 'bind' · 'after')은 밀기의 일부(걸쇠). 12:0x 판은 밀치기 걸쇠 'barge' 밖 모두 */
  mordWalking() {
    const P = this.press;
    return !!P?.go && !P.goBarge && !this.me.barge && (P.goWhy === 'watch' || (!P.goWhy !== 'barge'));
  }

  /** 모르트슐라크를 낸다 — 검술 층 skill.secret (사람과 같은 실행부: 칼날 거꾸로 쥐기 · 운동학 길 · 기력 · 굳음). 냈으면 true */
  mordGo() {
    const me = this.me;
    const S = this.secret;
    if (me.stamina.exhausted || (this.staminaRest) || secretSpent(me)) return false; // 판당 쓸 수 (10/29 19:5x)
    if (!me.stamina.secretReady) return this.secretPoor(); // 기력이 0 이하 (사장님 10/30 08:2x '기력이 모자라면 못써' · 18:3x '0 이하' — 사람과 같은 규칙 · 판당 쓸 수 안 씀)
    if (!me.skill.secret({ S, ctx: { ev: 'press', held: this.press.pressHeld } })) {
      this.stats.secretSkipped = (this.stats.secretSkipped ?? 0) + 1;
      return false;
    }
    this.press.win = 0; // 창 하나에 한 번
    this.press.go = this.press.goBarge = false;
    this.secretRun = { S, stage: 'mord', t: 0, landed: false, peakE: 0, tr: this.art.tradition };
    this.mode = 'secret';
    this.phase = 'ready';
    this.path.length = 0;
    this.stepT = 0;
    this.hand.set(me.handOffset.x, me.handOffset.y);
    this.secretStat(S).fired++;
    useSecret(this.me); // 판당 쓸 수 셈 (10/29 19:5x — 사람 창과 같은 칸 fighter.secretUsed)
    this.secretBursts = (this.secretBursts ?? 0) + 1; // 결정타 연출 (터뜨림 = 낸 순간)
    this.setTechCue(S.nameKo ?? S.name, 'secret');
    return true;
  }

  /** 비기를 낸다 (조건은 이미 찼다). 냈으면 true — 기술이 꾸러미에 없거나 공격을 못 열면 false (아무것도 바꾸지 않는다) */
  secretGo(S, ctx = {}) {
    if (this.me.stamina.exhausted || (this.staminaRest && !ctx.gk) || secretSpent(this.me)) return false; // 판당 쓸 수 (10/29 19:5x) · 격살(ctx.gk — 11/14)은 사람과 같게 기력 0 이하만 막음(아래 secretReady) — AI 쉼 걸쇠(staminaRest)는 새 공격을 여는 몫이라 받아 낸 뒤 저절로 나가는 격살엔 안 걸림
    if (!this.me.stamina.secretReady) return this.secretPoor(); // 기력이 0 이하 (사장님 10/30 08:2x '기력이 모자라면 못써' · 18:3x '0 이하' — 사람과 같은 규칙 · 판당 쓸 수 안 씀)
    const D = S.do;
    const run = { S, stage: 'strike', t: 0, landed: false, peakE: 0, tr: this.art.tradition };
    const opt = { noFeint: true, fastChamber: true, noPending: true, secret: true };
    let ok = false;
    this.secretRun = run;
    if (D.break) {
      // 독일 Versetzen: 들어오는 줄을 깨는 비밀 베기 (찌르기는 상대 손 높이로 황소·쟁기를 가른다)
      const th = ctx.th;
      const key = th.line === 'thrust' ? (th.high ? 'thrustHigh' : 'thrust') : th.line;
      const C = this.school.counter;
      const t = this.passiveTech({ tech: D.break[key] ?? [] }) ?? this.passiveTech({ tech: C[th.line] || C.default });
      run.line = key;
      ok = !!t && this.startAttack(t, 'secret', opt);
    } else if (D.back) {
      // 일본 後の先 ①: 물러서며 칼을 오른 허리 뒤로 끌어 담는다 (공격은 ② 에서 연다)
      this.mode = 'secret';
      this.phase = 'ready';
      this.path.length = 0;
      this.stepT = 0;
      run.stage = 'back';
      // 10/10 순간 베기 (SECRET.instant): 물러남·담기·붙잡기 없이 곧장 — 이번 스텝 끝(combat.afterStep)에 내딛음·끝 자세·쓸린 자리 상처 (secret_instant.js)
      if (D.instant) {
        run.stage = 'instant';
        run.instant = true;
        run.t = 0;
        const end = D.tech.path[D.tech.path.length - 1];
        requestIai(this.me, SECRET.gnsEnterBlock ? { block: gnsBlockOf(ctx.th, this.me) } : undefined); // 10/10 발도: 대기 자세(왼 허리)에서 곧장 가로로 (secret_instant.js) · B(10/25 16:0x 켬): 천천히 걸어 든 들어옴 창 발도는 상대 칼에 막힐 수 있음 (사람과 같은 규칙)
        this.hand.set(end[0], end[1]);
        this.secretBursts = (this.secretBursts ?? 0) + 1; // 결정타 연출 (터뜨림 = 낸 순간)
      }
      ok = true;
    } else if (D.flow) {
      // 이베리아 멈추지 않는 흐름 (10/11 — schools.js IBERIAN_SECRET): 지금 손 자리·움직임(걸러진 손 목표 속도)을 이어받아 번갈아 올려베기 → 머리 위 돌려 큰 한 칼.
      //  수마다 flowInto(이음새 없이 — 앞 수 끝에서 곧장). 칼이 지나가던 공격(follow)을 이어받으면 그 칼의 맞힘·막힘을 여기서 센다(afterStrike 를 건너뜀)
      if (this.mode === 'attack' && this.phase === 'follow') this.secretTally();
      const v = this.me.skill.aimVel;
      run.queue = montanteFlowSeq([this.me.handOffset.x, this.me.handOffset.y], [v.x, v.y], D, this.me);
      ok = this.secretNext();
    } else if (D.path) {
      // 이베리아 휩쓸기 (10/10 02:5x): 사이드스텝 + 머리 위 큰 고리 + 사선 — 이번 스텝 끝부터 SECRET.iberianSweepTime 동안 (secret_instant.js, 발도와 같은 틀)
      this.mode = 'secret';
      this.phase = 'ready';
      this.path.length = 0;
      this.stepT = 0;
      run.stage = 'instant';
      run.instant = true;
      run.t = 0;
      requestSweep(this.me, { side: this.pers.circleDir });
      this.secretBursts = (this.secretBursts ?? 0) + 1;
      ok = true;
    } else if (D.combo) {
      // 막기 연환 (10/11): 막은 자리(ctx.slot)의 두 수를 이음새 고리 없이 곧장 (pre [] — 앞 수 끝에서 다음 수 준비 자세로 바로), 걸음 칸은 SECRET 열쇠를 읽는다
      const C = D.combo[ctx.slot];
      run.queue = (C?.seq ?? []).map((t) => ({ ...t, step: t.step ? { ...t.step, fwd: this.secretVal(t.step.fwd) * (t.step.back ? -1 : 1) } : undefined })); // back = 반걸음 물러남 (10/12 3 연격 마지막 수)
      run.slot = ctx.slot;
      if (S.cond?.window === 'bind') run.gain = bindGain(ctx.held ?? 0); // 독일: 붙어 있던 만큼 판정 배율·힘 창을 키움 (secret.js bindGain)
      if (D.fast && this.secretVal(D.fast) && run.queue.length) {
        // 중국 빠른 연환 (10/12 — SECRET.cnFast): 두 수를 운동학 팔·칼로 길을 따라 (secret_instant.js requestCombo — 플레이어와 같은 실행부). 결과는 순간 베기와 같은 칸(instant)
        this.mode = 'secret';
        this.phase = 'ready';
        this.path.length = 0;
        this.stepT = 0;
        run.stage = 'instant';
        run.instant = true;
        run.t = 0;
        const last = run.queue[run.queue.length - 1].path;
        run.end = last[last.length - 1];
        this.hand.set(run.end[0], run.end[1]);
        const moves = run.queue.splice(0);
        requestCombo(this.me, { moves, ...(D.power ? gyeoksalComboOpt(D, this.me, moves) : {}) }); // 격살(11/14 AI 도): 사람과 같은 판정 · 사냥 겹 빠르기 · 잔상 (skill.js gyeoksalComboOpt) — 막기 연환은 그대로
        this.secretBursts = (this.secretBursts ?? 0) + 1;
        ok = true;
      } else ok = this.secretNext();
    } else if (D.seq) {
      // 중국 連環三擊 (10/9 23:5x '보이는 삼연격'): 첫 칼이 맞은 뒤 큰 호의 세 수(腰擊 → 撩掠 → 坦腹刺)를 이음새 0 으로 — 수마다 반걸음 進步
      run.queue = D.seq.map((t) => ({ ...t, step: t.step ? { ...t.step, fwd: this.secretVal(t.step.fwd) } : undefined }));
      run.first = { tech: this.tech?.name, landed: this.hitLanded };
      ok = this.secretNext();
    } else if (D.next) {
      // 중국 連環三擊: 이미 닿은 첫 칼 뒤에 두 수 — 차례는 첫 수의 무리로
      const g = D.group?.[this.tech?.name] ?? 'default';
      run.queue = (D.next[g] ?? D.next.default).map((x) => x.slice());
      run.first = { tech: this.tech?.name, landed: this.hitLanded }; // 첫 칼(이미 닿음)은 비기 맞힘에 넣지 않는다 — 비기 몫은 잇는 두 수
      ok = this.secretNext();
    } else if (D.tech) {
      // 이탈리아 Passata in contratempo: 고유 passata sotto 길 + 걸음 덧씌움 (뒷발 지나 보내기)
      const base = this.school.techByName[D.tech];
      const st = D.step ? { ...D.step, fwd: this.secretVal(D.step.fwd), push: this.secretVal(D.step.push) } : null;
      ok = !!base && this.startAttack(st ? { ...base, step: st } : base, 'secret', opt);
    }
    if (!ok) {
      this.secretRun = null;
      this.stats.secretSkipped = (this.stats.secretSkipped ?? 0) + 1;
      return false;
    }
    this.me.stamina.secret(secretCostOf(S)); // 11/16 고노센 SECRET.gnsCost 50 (사람 skill.secret 과 같은 셈 — secret.js secretCostOf)
    this.secretStat(S).fired++;
    useSecret(this.me); // 판당 쓸 수 셈 (10/29 19:5x — 사람 창과 같은 칸 fighter.secretUsed)
    this.binds?.reset(); // 이베리아: 비기를 내면 맺힘 셈 0
    this.setTechCue(S.nameKo ?? S.name, 'secret');
    return true;
  }

  /** 내 칼끝 추정 에너지 ½·m·v² (J) — 독일 문턱과 같은 잣대 */
  secretOwnE() {
    const v = this.me.tipVel;
    return 0.5 * (this.me.swordProps?.m ?? 1.5) * (v.x * v.x + v.y * v.y + v.z * v.z);
  }

  /** 비기 베기 길 동안 (attack strike): 손 속도 배율 · 서보 힘 창 · 맞힘·칼끝 에너지 재기 */
  secretStrike(dt) {
    const run = this.secretRun;
    const D = run.S.do;
    run.t += dt;
    const done = (run.pathN ?? this.path.length) - this.path.length; // 지난 길 점 수 (이베리아 — 고리를 지난 뒤부터 힘)
    const powered = run.powerFrom == null || done >= run.powerFrom;
    // 손 속도·힘 배율은 비기마다(do.hand·do.loopHand·do.power — SECRET 열쇠, 없으면 공통 handSpeed·power). 이베리아는 고리 동안 loopHand, 내려치기에 hand·power
    this.handSpeed *= this.secretVal(powered ? D.hand ?? 'handSpeed' : D.loopHand ?? D.hand ?? 'handSpeed');
    this.me.powerMul = powered ? this.secretVal(D.power ?? 'power') * (run.gain ?? 1) : 1; // run.gain: 독일 막기 연환 붙은 시간 어드밴티지 (없으면 1 — 다른 비기는 전과 같음)
    this.me.secretHit = powered ? SECRET.hitMul * (run.gain ?? 1) : 1; // 결정타 판정 어드밴티지: 상처 에너지 배율 (combat.js) — 따라 지나감까지, 경직·끊김에서 1
    // 보조 힘·속도(do.strength — 사장님 '필요하다면 보조 속도와 힘 제공'): 그 베기 구간만 몸의 힘(me.strength)을 올린다 — 손목 힘·손목 빠르기 한계(√힘)·팔 힘이 함께 오른다
    if (D.strength) this.secretStrength(powered ? this.secretVal(D.strength) : 1);
    this.secretTrack();
  }

  /** 보조 힘: 몸의 힘을 난이도 값 × k 로 (k 1 = 되돌림). 비기가 끝나거나 끊기면 늘 1 로 */
  secretStrength(k) {
    this.me.strength = this.level.strength * k;
  }

  /** 비기 칼의 재기 (베기 길·따라 지나감 동안): 맞혔나 · 칼끝 추정 에너지 최고 */
  secretTrack() {
    const run = this.secretRun;
    run.peakE = Math.max(run.peakE, this.secretOwnE());
    if (this.hitLanded) run.landed = true;
  }

  /** 베기 길이 끝난 순간: 비기의 다음 수(連環·Duplieren)로 곧장, 또는 連環三擊 을 낸다. 맡았으면 true */
  secretStrikeEnd(d) {
    const run = this.secretRun;
    if (!run) return this.secretFirstHit(d, true);
    if (this.hitLanded) run.landed = true;
    // 이베리아 흐름 (10/11): 손 목표는 토막 끝에 닿았어도 실제 칼이 그 자리에 갈 때까지(flowGate, 최대 FLOW_GATE_MAX — 맞혔으면 곧장) 다음 토막을 열지 않는다 — 기다리는 동안 손은 끝 자리를 당긴다.
    //  v6 길목 지키기의 한 칼은 마지막 토막에도 문이 있다(칼끝이 반대쪽으로 건너갈 때까지 힘 창을 쥔 채 당김) — v5 의 마지막 토막은 문이 없어 전과 같다
    if (run.queue && this.tech?.gate) {
      run.gateT0 ??= this.sense.t;
      if (!flowGate(this.me, this.tech.gate) && !this.hitLanded && this.sense.t - run.gateT0 < FLOW_GATE_MAX) return true; // 이 토막이 맞혔으면 기다리지 않는다
      run.gateT0 = null;
    }
    if (run.queue?.length) {
      this.secretTally();
      return this.secretNext();
    }
    return this.secretBind(d, true);
  }

  /** 길 끝에서 곧장 이으면 afterStrike 를 건너뛰니 이 칼의 맞힘·막힘을 여기서 센다 (flowOn 과 같은 몫, 한 번만) */
  secretTally() {
    if (this.strikeTallied) return;
    this.strikeTallied = true;
    if (this.hitLanded) {
      this.stats.landed++;
      this.evLanded = true;
    } else if (this.bound) {
      this.foeParried++;
      this.evParried = true;
    }
  }

  /** 독일: 비기 칼이 맞물렸으면(막힘) 물러나지 않고 Duplieren 으로 곧장 (한 번) */
  secretBind(d, tally) {
    const run = this.secretRun;
    const B = run.S.do.bind;
    if (!B || run.bindDone || !this.bound || this.hitLanded || !this.foe.alive || d > this.M.reach + 0.1 || d < this.M.clinch - 0.5) return false;
    const t = this.school.techByName[B];
    if (!t) return false;
    run.bindDone = true;
    if (tally) this.secretTally();
    return this.flowInto(t, 'secret', this.chain + 1, { secret: true });
  }

  /** 連環三擊 의 다음 수: 차례 목록에서 손에서 가까운 기술로 멈추지 않고 흐른다 (flowInto — 이음새 지연 0) */
  secretNext() {
    const run = this.secretRun;
    while (run.queue.length) {
      const q = run.queue.shift();
      const t = Array.isArray(q) ? this.passiveTech({ tech: q }) : q; // 이름 목록이면 꾸러미의 것, 객체면 비기 길 그대로 (連環三擊 세 수)
      if (t && this.flowInto(t, 'secret', this.chain + 1, { secret: true })) return true;
    }
    return false;
  }

  /** 중국 firstHit: 들어가며 친 첫 칼(이어 치기·맞받기·되받기 아님)이 닿았다(맞힘 또는 맞물림) */
  secretFirstHit(d, tally) {
    const S = this.secret;
    if (S.when !== 'firstHit' || this.secretRun || this.chain !== 0 || !firstHitOk(S, this.restBefore, this.hitLanded, this.bound)) return false; // 맞았을 때만(cond.landed) · 그 앞에 내 공격 없이 chineseRest 초 이상 (secret.js — 플레이어 창과 같은 함수)
    const w = this.why;
    if (w === 'counter' || w === 'riposte' || w === 'follow' || w === 'flow' || w === 'secret' || this.passiveAtk) return false;
    if (!this.foe.alive || d > this.M.reach + 0.1 || d < this.M.clinch - 0.5) return false;
    if (tally) this.secretTally();
    return this.secretGo(S);
  }

  /** 이베리아 combo: 끊기지 않은 내 베기가 SECRET.comboN 번 (afterStrike 가 센 뒤) — 이어 치기 거리 안 */
  secretCombo(d) {
    const S = this.secret;
    if (S.when !== 'combo' || this.combo < SECRET.comboN || !this.foe.alive || d > this.M.reach + 0.1 || d < this.M.clinch - 0.5) return false;
    if (S.cond?.touch && !(this.hitLanded || this.bound)) return false; // cond.touch: 마지막 베기가 닿음(맞힘·맞물림) — 10/9 23:5x 발동 줄이기
    if (!this.secretGo(S)) return false;
    this.combo = 0;
    return true;
  }

  /** 비기 칼의 afterStrike: 남은 수가 있으면 잇고, 없으면 경직 */
  secretAfter(d) {
    const run = this.secretRun;
    if (this.hitLanded) run.landed = true;
    if (run.queue?.length && this.secretNext()) return;
    if (this.secretBind(d)) return;
    this.secretStiffen();
  }

  /**
   * 뒤 박차기 헛침 경직 (11/19 [사장님 결정] — burst_whiff.js · 굳음 시간은 몸 me.bwStiffT): 친 뒤(afterStrike) 이어 치기 · 물러남 없이 그 자리에서 굳음 —
   *  꼴은 간 보기(굳은 동안 update 꼴 분기 · respond · 공격 문이 모두 거름 · 칼은 검술 층 whiffDrag 끌려감 → 쉴 자세 · 걸음은 비틀 걸음만) · 풀리면 간 보기부터 그대로
   */
  bwStiffen() {
    this.mode = 'watch';
    this.phase = 'ready';
    this.path.length = 0;
    this.stepT = 0;
    this.guardTimer = 0;
    this.hand.set(this.me.handOffset.x, this.me.handOffset.y); // 굳은 자리 (풀리면 자세 박자가 새 목표를 줌)
    this.stats.bwStiff = (this.stats.bwStiff ?? 0) + 1; // 재기
  }

  /** 비기 직후 경직: 공격·응답 없음, 칼(손 목표)은 경직이 시작된 자리에 멈춤, 걸음 없음 (mode 'secret' stage 'stiff' — 사장님 10/10 20:5x '손 빠르기 줄이지 말고 잠깐 아예 못 움직이게': moveHand·moveFeet 가 막고 검술 층(skill.js update)이 걸러진 손 목표를 붙든다) */
  secretStiffen() {
    const run = this.secretRun;
    const st = this.secretStat(run.S);
    if (run.landed) {
      st.landed++;
      st.E += run.peakE;
      st.Emax = Math.max(st.Emax, run.peakE);
    }
    this.me.powerMul = 1;
    this.me.secretHit = 1;
    if (run.S.do.strength) this.secretStrength(1);
    this.mode = 'secret';
    this.phase = 'ready';
    this.path.length = 0;
    this.stepT = 0;
    run.stage = 'stiff';
    run.t = SECRET.stiff[run.tr] ?? realS(0.3);
    this.hand.set(this.me.handOffset.x, this.me.handOffset.y); // 경직이 시작된 자리 (끝나면 물러남이 새 목표를 준다)
  }

  /** mode 'secret': 일본 ① 물러서며 끌어 담기 → ② 공격 열기 · 경직 → 残心(일본, 맞혔으면) 또는 물러남 */
  secretUpdate(dt, s, d) {
    const run = this.secretRun;
    const L = this.level;
    if (!run) {
      this.mode = 'watch';
      return;
    }
    if (run.stage === 'mord' || run.stage === 'riso') { // riso = 안다레 리솔루토 (11/14 — 같은 꼴: 검술 층 런지 → 굳음 SECRET.risolutoStiff)
      // 싱지르 (10/24): 실행은 검술 층 skill.sec — 사람과 같은 길(iberian_spin.js 대본 → 따라 지나감 → 굳음 SECRET.stiff.iberian). 손 · 발은 쥐지 않고(moveHand · moveFeet) 끝나기를 기다린다
      //  모르트슐라크 (10/24): 같은 꼴 — 검술 층(mordschlag.js · 운동학 길 → 굳음 SECRET.stiff.german)이 손을 쥐고, 발은 누르기가 이어지면 그대로 민다(굳음 동안만 멈춤 — moveFeet)
      const sec = this.me.skill.sec;
      if (sec?.landed) run.landed = true;
      if (sec) return;
      if (run.landed) this.secretStat(run.S).landed++;
      this.secretRun = null;
      this.me.powerMul = 1;
      this.me.secretHit = 1;
      this.startWithdraw(0.6, this.school.withdraw.calm[0]); // 한 번 주고받았으니 다시 간을 본다 (다른 비기 굳음 끝과 같은 꼴)
      return;
    }
    if (run.stage === 'back') {
      const B = run.S.do.back;
      run.t += dt;
      this.hand.set(B.guard[0], B.guard[1]);
      this.handSpeed = L.parrySpeed * this.secretVal(run.S.do.hand ?? 'handSpeed');
      const g = this.me.gait;
      if (!run.stepAsked && run.t < 0.25 && g?.requestStep && g.active && this.me.state === 'stand') {
        if (g.requestStep({ kind: 'retreat', fwd: this.secretVal(B.fwd), side: 0, duration: 0.3 })) run.stepAsked = true;
      }
      const handIn = padDist([this.me.handOffset.x, this.me.handOffset.y], B.guard) < 0.06;
      const footDone = !g?.req || run.t > 0.6;
      if ((handIn && footDone && run.t > 0.15) || run.t > 0.8) {
        this.secretMen(); // 담았으면 곧장 친다 (11/19 — 10/9 터뜨림 창 do.release 를 지움 · 사람 skill.js 와 같은 규칙)
      }
      return;
    }
    if (run.stage === 'instant') {
      // 순간 베기 결과를 기다린다 (요청한 스텝 끝에 실행됨): 맞았으면 맞힘으로 세고 곧장 경직
      const R = this.me.instantResult;
      const end = run.S.do.tech ? run.S.do.tech.path[run.S.do.tech.path.length - 1] : (run.end ?? null); // run.end: 중국 빠른 연환 둘째 수 끝
      if (end) this.hand.set(end[0], end[1]);
      this.handSpeed = L.parrySpeed;
      if (!R) return;
      if (!R.ok) {
        this.secretAbort();
        return;
      }
      run.landed = R.hit;
      run.peakE = R.energy; // (순간 베기는 칼끝 추정 대신 그 상처 에너지 J)
      if (R.blocked) { const T = this.secretStat(run.S); T.blocked = (T.blocked ?? 0) + 1; } // 이베리아 휩쓸기가 막혀 밀어냄 (재기)
      this.secretStiffen();
      return;
    }
    if (run.stage === 'stiff') {
      run.t -= dt; // 칼·발은 moveHand·moveFeet 가 멈춰 둔다 (전: 겨눔 자세 쪽으로 손 빠르기 ×stiffHand — 순간 베기는 칼끝 떨어뜨린 stiffPose 쪽으로. 10/10 20:5x 없앰)
      if (run.t > 0) return;
      const zan = run.landed ? run.S.do.zanshin : null;
      this.secretRun = null;
      this.me.powerMul = 1;
      if (zan) this.startWithdraw(1.2, zan); // 残心: 맞혔으면 중단(中段)으로 칼끝을 겨눈 채 길게 물러난다
      else this.startWithdraw(0.6, this.school.withdraw.calm[0]); // 한 번 주고받았으니 다시 간을 본다 (자세 굴림 없음)
    }
  }

  /** 일본 後の先 ②: 真向 공격을 열고(脇構え 에서 곧장) 곧바로 친다 */
  secretMen() {
    const run = this.secretRun;
    const D = run.S.do;
    const t = { ...D.tech, reach: this.secretVal(D.tech.reach), step: { ...D.step, fwd: this.secretVal(D.step.fwd), push: this.secretVal(D.step.push) } };
    run.stage = 'strike';
    run.t = 0;
    if (!this.startAttack(t, 'secret', { noFeint: true, fastChamber: true, skipChamber: true, noPending: true, secret: true })) {
      this.secretAbort();
      return false;
    }
    return true;
  }

  /** 비기를 끊는다 (맞아 물러남·쓰러짐·다른 공격·공격 거둠): 경직 없이 비기만 지운다 */
  secretAbort() {
    const run = this.secretRun;
    this.secretRun = null;
    if ((run?.stage === 'mord' || run?.stage === 'riso') && this.me.skill.sec) this.me.skill.secretEnd(); // 싱지르 · 모르트슐라크 (10/24): 검술 층 대본도 끊는다 (쓰러짐 · 탈진 — 검술 층도 스스로 끊지만 같은 스텝에)
    this.me.powerMul = 1;
    this.me.secretHit = 1;
    if (run?.S.do.strength) this.secretStrength(1);
    if (run && run.landed && run.stage !== 'stiff') {
      const st = this.secretStat(run.S);
      st.landed++;
      st.E += run.peakE;
      st.Emax = Math.max(st.Emax, run.peakE);
    }
    if (this.mode === 'secret') {
      this.mode = 'watch';
      this.phase = 'ready';
    }
  }

  // ───────────────────────── 패시브 고유 동작 (10/9 — schools.js passives, docs/strike/school_passive_2026-10-09.md) ─────────────────────────
  //  발동 자리: afterStrike(landed·parried·missed) · respond(threat) · preThreat(foeRaise·foeCharge) · seize(foeRecover) · defend(bindDef) ·
  //   watch(foeStepIn·standoff) · startWithdraw / withdraw 끝(pressed). 자리마다 this.passives 가 비었거나 그 사건의 패시브가 없으면 난수 없이 전 코드 그대로.
  //  있으면 한 번 굴려(p × (0.5 + 0.5 × 읽는 눈)) do 를 한다. 재기: stats.passives[이름](낸 수) · stats.passiveRolls[이름](굴린 수) · stats.passiveSkipped(기술이 꾸러미에 없음)

  /** 사건 key 의 패시브: 목록에서 when 이 맞고 cond 가 맞는 첫 것, 없으면 null (ctx = 위협 th 등) */
  passiveFor(key, ctx) {
    for (const P of this.passives) {
      if (P.when !== key && !(Array.isArray(P.when) && P.when.includes(key))) continue;
      if (this.specCooling(passiveSpecial(P))) continue; // 특수 공격 AI 몫 패시브(겹치기 · 빼서 찌르기 · 되받아 치기)는 식는 동안 없음 (10/29 19:4x)
      const c = P.cond;
      if (c) {
        if (c.thrust && !ctx?.thrust) continue;
        if (c.cut && (!ctx || ctx.thrust)) continue;
        if (c.line && !c.line.includes(ctx?.line)) continue;
        if (c.myThrust && this.tech?.kind !== 'thrust') continue;
        if (c.low && !(this.mode === 'watch' && c.low.includes(this.guard?.name) && padDist([this.me.handOffset.x, this.me.handOffset.y], this.guard.pad) < 0.15)) continue; // 이베리아 올려 맞받기 (10/11): 지금 낮은 자세로 기다리는 중
      }
      return P;
    }
    return null;
  }

  /** 한 사건에 한 번 굴린다: p × (0.5 + 0.5 × 읽는 눈) */
  passiveRoll(P) {
    const R = (this.stats.passiveRolls ??= {});
    R[P.name] = (R[P.name] ?? 0) + 1;
    // 숙련도가 높을수록 유파 고유 특성을 더 적극적으로 (사장님 10/18 23:4x — config AI_PROFICIENCY.schoolK, 숙련도 2 = 1 · 1 을 넘으면 1)
    const k = this.planOn && this.proficiency === 0 ? 0 : AI_PROFICIENCY.schoolK?.[this.proficiency] ?? 1; // 3 단계: 숙련도 0(무) = schoolK 0
    return Math.random() < (k === 1 ? P.p * (0.5 + 0.5 * this.level.read) : Math.min(1, P.p * (0.5 + 0.5 * this.level.read) * k));
  }

  /** 낸 수를 센다 */
  passiveFired(P) {
    const F = (this.stats.passives ??= {});
    F[P.name] = (F[P.name] ?? 0) + 1;
    this.passiveAtk = this.mode === 'attack' ? P.name : null;
    // 확정(10/9 13:xx): 패시브가 낸 공격은 0.5 s 동안 새 위협에 거두지 않는다 (attack 의 respond 확인을 건너뜀 — 맞는 것은 물리 그대로)
    this.passiveLock = this.passiveAtk ? { left: LOCK_T, name: P.name } : null;
    this.setTechCue(P.nameKo ?? P.name, 'passive'); // 기술 알림 (패시브가 낸 공격은 칼이 나갈 때 고유 동작 이름으로 덮지 않는다 — strikeCue)
  }

  /** do.tech·do.chain 의 기술: 이름(들) 가운데 이 꾸러미에 있는 것 — 손에서 가까운 것(far 면 먼 것). 없으면 alt, 그것도 없으면 null */
  passiveTech(D) {
    const names = [].concat(D.tech ?? D.chain ?? []);
    const byName = this.school.techByName;
    const hand = [this.me.handOffset.x, this.me.handOffset.y];
    let best = null;
    let bestD = D.far ? -1 : 1e9;
    for (const n of names) {
      const t = this.techNow(byName[n]); // 식는 특수 공격 (10/29 19:4x)
      if (!t) continue;
      const cd = padDist(hand, t.from);
      if (D.far ? cd > bestD : cd < bestD) {
        bestD = cd;
        best = t;
      }
    }
    return best ?? (D.alt ? this.techNow(byName[D.alt] ?? null) : null);
  }

  /** 이름으로 자세: 이 꾸러미의 간 보는 자세에 없으면 바탕 WATCH_GUARDS 의 것을 빌린다 (일본 높은 자세 목록엔 긴 자세가 없다 — 残心) */
  passiveGuard(name) {
    return this.school.guards.find((g) => g.name === name) ?? WATCH_GUARDS.find((g) => g.name === name) ?? null;
  }

  /**
   * 공격 꼴 패시브를 낸다: prefer = 이 한 번의 기술 고르기 곱(s 가 있어야 한다), tech·chain = 그 기술을 지금 손에서 곧장(skipChamber·fastChamber),
   *  feint = 그 이름의 속임수. why = 자리의 공격 까닭(do.why 가 있으면 그것), chain = 이어 치기 차례. 냈으면 true
   */
  passiveGo(P, s, why, chain = 0) {
    const D = P.do;
    const reason = D.why ?? why;
    if (D.prefer) {
      if (!s) return false;
      // 기술 고르기 셈: 짧은 순간 셈('windup' — 빠른 기술)에 prefer 곱. 'stop' 셈은 찌르기를 0.3 으로 깎아 contratempo 뜻과 어긋나 쓰지 않는다
      const t = this.pickTech(s, why === 'stop' ? 'windup' : why, D.prefer);
      if (!t || !this.startAttack(t, reason, { chain, noFeint: true, fastChamber: true, passive: true })) return false;
      this.passiveFired(P);
      return true;
    }
    let t = null;
    let feint = null;
    if (D.feint) {
      feint = this.school.feints.find((f) => f.name === D.feint) ?? null;
      t = feint ? this.school.techByName[feint.fake] ?? null : null;
    } else if (D.tech || D.chain) t = this.passiveTech(D);
    else return false;
    if (t && (D.step || D.as)) t = { ...t, name: D.as ?? t.name, nameKo: P.nameKo ?? t.nameKo, step: D.step ?? t.step }; // 이베리아 올려 맞받기 (10/11): 꾸러미 길에 걸음을 덧씌우고 이름을 따로 (재기)
    if (!t) {
      this.stats.passiveSkipped = (this.stats.passiveSkipped ?? 0) + 1; // 그 기술이 이 꾸러미에 없다 → 건너뜀
      return false;
    }
    // chamber(독일 Nachreisen): 지금 손에서 곧장이 아니라 준비 자세를 빠르게 거쳐 친다 (보통 'recover' 공격처럼 — 내디딤은 stepTime 그대로)
    if (!this.startAttack(t, reason, { chain, noFeint: true, skipChamber: !D.chamber, fastChamber: true, passive: true })) return false;
    if (feint) {
      this.feint = feint;
      this.stats.feints++;
    }
    this.passiveFired(P);
    return true;
  }

  /**
   * threat 패시브: counter(이 위협의 맞받아치기 목록 — 굴림 없이 곧장) · parry/void(막기·피하기 강제) · tech.
   *  counter 는 확정(10/9 13:xx — 전엔 보통 맞받아치기와 같은 '준비 자세가 손에서 0.3 m 안' 문턱에 걸려 Überlaufen 174 굴림에 7 번만 났다):
   *  목록(줄마다 목록이면 이 위협의 줄 것) 가운데 손에서 가까운 것을 거리 문턱 없이, 준비 자세가 멀면 빠르게 거쳐(fastChamber) 친다. 간격은 respond 가 굴리기 전에 봤다
   */
  passiveThreat(P, th, d) {
    const D = P.do;
    if (D.counter) {
      const list = Array.isArray(D.counter) ? D.counter : D.counter[th.line] ?? D.counter.default;
      if (!list || !list.some((n) => this.school.techByName[n])) {
        this.stats.passiveSkipped = (this.stats.passiveSkipped ?? 0) + 1;
        return false;
      }
      const t = this.passiveTech({ tech: list });
      if (!t || !this.startAttack(t, 'counter', { noFeint: true, fastChamber: true, passive: true })) return false;
      this.stats.counters++;
      this.passiveFired(P);
      return true;
    }
    if (D.parry || D.void) {
      this.mode = 'defend';
      this.phase = 'guard';
      this.path.length = 0;
      this.stepT = 0;
      this.defBindSeen = false;
      this.parryComboReset();
      this.defVoid = !!D.void || !this.me.armed;
      if (this.defVoid) this.stats.voids++;
      else this.stats.parries++;
      this.icpPick(); // 막기 2.0 가로막기 (11/17): 패시브 막기도 같은 굴림
      this.timer = DEF_T;
      this.passiveFired(P);
      return true;
    }
    return this.passiveGo(P, null, 'counter');
  }

  /**
   * 미룬 패시브(pendingPassive = { P, why, left }): 물러남 끝 斂翅, 간격 밖에서 굴려 나온 돌려 물러남. left 가 도는 동안(0.5 s) 간 보기·물러남에서
   *  상대가 서 있고 간 보는 거리 + 0.4 m 안이면 낸다. 냈으면 true (그 사이 내 공격 기회가 먼저 오면 startAttack 이 이 패시브로 바꾼다)
   */
  passivePending(s, d) {
    const PP = this.pendingPassive;
    if (!PP || !this.foe.alive || s.state !== 'stand' || d > this.holdDist() + 0.4 || d < this.M.clinch) return false;
    this.pendingPassive = null;
    return this.passiveGo(PP.P, s, PP.why);
  }

  /** watch 의 판단 박자: standoff(위협 없음 2 s 넘게 · 상대 손 1 m/s 아래 · 간격 끝 가까이)와 foeStepIn(기회 종류 'stepin') — 사건마다 한 번 */
  passiveWatch(s, d, opp, reachOut) {
    if (!this.foe.alive || s.state !== 'stand') return false;
    const calm = this.noThreat > CALM_T && Math.hypot(s.hvx, s.hvy) < 1 && d < this.holdDist() + 0.3;
    if (!calm) this.standoffArmed = true;
    else if (this.standoffArmed) {
      const P = this.passiveFor('standoff');
      if (P) {
        this.standoffArmed = false;
        if (this.passiveRoll(P) && this.passiveGo(P, s, 'open')) return true;
      }
    }
    if (opp.kind !== 'stepin') this.stepinArmed = true;
    else if (this.stepinArmed && d < this.holdDist() + reachOut) {
      const P = this.passiveFor('foeStepIn');
      if (P) {
        this.stepinArmed = false;
        if (this.passiveRoll(P) && this.passiveGo(P, s, 'stepin')) return true;
      }
    }
    return false;
  }

  /** defend 의 bindDef: 이번 막기에서 칼끼리 처음 맞닿은 스텝에 한 번 굴려 받은 칼로 곧장 (checkBind 와 같은 기하) */
  passiveBindDef(s, d) {
    const P = this.passiveFor('bindDef');
    if (!P) return false;
    const me = this.me;
    const foe = this.foe;
    if (!me.tipPrev || !foe.tipPrev) return false;
    me.bladePoint(0.1, _a0);
    foe.bladePoint(0.1, _b0);
    if (segDist(_a0, me.tipPrev, _b0, foe.tipPrev) > 0.07) return false;
    this.defBindSeen = true;
    if (!this.passiveRoll(P)) return false;
    if (!foe.alive || d > this.M.reach + 0.25 || d < this.M.clinch + 0.1) return false;
    return this.passiveGo(P, s, 'riposte');
  }

  // ───────────────────────── 손과 발 ─────────────────────────
  /** 손을 목표 쪽으로 제한 속도로 옮긴다 (AI가 순간적으로 칼을 옮기지 못하게) */
  moveHand(dt) {
    const off = this.me.handOffset;
    // 비기 경직 (사장님 10/10 20:5x '잠깐 아예 못 움직이게'): 손 목표를 그대로 둔다 — 떨림도 없음. 검술 층(skill.js update)이 secretStiff 를 보고 걸러진 목표까지 붙든다
    this.me.secretStiff = this.secretRun?.stage === 'stiff';
    if (this.me.secretStiff || bwStiff(this.me)) return; // 뒤 박차기 헛침 경직 (11/19)도 — 손 목표를 그대로 (검술 층이 쥠: 비기 경직 holdStiff 멈춤 · 헛침 경직 whiffDrag 끌려감 → 되찾음)
    if (this.secretRun?.stage === 'mord' || this.secretRun?.stage === 'riso') return; // 안다레 리솔루토(11/14)도 · 싱지르 · 모르트슐라크 (10/24): 대본 · 따라 지나감 · 굳음 동안 손 목표는 검술 층(skill.sec — 덧씌우기 · holdStiff)이 쥔다
    if (this.feintHold > 0) {
      this.feintHold -= dt;
      if (this.feintHold <= 0) {
        this.stepT = this.stepTime(); // 이제 진짜로 내디디며 친다
        const fk = UA.enhance > 0 && this.mode === 'attack' && !this.secretRun ? FEINT_ART.get(this.feint?.name) : null;
        if (fk) this.artGo(fk, true); // 11/19 A9: 속임 꼴 탭 고유 동작의 진짜 칼 = 사람과 같은 운동학 칼 (못 내면 옛 길 — 속임 뒤 패드 길)
      }
      return;
    }
    const striking = this.mode === 'attack' && this.phase === 'strike' && this.path.length > 0;
    let tx = this.hand.x;
    let ty = this.hand.y;
    if (this.pressAim && this.pressAimT === this.sense.t && this.mode === 'attack') {
      tx = this.pressAim[0]; // 자연 바인드 실험 ②: 칼이 막혀 있는 동안 손 목표 = 노리던 자리(상대 빈틈) — 길 끝까지 지나가지 않고 거기로 민다
      ty = this.pressAim[1];
    } else if (striking) {
      tx = this.path[0][0];
      ty = this.path[0][1];
      // 상대가 옆으로 비껴 있으면 그만큼 손을 옮겨 겨눈다
      tx = clamp(tx + clamp(this.foeLat, -0.4, 0.4) * 0.5, -0.6, 0.6);
    }
    const dx = tx - off.x;
    const dy = ty - off.y;
    const dd = Math.hypot(dx, dy);
    let step = this.handSpeed * dt * (this.mode === 'attack' || this.mode === 'secret' ? this.me.stamina.attackSpeed : 1);
    if (striking && this.me.jpSpeedS > 1) step *= this.me.jpSpeedS; // 11/16 일본 스택 빠르기 (JP_TANK.speed — school_passive.js): 베는 길 손 빠르기 × (1 + speedAi × 묶인 스택)
    if (dd > step) {
      off.x += (dx / dd) * step;
      off.y += (dy / dd) * step;
    } else {
      off.set(tx, ty);
      if (striking) {
        this.path.shift();
        // 속임수의 가짜 부분이 끝났다 → 칼이 가짜 쪽으로 움직이는 것이 보이도록 잠깐 두었다가 진짜 길로 간다.
        //  너무 오래 멈추면 진짜 칼이 나가기까지 전체 시간이 늘어져 오히려 읽히기 쉽다. 숙련될수록 더 빨리 다시 챔버한다
        if (this.feintPts > 0 && --this.feintPts === 0) this.feintHold = realS(clamp(0.16 - 0.08 * this.level.read, 0.06, 0.16)); // 속임 멈칫 = 실제 초
      }
    }
    // 공포 떨림 (플레이어 눈에 보이는 신호, 무기·검술 담당 추가): 겁먹으면 간 보는 동안 칼끝이 잔잔히 떨린다 —
    //  손 속도 제한과 무관하게 손 위치에 직접 얹는다(0.06~0.1초마다 새 방향, 크기는 공포 세기 × 최대 3cm).
    //  누적되지 않도록 "지금 얹혀 있는 떨림"과의 차이만 더한다. 베는 중엔 안 떨고, 공포가 없으면 난수도 안 굴려 예전과 같다.
    if (this.fear > 0.15 && !striking) {
      this.tremorT -= dt;
      if (this.tremorT <= 0) {
        this.tremorT = 0.06 + Math.random() * 0.04;
        const a = Math.random() * Math.PI * 2;
        const r = this.fear * FEAR_TREMOR * (0.5 + Math.random() * 0.5);
        this.tremor.set(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else this.tremor.set(0, 0);
    off.x += this.tremor.x - this.tremorApplied.x;
    off.y += this.tremor.y - this.tremorApplied.y;
    this.tremorApplied.copy(this.tremor);
    if (off.length() > 0.62) off.setLength(0.62);
  }

  /**
   * 기술 길 덧칸 (10/25 08:0x 사장님 '셸하우 3번 — 길 다시 그림' · 지금은 곁눈 베기만 — schools.js schielhau redraw.plan · config UNIQUE_ASSIST.schielPath):
   *  패드 길 점은 손 자리와 칼 겨눔(guardDir)을 함께 정해 '손은 높고 칼은 앞' · '손이 먼저 뻗고 칼은 늦게' 같은 꼴을 못 그린다 → 기술이 점마다 덧칸을 갖는다:
   *  [칼끝 들기 °, 손 뻗기 m, 손 돌리기 °] (plan 칸 = [from, ...path] 점마다). 베기 · 따라 베기 동안 지금 가는 토막(앞 점 → 다음 점)에서 손이 간 몫(남은 거리 ÷ 토막 길이)만큼
   *  두 점 값을 섞어 me.techPlan { tilt rad, reach m, turn rad } 에 둔다(fighter.js driveSword 가 읽음 — 손 목표 앞으로 · 칼 겨눔 높이각 · 날 세우기 칼 면을 칼 축 둘레로).
   *  따라 베기 동안은 끝 점 값 그대로. 공격 꼴이 끝나면(또는 덧칸 없는 기술 · 속임수 · 비기) 그때 값을 UNIQUE_ASSIST.planRelease 초에 걸쳐 0 으로. 덧칸 없는 기술만 쓰면 늘 null — 난수 · 다른 길 그대로
   */
  techPlanStep(dt) {
    const me = this.me;
    const t = this.tech;
    const P = this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow') && !this.feint && !this.secretRun && t?.plan ? t.plan : null;
    if (P) {
      const n = t.path.length;
      const done = this.phase === 'follow' ? n : n - this.path.length; // 지나온 길 점 수 (0 = from → path[0] 토막)
      const a = P[Math.min(done, n)];
      let tilt = a[0];
      let reach = a[1];
      let turn = a[2] ?? 0;
      if (done < n) {
        const A = done === 0 ? t.from : t.path[done - 1];
        const B = this.path[0] ?? t.path[done]; // 지금 가는 점 (서툰 손 빗나감 · 옆 비낌을 받은 그 점)
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const r = Math.hypot(B[0] - me.handOffset.x, B[1] - me.handOffset.y);
        const u = L > 1e-6 ? clamp(1 - r / L, 0, 1) : 1; // 이 토막에서 손이 간 몫
        const b = P[done + 1];
        tilt += (b[0] - tilt) * u;
        reach += (b[1] - reach) * u;
        turn += ((b[2] ?? 0) - turn) * u;
      }
      me.techPlan = { tilt: (tilt * Math.PI) / 180, reach, turn: (turn * Math.PI) / 180 };
      this.planFade = null;
    } else if (me.techPlan) {
      // 놓음: 손 목표가 한 스텝에 손 뻗기만큼 튀지 않게 그때 값을 planRelease 초에 걸쳐 0 으로
      const F = (this.planFade ??= { tilt: me.techPlan.tilt, reach: me.techPlan.reach, turn: me.techPlan.turn, t: 0 });
      F.t += dt;
      const k = 1 - F.t / UA.planRelease;
      if (k <= 0) {
        me.techPlan = null;
        this.planFade = null;
      } else me.techPlan = { tilt: F.tilt * k, reach: F.reach * k, turn: F.turn * k };
    }
  }

  /** 발놀림: 간격 조절, 옆으로 돌기, 베며 내딛기, 물러나기 */
  moveFeet(dt, d) {
    const me = this.me;
    const L = this.level;
    let fwd = 0;
    let side = 0;
    let sideLock = false; // 일부러 옆을 0 으로 둔 걸음(고노센 준비 제자리 · 리솔루토 맞받기 · 독일 파고들기) — 유파 마음가짐 옆 몫(mindSide)이 덮지 않음 (11/19)
    const speed = BODY.moveSpeed;
    // 원하는 "다가가는 빠르기"(m/s, + = 다가감) → 조이스틱 값 (뒤로는 75% 빠르기)
    const toStick = (v) => (v >= 0 ? v / speed : v / (speed * 0.75));
    if (this.mode === 'attack') {
      if (okoriHold(this)) fwd = 0; // 오코리 (11/17): 몸 시작 동안은 서서 무게만 앞발로
      else if (this.phase === 'windup') {
        // 준비하는 동안 간격 끝까지 다가간다 (이미 가까우면 제자리).
        //  제자리일 때는 뒤로 살짝 당긴다: 칼을 빠르게 드는 것을 검술 층(skill.js)이 휘두르기로 보고
        //  저절로 앞으로 내딛지 않게 (AI는 발을 스스로 정한다)
        const want = this.chasing ? this.M.contact : this.M.reach + 0.2;
        fwd = d > want && this.foeClosing < 0.5 ? clamp((d - want) * 1.5, 0.25, this.chasing ? 1 : 0.8) : -0.21;
        const GP = this.gnsW?.plan?.kind;
        if (GP === 'commit' && d > want) fwd = 1; // 고노센 경계 결행 (10/25): 선 사이를 기어 들지 않고 스틱 끝으로
        else if (GP === 'feint') fwd = -0.21; // 고노센 경계 속임: 선 밖 제자리에서 든다 (위 '제자리'와 같은 당김)
        else if (!this.chasing && digProtoOn() && d > want) fwd = digFeet(this, fwd, d - want); // 파고들기 A2 (기본 켬) — 11/14: 준비하며 다가가는 걸음도 같게
        if (this.planFree && !this.chasing) fwd = freeFeet(this, fwd, d - want); // 무유파 플랜 (3 단계): 쳐낸 뒤 건너 들어가는 공격은 스틱 끝
        if (!this.chasing && !GP && !this.drillAtk) fwd = msWindupFeet(this, fwd, d, want); // 간격과 박자 (11/17): 한 걸음으로 닿을 거리면 서서 든다 (들어감은 다가감 첫머리의 박자 걸음)
      } else if (this.phase === 'approach' || this.phase === 'rdWind') { // rdWind = 풍차 베기 AI 몫 감기 (10/31) — 감으며 다가감
        // 성큼성큼이 아니라 미끄러지듯 (빨리 달려들면 베는 동안 멈추지 못하고 상대 몸에 부딪친다).
        //  상대가 다가오고 있으면 제자리에서 기다린다 (뒤로 살짝 당겨 검술 층의 자동 내딛기도 막는다)
        const gap = this.contactDist() - (this.need ?? this.M.contact);
        fwd = this.foeClosing > 0.5 || gap <= 0 ? -0.21 : clamp(gap * 3, 0.25, 0.45);
        if (this.chasing) fwd = d > this.M.contact ? 1 : -0.21; // 도망치는 빈손 상대는 뛰어서 쫓는다
        else if (this.gnsW?.plan?.kind === 'commit' && gap > 0) fwd = 1; // 고노센 경계 결행 (10/25): 스틱 끝으로 들어가 칼끝 거리에서 벤다
        if (this.planFree && !this.chasing) fwd = freeFeet(this, fwd, gap); // 무유파 플랜 (3 단계): 쳐낸 뒤 건너 들어가는 공격은 스틱 끝
        if (!this.chasing && digProtoOn()) fwd = digFeet(this, fwd, gap); // 파고들기 A2 (기본 켬 — 11/14): 헛친 틈은 스틱 끝으로 건넘
        if (this.phase === 'approach' && !this.gnsW?.plan) fwd = msTempoFeet(this, fwd, gap, dt); // 간격과 박자 (11/17): 남은 거리 0.3 ~ step 이면 기술 걸음 하나로 들어감 (박자)
        if (this.sideStepT != null) {
          // 비껴 딛는 중: 스틱도 그쪽으로 (gait 의 몸 목표가 옆으로도 가게), 뒤로는 당기지 않는다
          side = Math.sign(this.tech.step.lat);
          fwd = Math.max(fwd, 0);
        }
      } else {
        // 손이 먼저, 발이 뒤따른다. 이미 가까우면 내딛지 않는다 (몸이 부딪친다)
        let stepping = false;
        if (this.stepDelay > 0) this.stepDelay -= dt;
        else if (this.stepT > 0) {
          this.stepT -= dt;
          stepping = d > this.M.contact - 0.1;
          // 중국 활 자세가 기술마다 정해진 수(P.bow.tech — 표두격)는 가까워도(붙기 전까지) 반걸음 내딛으며 친다 (그 칸의 fwd). 칸 없으면 전과 같다
          const bt = this.me.gait?.P?.bow?.tech?.[this.tech?.name];
          if (!stepping && bt?.fwd && d > this.M.clinch) stepping = true;
        }
        if (stepping) {
          fwd = 1;
          if (this.tech.step?.when === 'strike') side = Math.sign(this.tech.step.lat); // 기술 걸음: 스틱도 비껴 딛는 쪽으로
          this.gaitStep();
        } else {
          // 내디디지 않을 때는 발을 멈춰 세운다 (다가오던 관성으로 상대 몸에 부딪치지 않게).
          //  뒤로 살짝 당기면 검술 층의 자동 내딛기(skill.js)도 걸리지 않는다
          fwd = d < this.M.contact ? -0.5 : -0.21;
        }
        if (d < this.M.clinch) fwd = -0.7 * (this.planDe ? deStickK(this) : 1); // 너무 붙으면 베며 물러난다 · 독일 플랜(3 단계): 덜 떨어짐 (기울기)
        // 달려드는 상대를 맞받아 벨 때는 옆으로 비켜 선다 (상대 칼이 지나가는 줄에서 벗어난다)
        if (this.why === 'stop') side = this.pers.circleDir * 0.6;
      }
      if (this.drillAtk && d >= this.M.clinch) fwd = this.drill.atkFeet(this); // 시험: 헛스윙 연습 공격은 그 자리에서 — 다가가기·내딛기 없음 (whiff_drill.js)
    } else if (this.mode === 'withdraw') {
      // 간격 밖까지 물러난다. 가까워질수록 천천히 (관성으로 너무 멀리 가지 않게)
      //  (-0.2보다 더 당겨야 검술 층이 손 움직임을 휘두르기로 보고 앞으로 내딛지 않는다)
      fwd = Math.min(-0.25, toStick(clamp((d - this.holdDist() - 0.05) * 3, -1.9, -0.3)));
      if (this.planJp) fwd = jpGnsVoidFeet(this, fwd, d); // 일본 고노센 (11/19): 칼집에 든 준비로 물러나 피하는 박자 — 뒤 끝 · 발도 선 안에서 멈춤
    } else if (this.mode === 'defend') {
      fwd = this.defVoid ? -1 : this.gk && !this.gk.seen && this.gk.t <= SECRET.gyeoksal.press ? 1 : this.digDef ? 0.3 : -0.3; // 파고들기 받으며 들어감(11/14): 칼로 받으며 그대로 다가감 (물러서는 막기 −0.3 의 반대) // 막을 때도 살짝 물러선다 (앞으로 쏠리지 않게) · 동방 격살 시도(11/14)는 나서며 받음 — 칼이 닿거나 때(gyeoksal.press)가 지나면 그대로
    } else if (this.mode === 'secret') {
      // 비기 꼴 (일본 後の先): ① 물러서며 끌어 담기 — 뒤로 (뒷발 걸음은 gait 'retreat' 가 딛는다) · 경직 — 걸음 없음
      fwd = this.secretRun?.stage === 'back' ? -0.3 : 0;
    } else if (this.drillOut) {
      // 시험: 헛스윙 연습의 간 보기 (whiff_drill.js) — 드릴 거리까지만 다가가고, 플레이어가 다가와도 물러나지 않는다(옆으로 돌지도 않음 — 제 걸음이 지나쳐 안쪽에 섰을 때만 물러남). 그 거리 안으로 들어오면 평소대로
      fwd = this.drill.feet(this, d);
    } else {
      // 간 보기: 상대 칼이 닿는 거리 바로 밖을 지킨다
      const hold = this.holdDist();
      const err = d - hold;
      // 멀면 걸어서 다가가고, 간격 가까이에선 발끝으로 조금씩 파고든다 (성큼 들어가면 상대 칼에 걸린다)
      let v = clamp(err * 1.6, -1.9, d > hold + 0.5 ? 1.2 : this.mind ? mindCreep(this) : 0.18); // 유파 마음가짐 (11/18 — 거리): 간 보는 거리 가까이 다가드는 잔걸음 끝 — 가까이 서는 유파는 더 다가듦
      if (this.planJp && v > 0) v *= 1 - 0.5 * jpStill(this); // 일본 서 있기 (11/14): 다가가는 몫이 작음
      if (this.chasing && err > 0) v = speed; // 빈손 상대는 뛰어서 쫓는다
      v -= Math.max(0, this.foeClosing) * L.discipline * (1 - 0.3 * this.anger) * (this.mind ? mindGive(this) : 1); // 상대가 다가오면 그만큼 물러난다 (화나면 덜 물러난다) · 유파 마음가짐 (11/18 — 거리): 멀리 서는 유파는 더 · 가까이 서는 유파는 덜 물러남
      if (Math.abs(err) < 0.12 && Math.abs(this.foeClosing) < 0.3) {
        // 제자리: 잔걸음으로 들어갔다 빠졌다 (리듬)
        this.shuffleTimer -= dt;
        if (this.shuffleTimer <= 0) {
          this.shuffleTimer = realS(rand(0.5, 1.2));
          this.shuffle = Math.random() < 0.5 ? 0 : rand(-0.3 - 0.3 * this.fear, 0.18 * (1 - this.fear)); // 겁먹으면 잔걸음이 뒷걸음으로 기운다
          if (this.planJp) this.shuffle *= 1 - jpStill(this); // 일본 서 있기 (11/14): 잔걸음 적게
        }
        v = this.shuffle;
      }
      if (!(this.mindStayT > this.sense.t)) v = msFeetV(this, v, d); // 간격과 박자 (11/17): 선 안으로 잔걸음 · 다가감이 기어 들지 않음 (유파 플랜 걸음 · 경계는 아래 그대로) · 유파 마음가짐(11/19): 내 칼 뒤 붙어 남는 동안은 손잡이 찍기 거리까지 다가듦
      const GW = this.gnsW;
      if (this.plan && !this.chasing) v = this.planFeet(v, d, hold, dt); // 유파 플랜 걸음 (11/14 — 물러서기 · 멈춤 · 꾐 · 칼 맞대기 · 고노센 경계 줄보다 먼저: 경계가 이김)
      if (this.ibPlan && !this.tsFree) v = ibFeetV(this, v, d); // 이베리아 플랜 (2 단계): 칼끝 밖 무장 기다림 (고노센 경계 줄보다 먼저 — 경계가 이김 · 무 · 낮음의 선 넘기는 공통 W.reck 하나로)
      if (this.read) v = readFeetV(this, v, d); // 수 읽기 (3 단계): 이탈리아 상대엔 곧게 걸어 들지 않음 · 칼 우위 빛 동안 물러섬 · 무장처럼 보이는 이베리아 상대의 칼끝 밖
      if (this.planJp && !this.tsFree) v = jpGnsFeet(this, v, d); // 일본 고노센 (3 단계): 준비를 지키며 상대가 칼을 드는 거리에 맞춰 선 안으로 꾐
      if (GW && ((GW.ready && !GW.reck) || GW.cut) && !this.chasing && d <= GW.line + 0.08) v = Math.min(v, 0); // 고노센 경계 (10/25): 준비된 고노센 상대의 선 언저리(최소 여유 0.08 안)에선 앞으로 안 감 — 잔걸음이 선 안으로 기어 들지 않게
      fwd = toStick(v);
      // 옆으로 돌기 (가끔 방향을 바꾸고 가끔 멈춘다)
      this.circleTimer -= dt;
      if (this.circleTimer <= 0) {
        this.circleTimer = realS(rand(0.8, 2.2));
        const x = Math.random();
        const ds = this.drySense; // 마른 길 (라트나 · 잠든 습지만): 같은 굴림 x 로 멈춤·도는 쪽을 땅에 맞춰 고른다 — 0 이면 아래 옛 줄 그대로
        this.circle = ds ? this.dryCircle(x, ds) : x < 0.45 ? 0 : (x < 0.85 ? this.pers.circleDir : -this.pers.circleDir) * this.pers.circleRate;
        if (this.planJp) this.circle *= 1 - jpStill(this); // 일본 서 있기 (11/14): 적게 돎
        if (this.ibPlan) ibCircle(this, x); // 이베리아 플랜 (2 단계): 넓게 돎 · 옆 박차기 (같은 굴림 x)
        if (this.planCn) this.circle = cnCircle(this, this.circle, x); // 동방 플랜 (11/14): 많이 돎 (같은 굴림 x)
        if (this.mind) this.circle = mindCircle(this, this.circle); // 유파 마음가짐 (11/18 — 횡보): 내 걸음 옆 몫을 목표 latShare 쪽으로 (0 = 옆걸음 없음)
      }
      if (d < hold + 0.6 + (this.mind ? mindCircleOut(this) : 0)) side = this.circle; // 유파 마음가짐 (11/18 — 횡보): 옆 몫이 클수록 더 먼 데서도 돎
      if (this.ibPlan) side = ibSide(this, side, d, hold); // 이베리아 플랜: 넓게 돎 (옆 박차기 · 비스듬히 들어감은 아래 꼴 뒤 ibSidePost)
      // 고노센 준비 쌓기 (10/25 22:5x 사장님 '아무 행동 없이 2초' — SECRET.gnsReady 'idle' · 감독 'AI 도 같은 생각 — AI 의 걸음 뜻으로' · SECRET.gnsAiSettle):
      //  고노센 AI 가 준비 전이면 간 보기 동안 다가가기 · 잔걸음 · 옆 돌기 없이 제자리에 선다(스틱 0 — 사람이 스틱을 놓고 기다리는 것과 같은 셈 · 새 수 없음) ·
      //  준비가 켜지면 다시 간 보기 걸음(걸어도 유지). 너무 붙음 · 울타리 · 밀치기 걸음(아래)은 그대로. 빈손 상대를 쫓을 때 · 'dist' 판 · 끄면 이 줄을 안 탐
      if (this.iaiArm && !this.iaiArm.armed && !this.chasing && !this.tsFree && (!this.planJp || jpGnsPrep(this))) (fwd = side = 0), (sideLock = true); // 일본 플랜 (11/19): 준비를 결심한 동안만 (jpBeat · jpGnsPrep — 틈이 줄면 그만둠) · 무리 싸움 (11/18 tsFree): 겨눈 상대가 남과 붙었으면 제자리 준비를 쌓지 않고 다가감
    }
    if (this.ibPlan) (side = ibSidePost(this, side)), (fwd = ibFwdPost(this, fwd)); // 이베리아 플랜 (11/14 둘째 — 변칙): 옆 박차기 동안 옆 끝(간 보기 · 물러남 · 막기) · 비스듬히 들어감
    // 안다레 리솔루토 무장 (11/14 사장님 '리솔루토도 쓰게해' — risoTick · 사람 조건 10/28 '상대가 물러서면 내가 들어가고, 상대가 들어오면 내가 나가는 걸로'): 간 보기 · 물러남 동안
    //  상대가 걷는 중이면(italian_risoluto.js foeStep — 걸음 뜻 ∓ 0.1) 그 걸음을 그대로 맞받아 — 스틱 앞뒤 = 상대 걸음 뜻의 반대(같은 크기 · 새 수 없음) · 옆 0(앞뒤 부채꼴). 상대가 서 있으면 평소 걸음
    //  유파 플랜이 있는 몸(11/14 — 설계 §4-3 공정함)과 공정함 스위치가 켜진 플랜 없는 몸(risoSeen — 3 단계 셋 합침)은 사람 스틱 대신 늦게 본 다가옴(this.foeClosing)으로 걸음을 읽고 그 빠르기로 맞받는다 (옛 판은 옛 줄 그대로)
    const rSeen = !!this.riso?.armed && this.risoSeen();
    if (this.riso?.armed && (this.mode === 'watch' || this.mode === 'withdraw') && !this.chasing && (rSeen ? seenStep(this.foeClosing) : foeStep(this.foe))) {
      fwd = rSeen ? clamp(toStick(-this.foeClosing), -1, 1) : clamp(-(this.foe.move?.y ?? 0), -1, 1);
      side = 0;
      sideLock = true;
    }
    // 너무 붙음 → 떨어진다 (밀쳐내기는 fighter.shove가 뒤로 물러날 때 자동으로)
    if (d < this.M.clinch && this.mode !== 'attack' && this.mode !== 'secret') {
      fwd = this.planDe ? -deStickK(this) : -1; // 독일 플랜(3 단계 11/14): 붙음 물러남을 기울기로 — 덜 떨어짐 (끄지 않음)
      side = side || this.pers.circleDir * 0.5 * mindSideK(this); // 유파 마음가짐 (11/18 — 횡보 1): 옆걸음이 없는 유파는 곧게 물러남
    }
    // 독일 파고들기 (3 단계 11/14 — deDigTry 가 걸면 digT 동안): 간 보기 · 공격 준비 · 다가감에서 스틱 앞 끝 (두 걸음 박찬 앞 걸음 — gait.js deDigAi)
    const dg = this.planDe ? deFeet(this, dt, d, CLOSE.startAI) : null;
    if (dg != null && (this.mode === 'watch' || this.mode === 'withdraw' || this.mode === 'defend' || (this.mode === 'attack' && (this.phase === 'windup' || this.phase === 'approach')))) {
      fwd = dg;
      side = 0;
      sideLock = true;
    }
    // 독일 띠 높음 출발 읽기 (11/19 §8 — ai_plan_de.js deLeaveTick): 감아 든 꼴을 읽은 동안 간 보기 · 물러남 걸음을 세우고 섬 — 박차는 때에 서 있다가 박찬 첫 걸음을 곧장 뗌 (걷는 중이면 디디던 걸음이 끝나야 뗌)
    if (this.deLeave?.set && (this.mode === 'watch' || this.mode === 'withdraw')) {
      fwd = 0;
      side = 0;
      sideLock = true;
    }
    if (this.mind && !sideLock && (this.mode === 'watch' || this.mode === 'withdraw') && !this.chasing) side = mindSide(this, side, dt); // 유파 마음가짐 (11/18 — 횡보): 간 보기 · 물러남 걸음의 옆 몫을 목표로 (0 이면 옆걸음 없음 — 울타리 빠짐은 아래 그대로)
    // 울타리에 몰리면 옆으로 빠져 가운데로 (구석에 갇히지 않게) — 띠 = 반지름 − ARENA.aiWall 밖 (11/19 경기장에 맞춤 · 전 4.6 m)
    //  지도 꼴 (11/21 — src/field.js): 원 무대는 radial = 가운데에서 거리 · outward = (x, z) ÷ 그 거리 그대로 (바이트 같음) · 생사전 맵은 가장 가까운 막이(둔덕 · 물 · 벽)에서 잼
    const a = me.bodies.pelvis.translation();
    const FL = fieldOf(me);
    const rA = FL.radial(a.x, a.z);
    const wallIn = ARENA.radius - ARENA.aiWall;
    if (rA > wallIn && !(this.mode === 'attack' && this.phase === 'strike')) {
      const f = me.forward(_v2);
      const r = me.right(_v1);
      const o = FL.outward(a.x, a.z, _out);
      const outBack = -(o.x * f.x + o.z * f.z) / o.len; // 등이 울타리 쪽이면 +
      const toCenter = -(o.x * r.x + o.z * r.z) / o.len; // 가운데가 내 오른쪽이면 +
      const k = clamp((rA - wallIn) * 1.2, 0, 1);
      if (fwd < 0 && outBack > 0.3) fwd *= 1 - k * 0.8; // 뒤로는 더 못 간다
      side = side * (1 - k) + Math.sign(toCenter || 1) * k;
      if (this.mode === 'watch') this.patience = Math.max(0, this.patience - dt * realRate(0.15) * k); // 몰렸으면 먼저 친다
    }
    // 모르트슐라크 몸 붙이기 (10/24 — mordPressGo): 닿는 거리(CLOSE.reach) 밖이면 곧장 걸어 들어간다 (너무 붙음 · 간 보기 걸음 대신 · 닿으면 아래 밀치기가 스틱을 쥔다)
    if (this.press?.go && !this.closeInside && this.mode === 'watch' && !me.barge) {
      fwd = 1;
      side = 0;
    }
    // 근접 밀치기: 닿는 거리 안에서 스틱만 (벽 처리 뒤라 side 를 ±k 로 바꾸지 못한다). 걸쇠가 꺼져 있으면 한 스텝 0 으로 장전,
    //  켜져 있으면 1 로 발사, 밀치는 동안 closeWant 면 1 유지(누르기). 휘두르는 중·베는 중(strike·follow, 팔이 묶임)은 미룬다
    const armsBusy = this.mode === 'attack' && (this.phase === 'strike' || this.phase === 'follow' || this.phase === 'rdWind' || this.phase === 'rdStrike'); // 풍차 베기 감기 · 내려침도 팔이 묶임 (10/31)
    if (this.closeInside && !me.skill.swinging && (me.barge || (this.closeWant && !armsBusy))) {
      fwd = me.barge ? (this.closeWant ? 1 : 0) : me.closeArmed ? 1 : 0; // 밀치는 중엔 closeWant 동안만 누른다 (풀리면 release)
      side = 0;
    }
    if (me.foes && !me.barge) [fwd, side] = this.teamFeet(fwd, side); // 2:2 (10/29): 둘러싸임 · 다른 상대 몸 막힘 · 같은 편 비킴 — 1:1 은 me.foes 가 없어 안 탐
    if (!this.foe.alive) fwd = side = 0;
    if (this.secretRun?.stage === 'stiff' || ((this.secretRun?.stage === 'mord' || this.secretRun?.stage === 'riso') && me.skill.sec?.stage === 'stiff')) fwd = side = 0; // 비기 경직: 걸음 없음 — 울타리 빠짐·근접 밀치기 스틱도 (10/10 20:5x) · 싱지르(10/24 — 검술 층 skill.sec 이 대본 · 굳음까지 몸을 쥔다) · 모르트슐라크(10/24 — 사람과 같게 굳음 동안만)
    if (!armsBusy) [fwd, side] = cnAiTurn(this, fwd, side); // 동방 편섬 (11/15): 'turn' — 偏閃奏進이 꺾는 동안 옆 스틱 · 견줌 ⓐ ⓑ — 창에서 꺾음(띠 기울기 + 굴림)
    if (bwStiff(me)) fwd = side = 0; // 뒤 박차기 헛침 경직 (11/19): 뜻대로 걷기 없음 (비틀 걸음은 burst_whiff.js bwTick 이 스틱을 덮어 — 사람 · AI 같음)
    // ── AI 뛰기 (11/19 — src/ai_run.js · 셋 이상 판만): 먼 상대에게 스틱 끝 · 공격 · 막기 꼴이면 끊음 — 사람과 같은 입력 칸(runReach · runBreak)
    if (me.teamSense) [fwd, side] = aiRunFeet(this, fwd, side);
    if (this.finRun && this.mode === 'attack') fwd = side = 0; // 마무리 탭 (11/22 — finGo): 사람처럼 스틱을 놓음 — 닿는 곳 밖이면 탭이 스스로 걸어 들어감 (skill.js walkIn · 스틱을 −0.2 밑으로 당기면 거기서 찍음)
    me.stickX = side; // 스틱 원값 (감정 배수 전): 근접 밀치기 걸쇠가 읽는다 (fighter.closeStep)
    me.stickY = fwd;
    const mv = me.emoMods?.move ?? 1; // 감정 고유 능력: 집념이면 발이 묶이고, 공포면 발이 빨라진다 (1이면 예전 그대로 ±1 안)
    const lim = Math.max(1, mv);
    me.move.set(clamp(side * mv, -lim, lim), clamp(fwd * mv, -lim, lim));
  }

  /** 새 다리(gait.js)가 있으면 베는 걸음을 부탁한다 (없으면 조이스틱 내딛기로 충분) */
  gaitStep() {
    const g = this.me.gait;
    if (this.requestedStep || !g?.requestStep || !g.active || this.me.state !== 'stand') return;
    // 이번 프레임의 조이스틱(me.move)은 아직 지난 프레임 값(발을 멈추려고 뒤로 살짝 당긴 값)일 수 있어서 거절될 수 있다
    //  → 받아 줄 때까지 다음 프레임에 다시 부탁한다
    const leg = null; // 발 고르기는 걸음 쪽에 맡김
    const st = this.tech?.step;
    if (st?.when === 'strike') {
      if (this.techStepRequest(st)) this.requestedStep = true;
      return;
    }
    // 유파 걸음 베기 걸음(10/10, gait.P.cutStep — 일본 후미코미·중국 진보 = 앞발 lunge + 뒷발 끌어붙임, 이베리아 큰 pass): 찌르기·칸 없는 유파는 전과 같다
    const cs = this.tech?.kind !== 'thrust' ? g.P?.cutStep : null;
    if (cs) {
      const bt = g.P.bow?.tech?.[this.tech?.name]; // 중국 표두격: 가까우면 반걸음(bt.fwd), 멀면 보통 베기 걸음
      const fw = bt?.fwd && this.foe && this.me.foeDistance() < this.M.contact - 0.1 ? bt.fwd : cs.fwd;
      if (g.requestStep({ kind: cs.kind, fwd: fw, hold: 0.3, leg, draw: !!cs.draw, tech: this.tech?.name })) this.requestedStep = true; // tech: 기술 이름(중국 활 자세가 표두격 oberhau 에서 더 오래 버팀 — gait P.bow.tech)
      return;
    }
    const dv = this.tech?.kind === 'thrust' ? this.me.skill.tap?.drive : null; // AI 찌르기 몸 싣기 (11/15 시제품 — THRUST.driveAi 2 · 3): 이탈리아 잰 런지가 없으면 걸음 사다리 0.45 런지 · 선 몸은 몸이 실림 (사람 탭과 같은 걸음 장치 · 하나 더 내지 않음)
    if (dv?.step != null && !this.me.skill.tap?.it) {
      if (g.requestStep({ kind: 'lunge', fwd: dv.step, hold: 0.3, leg, duration: 0.3, ...(g.walking ? {} : { push: SECRET.stepPush }) })) this.requestedStep = true;
      return;
    }
    const itl = this.tech?.kind === 'thrust' ? this.me.skill.tap?.it : null; // 이탈리아 찌르기 ③: 거리만큼(0.6 m 까지) · 몸이 앞발을 따라 실리는 런지 (skill.js 탭 찌르기와 같은 걸음 장치)
    if (g.requestStep({ kind: this.tech?.kind === 'thrust' ? 'lunge' : 'pass', fwd: itl?.fwd > 0 ? Math.min(0.6, itl.fwd) : 0.6, hold: 0.3, leg, ...(itl?.fwd > 0 ? { push: SECRET.stepPush } : {}) })) this.requestedStep = true;
  }

  // ───────────────────────── 기술 걸음 (10/9 — 사장님 '비껴 들어가 베기', docs/strike/school_step_2026-10-09.md) ─────────────────────────
  //  유파 고유 동작(TECH 꼴)의 step 칸 { lat, fwd, when, dur? }: lat = 몸 기준 오른쪽 +(m, 왼쪽은 −) · fwd = 앞(m) · when 'strike'(베기 시작 0.04 s 뒤 —
  //   지금 내딛기 자리) | 'approach'(닿기 전에 먼저 비껴 딛고, 발이 닿으면 친다) · dur = 발이 떠 있는 시간(기본 0.35 s).
  //  딛는 발: 비껴 가는 쪽 발. 그 발이 앞발이면 그대로 내딛고(lunge), 뒷발이면 앞발을 지나 그쪽 앞으로(pass).
  //  step 칸이 없는 기술은 이 자리들을 읽지 않는다(난수·부름 모두 전과 같다). 재기: stats.techStep[이름] = { req(부탁한 공격 수), ok(받은 걸음 수) } — 결과·자리는 도구(motion_lab duel)가 잰다

  /** 기술 걸음 하나를 다리에 부탁한다 (받으면 true) */
  techStepRequest(st) {
    const g = this.me.gait;
    if (!g?.requestStep || !g.active || this.me.state !== 'stand') return false;
    const front = g.frontLeg(this.me.forward(_v2));
    const lead = Math.sign(g.legs[front].side) === Math.sign(st.lat); // 비껴 가는 쪽 발이 앞발인가
    const S = this.techStepStat();
    if (!this.techStepTry) S.req++; // 공격 한 번에 한 번 센다 (못 받으면 다음 프레임에 다시 부탁한다)
    this.techStepTry = true;
    // kind·push: 비기가 덧씌운 걸음(일본 앞발 lunge·강하게, 이탈리아 뒷발 pass) — 칸이 없으면 전과 같다
    if (!g.requestStep({ kind: st.kind ?? (lead ? 'lunge' : 'pass'), fwd: st.fwd, side: st.lat, duration: st.dur ?? 0.35, ...(st.push ? { push: st.push } : {}) })) return false;
    S.ok++;
    this.techStepN = (this.techStepN ?? 0) + 1; // 받은 기술 걸음 수 — 도구가 바뀐 때를 보고 걸음 뒤 넘어짐을 잰다
    return true;
  }

  techStepStat() {
    const T = (this.stats.techStep ??= {});
    return (T[this.tech.name] ??= { req: 0, ok: 0 });
  }

  /** 'approach' 기술 걸음: 닿기 fwd 만큼 전에 비껴 딛기를 부탁하고, 발이 닿을 때까지(최대 0.7 s) 손을 준비 자세에 둔 채 기다렸다 친다. 이 프레임을 맡았으면 true */
  approachStep(dt, s, th, d) {
    const st = this.tech.step;
    if (this.sideStepT == null) {
      if (this.timer > 0 || this.contactDist() > this.need + Math.max(0, st.fwd)) return false; // (뒤로 딛는 걸음은 앞당겨 딛지 않는다 — 전 기술은 fwd ≥ 0 이라 같음)
      if (!this.techStepRequest(st)) return false; // 못 받았다(뒤로 당긴 스틱 등) → 보통 다가가기 (닿으면 보통대로 친다)
      this.sideStepT = 0;
      return true;
    }
    this.sideStepT += dt;
    if (th && !this.actLocked && this.noticedThreat(th) && this.respond(th, d)) return true;
    if (this.me.gait?.req && this.sideStepT < 0.7) return true; // 아직 발이 떠 있다
    this.pointBlocked = s.state === 'stand' && this.foeClass(s).online;
    if (this.tapLineHold(dt)) return true; // 찌르기 탭 앞 손가락 뗌 (확인표 28)
    this.startStrike();
    return true;
  }

  // ───────────────────────── 마른 길 (사장님 10/14 18:3x '라트나 마른길 AI 넣어' — config.js DRYPATH · docs/import/ratna_drypath_2026-10-14.md) ─────────────────────────
  //  drySense > 0 일 때만 부른다(라트나 · 잠든 습지). 땅은 물리와 같은 젖음 지도(wetlandWetness — 진흙 감속이 읽는 그 값)로만 읽고, 디딤돌 그림은 보지 않는다.
  //  내 발 자리 = 골반 수평 자리(감속 판정과 같은 점) · 상대 자리 = 반응 시간만큼 늦게 본 가슴 + 골반 속도 × 앞질러 봄(updateCombat 의 거리 셈과 같은 꼴).
  //  난수를 새로 굴리지 않는다(돌기 고르기는 옛 굴림 x 를 그대로 쓴다). 새 상한·문턱·쿨다운 없음 — 젖음을 이어지는 무게로만 쓴다

  /** 상대가 선 자리 어림 [x, z] (updateCombat 의 거리 셈과 같은 꼴) */
  dryFoeAt(s) {
    const L = this.level;
    const ahead = L.reaction * (this.chasing ? 1 : L.predict);
    return [s.cx + s.vx * ahead, s.cz + s.vz * ahead];
  }

  /** 상대가 선 자리의 젖음 0~1 (공격 결심 가산점 — opportunity) */
  dryFoeWet(s) {
    const [x, z] = this.dryFoeAt(s);
    return wetlandWetness(x, z);
  }

  /**
   * 내 발을 둘 자리의 값 0~1: 젖음 — 그리고 디딜 수 없는 곳(석상 길잡이 반지름(석상 + OBSTACLE_ROUTE.clear) 안 · 결투장 울타리 ARENA.radius 밖)은 다 젖은 땅처럼 본다
   *  (가장자리는 웅덩이와 같은 폭 WETLAND_RIM 으로 녹임 — 걸음을 석상·울타리 쪽으로 틀거나 그쪽으로 나오지 않는다)
   */
  dryCost(x, z) {
    let w = wetlandWetness(x, z);
    const edge = clamp((fieldOf(this.me).radial(x, z) - ARENA.radius + WETLAND_RIM) / WETLAND_RIM, 0, 1); // 지도 꼴 (원 = 가운데에서 거리 그대로)
    if (edge > 0) w = Math.max(w, edge * edge * (3 - 2 * edge));
    const ob = this.me.arenaObstacle;
    if (!ob) return w;
    const t = clamp((ob.radius + OBSTACLE_ROUTE.clear - Math.hypot(x - ob.x, z - ob.z)) / WETLAND_RIM, 0, 1);
    return Math.max(w, t * t * (3 - 2 * t));
  }

  /**
   * 마른 길 (발): 간 보기·물러나기·막으며 물러서기·다가가기(칼을 들며·닿기 전) 동안, 석상 돌아가기까지 끝난 이번 스텝 스틱을 땅에 맞춘다. 셋 모두 이어지는 값이라 떨지 않는다:
   *  ① 누르기 (간 보며 옆으로 도는 거리 안 — moveFeet 와 같은 조건): 지금 자리에서 상대 등 뒤가 젖었으면(dryOrbit 의 등 뒤 젖음 b) 스틱을 앞으로 세기 × b × DRYPATH.press 만큼 더 민다
   *     — 상대가 물러나면 웅덩이로 물러난다
   *  ② 나오기: 지금 발 자리가 젖었으면(값 w > 0) 둘레 여덟 쪽 DRYPATH.look m 땅의 마른 정도로 가리킨 쪽(마른 몫 × 그쪽 단위 벡터의 합 ÷ 2)으로 걸음을 섞는다 — 섞는 몫 = 세기 × w.
   *     웅덩이 한가운데서도 가장자리 쪽을 가리킨다(웅덩이 짧은 반지름이 look 남짓)
   *  ③ 틀기: 가는 쪽에서 좌우로 DRYPATH.fan 돌린 두 자리(look m 앞) 가운데 덜 젖은 쪽으로 튼다 — 트는 각 = fan × 세기 × (한쪽 값 − 다른 쪽 값), 가장 크게 fan × 세기
   *  땅 위 빠르기는 스틱 × 옆·뒤 걸음 몫(fighter.driveBalance 와 같은 몫)으로 셈하고 ③ 은 빠르기를 그대로 둔다. 발밑·둘레가 다 마르고 등 뒤도 마르면 스틱 그대로.
   *  베는 걸음·비껴 딛는 기술 걸음·쓰러짐·발 묶임 동안은 손대지 않는다
   */
  dryFeet(ds) {
    const me = this.me;
    const closing = this.mode === 'attack' && (this.phase === 'windup' || this.phase === 'approach' || this.phase === 'rdWind') && this.sideStepT == null;
    if ((this.mode !== 'watch' && this.mode !== 'withdraw' && this.mode !== 'defend' && !closing) || me.state !== 'stand' || me.feetHeld || me.revival || !this.foe.alive || me.weapon?.gun) return;
    const D = DRYPATH;
    let sy = me.move.y;
    if (this.mode === 'watch' && this.d < this.holdDist() + 0.6) sy += ds * this.dryOrbit([0])[0][1] * D.press; // ① 누르기
    const f = me.forward(_v2);
    const r = me.right(_v1);
    const vs = me.move.x * GAIT.sideFactor;
    const vf = sy * (sy < 0 ? GAIT.backFactor : 1);
    let vx = vs * r.x + vf * f.x; // 땅 위 빠르기 몫 (앞 걸음 스틱 1 = 1)
    let vz = vs * r.z + vf * f.z;
    const p = me.bodies.pelvis.translation();
    const here = this.dryCost(p.x, p.z);
    if (here > 0) {
      // ② 나오기
      let ex = 0;
      let ez = 0;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const dry = 1 - this.dryCost(p.x + Math.cos(a) * D.look, p.z + Math.sin(a) * D.look);
        ex += dry * Math.cos(a);
        ez += dry * Math.sin(a);
      }
      const b = ds * here;
      vx += (ex / 2 - vx) * b;
      vz += (ez / 2 - vz) * b;
    }
    const v = Math.hypot(vx, vz);
    let turn = 0;
    if (v > 1e-6) {
      // ③ 틀기
      const wx = vx / v;
      const wz = vz / v;
      const at = (a) => this.dryCost(p.x + (wx * Math.cos(a) - wz * Math.sin(a)) * D.look, p.z + (wx * Math.sin(a) + wz * Math.cos(a)) * D.look);
      turn = D.fan * ds * (at(-D.fan) - at(D.fan)); // + 면 +fan 쪽이 덜 젖었다
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      vx = v * (wx * c - wz * s);
      vz = v * (wx * s + wz * c);
    }
    if (!turn && !(here > 0) && sy === me.move.y) return; // 다 마른 땅: 스틱 그대로
    const ns = vx * r.x + vz * r.z; // 옆 · 앞 몫으로 되돌림
    const nf = vx * f.x + vz * f.z;
    const lim = Math.max(1, me.emoMods?.move ?? 1); // moveFeet 의 스틱 자르기와 같은 폭
    me.move.set(clamp(ns / GAIT.sideFactor, -lim, lim), clamp(nf / (nf < 0 ? GAIT.backFactor : 1), -lim, lim));
    me.stickX = me.move.x; // 석상 돌아가기(routeAroundStageObstacle)와 같은 꼴
    me.stickY = me.move.y;
  }

  /**
   * 마른 길 자리 값: 상대 둘레를 DRYPATH.orbit 만큼 오른쪽(+1 — 스틱 옆 +) · 제자리(0) · 왼쪽(−1)으로 돌아간 자리(거리 그대로)마다 [값, 등 뒤 젖음].
   *  등 뒤 젖음 = 나 → 상대 줄 너머 DRYPATH.back m 를 셋으로 나눈 자리(⅓ · ⅔ · 끝)의 젖음 평균 — 상대가 밀려 물러날 길.
   *  값 = herd × 등 뒤 젖음 − self × 내 발 자리 값(dryCost). 돌아간 자리에서 석상이 상대를 가리면 가장 나쁜 값(−self). sides 를 주면 그 쪽만
   */
  dryOrbit(sides = [1, 0, -1]) {
    const D = DRYPATH;
    const me = this.me;
    const ob = me.arenaObstacle;
    const p = me.bodies.pelvis.translation();
    const [fx, fz] = this.dryFoeAt(this.sense.seen(this.level.reaction + realS(0.04) * this.anger));
    const ox = p.x - fx;
    const oz = p.z - fz;
    const R = Math.hypot(ox, oz) || 1e-6;
    const r = me.right(_v1);
    return sides.map((sg) => {
      let qx = ox;
      let qz = oz;
      if (sg) {
        const ex = ox + sg * r.x * R * D.orbit;
        const ez = oz + sg * r.z * R * D.orbit;
        const k = R / (Math.hypot(ex, ez) || 1e-6);
        qx = ex * k;
        qz = ez * k;
      }
      const behind = (k) => wetlandWetness(fx - (qx / R) * D.back * k, fz - (qz / R) * D.back * k);
      const back = (behind(1 / 3) + behind(2 / 3) + behind(1)) / 3;
      const mx = fx + qx;
      const mz = fz + qz;
      if (sg && ob && obstacleSegmentBlocked({ x: mx, z: mz }, { x: fx, z: fz }, ob.radius + OBSTACLE_ROUTE.clear, ob)) return [-D.self, back];
      return [D.herd * back - D.self * this.dryCost(mx, mz), back];
    });
  }

  /**
   * 마른 길 (돌기 고르기 — 옛 돌기 박자 circleTimer 에서 한 번): dryOrbit 의 오른쪽 · 제자리 · 왼쪽 값으로, 옛 굴림 x 를 그대로 써서 고른다.
   *  옛 몫(멈춤 0.45 · 즐겨 도는 쪽 0.40 · 반대쪽 0.15)에서 시작해, 도는 편이 제자리보다 나은 만큼 멈춤 몫을 줄이고(못하면 늘리고)
   *  한쪽이 나은 만큼 그쪽 몫을 늘린다 — 둘 다 × 세기, 값 차를 (herd + self)로 나눠 몫이 0~1 을 넘지 않는다. 땅이 다 같으면 옛 줄과 같은 x 에서 같은 값(도는 빠르기 circleRate 그대로)
   */
  dryCircle(x, ds) {
    const D = DRYPATH;
    const [[vR], [v0], [vL]] = this.dryOrbit();
    const span = D.herd + D.self;
    const h = this.pers.circleDir; // 즐겨 도는 쪽
    const lean = (ds * (vR - vL) * h) / span; // + 면 땅이 즐겨 도는 쪽을 민다
    const pStop = 0.45 * (1 - (ds * (Math.max(vR, vL) - v0)) / span);
    const p0 = 0.4 / 0.55; // 돌 때 즐겨 도는 쪽 몫 (옛 0.40 : 0.15)
    const pHabit = lean > 0 ? p0 + lean * (1 - p0) : p0 + lean * p0;
    if (x < pStop) return 0;
    return ((x - pStop) / (1 - pStop) < pHabit ? h : -h) * this.pers.circleRate;
  }

  /**
   * 마른 길 (석상 돌아갈 쪽): 아직 쪽을 안 정했으면(obstacleSide null) 석상 둘레 두 길을 길잡이 고리(석상 + clear + ring) 위에서 돌기 걸음(OBSTACLE_ROUTE.step) 간격으로 견주어
   *  덜 걸리는 쪽을 미리 적어 둔다 — 걸리는 시간 = 길이 ÷ (1 − (1 − WETLAND_CORE_SPEED) × 세기 × 젖음): 진흙 감속을 세기만큼만 알고 셈한다(마른 땅뿐이면 옛 고르기처럼 짧은 쪽).
   *  routeAroundStageObstacle 은 길이 막혔을 때만 이 값을 쓰고(??=) 막히지 않았으면 null 로 되돌린다 — 그래서 한 번 막힌 동안은 쪽이 바뀌지 않는다(석상 앞에서 떨지 않음)
   */
  dryRouteSide(ds) {
    const me = this.me;
    const ob = me.arenaObstacle;
    if (!ob || this.obstacleSide != null || !this.foe.alive || me.state !== 'stand' || me.feetHeld || me.revival) return; // 돌아가기가 길을 보지 않는 동안은 적어 두지 않는다
    const p = me.bodies.pelvis.translation();
    const t = this.foe.bodies.pelvis.translation();
    const a0 = Math.atan2(p.z - ob.z, p.x - ob.x);
    const a1 = Math.atan2(t.z - ob.z, t.x - ob.x);
    const R = ob.radius + OBSTACLE_ROUTE.clear + OBSTACLE_ROUTE.ring;
    const TAU = Math.PI * 2;
    const time = (side) => {
      const span = (((side * (a1 - a0)) % TAU) + TAU) % TAU; // 이 쪽으로 돌아 닿는 각
      const n = Math.max(1, Math.ceil(span / OBSTACLE_ROUTE.step));
      let T = 0;
      for (let k = 1; k <= n; k++) {
        const a = a0 + (side * span * k) / n;
        T += (span * R) / n / (1 - (1 - WETLAND_CORE_SPEED) * ds * wetlandWetness(ob.x + Math.cos(a) * R, ob.z + Math.sin(a) * R));
      }
      return T;
    };
    this.obstacleSide = time(1) <= time(-1) ? 1 : -1;
  }
}

// ── 도우미 ──
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _out = { x: 0, z: 0, len: 1 }; // 지도 꼴 테두리 쪽 방향 (fieldOf(me).outward)
const _a0 = new THREE.Vector3();
const _b0 = new THREE.Vector3();
const _d1 = new THREE.Vector3();
const _d2 = new THREE.Vector3();
const _r = new THREE.Vector3();

/** 두 선분(p1-q1, p2-q2) 사이 가장 가까운 거리 */
/** (파손) 부러져 잃은 칼날 길이 (m). 무기 제원(spec)은 그대로이고 싸움꾼의 weaponCfg.bladeLength 만 줄어든다 */
function brokenLoss(f) {
  return Math.max(0, (f.weapon?.bladeLength ?? 0) - f.weaponCfg.bladeLength);
}
/**
 * (파손) 간격 표(가슴~가슴, m)를 잃은 칼 길이 dL 만큼 줄인다. 칼끝이 통째로 없어져 닿는 끝(reach)은 dL 그대로,
 *  베어 닿는 거리(contact)는 칼날 치는 자리가 끝에서 조금 안쪽이라 0.85·dL (실측 표에서 칼 길이 차와 contact 차의 비 ≈ 0.85).
 *  붙어 싸우는 거리(clinch)는 contact 보다 멀면 안 되니 그 밑으로 누른다.
 */
function shrinkM(M, dL) {
  const contact = Math.max(0.6, M.contact - 0.85 * dL);
  return { ...M, contact, reach: Math.max(contact + 0.1, M.reach - dL), clinch: Math.min(M.clinch, contact - 0.12) };
}

function segDist(p1, q1, p2, q2) {
  _d1.subVectors(q1, p1);
  _d2.subVectors(q2, p2);
  _r.subVectors(p1, p2);
  const a = _d1.dot(_d1);
  const e = _d2.dot(_d2);
  const f = _d2.dot(_r);
  if (a < 1e-9 || e < 1e-9) return _r.length();
  const b = _d1.dot(_d2);
  const c = _d1.dot(_r);
  const den = a * e - b * b;
  let sN = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
  let tN = (b * sN + f) / e;
  if (tN < 0) {
    tN = 0;
    sN = clamp(-c / a, 0, 1);
  } else if (tN > 1) {
    tN = 1;
    sN = clamp((b - c) / a, 0, 1);
  }
  return Math.hypot(p1.x + _d1.x * sN - p2.x - _d2.x * tN, p1.y + _d1.y * sN - p2.y - _d2.y * tN, p1.z + _d1.z * sN - p2.z - _d2.z * tN);
}
