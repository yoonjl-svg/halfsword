# r54 지도 — 팔 · 다리 관절 한도와 '모터 힘 상한' (읽기 + 한 판 잼 · 코드 안 바꿈)

## 판정
- 모터 상한이 닿는 팔 관절은 셋뿐: farmS(칼 팔꿈치) · uarmO(빈 어깨) · farmO(빈 팔꿈치). uarmS(칼 어깨)와 칼 관절(손목)은 자바스크립트 토크라 안 닿음 [읽은].
- 29 % · 10 % 는 uarmO [잰 — fight longsword 씨앗 7: E uarmO 요구 29.2 % · P uarmO 전달 10.4 %]. uarmO 의 전달에는 빈손 쥠 힘(≤ 250 N)의 어깨 둘레 모멘트가 들어 있어, 모터만 잘라서는 0 이 안 될 수 있음 [어림 — 250 N × 0.5 ~ 0.6 m ≈ 125 ~ 150 > 100].
- 다리 벽(세 번) = '엔진 풀이 안에 모터 힘 상한이 없음' → 이 조각으로 풀리는 꼴 [읽은].

## 1. 팔 관절 표 (src/fighter.js)
| 관절 | 만듦 | 꼴 | 스텝마다 구동 | 지금 한도 |
|---|---|---|---|---|
| uarmS 칼 어깨 | 129 정의 · 871-873 만듦 (manual · 모터 · 각도 제한 없음 876) | 구 | JS 토크 manualMuscle 3346-3403 (3402-3403 addTorque 쌍) | 토크 자름: 휘두름 몫 ≤ max·mus·hill (80 · 3390) + 비틂 몫 ≤ 20·2.4 + 10 (3401) — 합 크기 ≈ 99 [어림] · 어깨 줄 2709 |
| farmS 칼 팔꿈치 | 131 · 871 revolute z · 878-879 | 회전(엔진 축 AngX=3) | 엔진 모터 자리+빠르기 3296 (k 400 · d 38 × 근력) + JS elbowGravity 3338-3339 · anatSoft 3510- | 세기 줄임만: 스프링 몫 오차를 max·mus/k 로 자름(3270 · 3292 hill) · 감쇠 몫 · JS 몫 안 자름 |
| uarmO 빈 어깨 | 132 · 872 spherical · 881-884 | 구(AngX/Y/Z=3/4/5) | 엔진 모터 3301 축마다 (k 400 · d 36 · max 140) | 세기 줄임만(max 140 > 심판 100) · 안 지킴 |
| farmO 빈 팔꿈치 | 133 · 871 · 878-879 | 회전(AngX=3) | 엔진 모터 3296 (k 240 · d 20 · max 100) | 세기 줄임만(100 > 심판 80) |
| sword 칼 관절(손목) | 1025-1030 spherical + 줄 둘 2650-2660 | 구 | JS 토크 driveSword 3953 (반작용 3960-3961) · 빈손 쥠 힘 4266 | 토크 자름: 크기 ≤ ARM.wristLimit 25 (3952) · 줄 · 쥠 지렛대 안 자름 |
- 빈 팔은 쥠 힘 offHand 4147- (≤ GRIP.maxForce 250 · 4265)이 farmO 와 칼자루에 쌍으로 걸림(4266-4267). 차례: driveSword → offHand → driveJoints → elbowGravity → anatSoft (1824-1829).

## 2. 심판 한도 (tools/sim/honesty.mjs)
| 관절 | 한도 N·m | 출처 |
|---|---|---|
| uarmS · uarmO | 100 | 못박은 수 155 (/^uarm/) |
| farmS · farmO | 80 | 못박은 수 155 (/^farm/) |
| sword | 25 | config ARM.wristLimit (src/config.js:515) 69-72 · 없으면 옛 25 |
- 요구 = 모터 다시 셈 τ̂ = k(t−e)+d(tv−ω) (부모 틀 · 382-394, 잡은 값 135-141) + 몸 안 쌍 선언 힘의 관절 등가 토크 te (398) → 크기 > 한도 (421 · 439).
- 전달 = 먼 쪽(또는 나머지) 묶음이 안 닿은 스텝의 운동량 변화로 잰 엔진 몫(399-419 · 경첩은 축 몫 418) + te (425) → 크기 > 한도 (425). 칼 관절 두 손 가름 426-434.

## 3. 실험의 가장 작은 꼴 (실험 칸만 · 칸의 node_modules/@dimforge/rapier3d-compat → $S/r51/pkg — $S/r52/cell_pkg 와 같은 꼴)
- A (한 줄 · 만들 때 한 번 · set_motor 가 상한을 안 지움 — $S/r51/build.md:13): src/fighter.js 885 와 886 사이
  `const CAP = { farmS: 80, uarmO: 100, farmO: 80 }[jd.c]; if (CAP && !jd.manual) for (const ax of jd.type === 'hinge' ? [HINGE_AXIS] : MOTOR_AXES) raw.jointConfigureMotorMaxForce(joint.handle, ax, jd.type === 'hinge' ? CAP : CAP / Math.sqrt(3));`
- 축 문제: 풀이는 축마다 따로 ±F 로 자름 → 구 관절에 축마다 L 을 걸면 합 크기가 √3·L(173)까지. 심판은 합 크기 ≤ L. Σ F_i² ≤ L² 이면 늘 지켜짐 → A 는 L/√3 (엄격 · 한 축 쪽으로는 0.58 L 밖에 못 씀).
- B (심판과 같은 뜻 · 덜 깎음): 3299-3302 에서 축마다 r_i = k(t_i−cur_i)+d(v_i−ω_i) (honesty 389-394 와 같은 셈) → F_i = Lr·|r_i|/|r|. 경첩은 F = Lr.
- Lr: 전달에 te 가 더해지므로 모터 몫만 L 이면 모자람. Lr = max(0, L − |te|) — uarmO 의 te 는 쥠 힘 모멘트(offHand 가 driveJoints 앞이라 이 스텝 값을 씀) · farmS 는 elbowGravity · anatSoft 가 뒤라 앞 스텝 값. |te| > L 인 스텝은 모터로 못 막음 → 그 스텝 수를 따로 셈(쥠 힘을 자를지는 사장님 일).
- 모터로 안 잡힘: uarmS · 칼 관절(JS 토크) · 각도 제한과 줄(2650-2660 · 2709)의 구속 힘 · 몸 쌍 te.

## 4. 다리
- 벽: ① r24 명시 근육 짓기 ② 고치기 — 모터를 풀이 밖 토크로 옮기니 디딘 다리 K 를 못 맞춰 약하거나 터짐(r24_leg_torque.md:121 · 135) ③ r27 감쇠 세기 상한 — 스텝 처음 빠르기로 센 상한이 스텝 안 모터 밀기를 못 막음 + 명령이 온전 ↔ 0 떨림(r27_leg_cap.md:139-141). 셋 다 '엔진에 모터 힘 상한 없음'(r24:148)에서 돌아감. 다시 여는 조건 ① '엔진에 모터 힘 상한이 생기면'(physics2_state_2026-11-26.md:242).
- 풀리는가 [읽은]: 예 — 풀이가 모터 충격량을 스텝 안에서 ±F·dt 로 자르니 ③-1 이 풀리고, k · d 를 안 건드리니 ③-2 떨림 까닭이 없어지고, 모터가 풀이 안에 남으니 ①② 의 K 문제가 없음. 남는 것: 비대칭 한도(굽힘 ≠ 폄) · 구 관절 √3 · 각도 끝 구속.
- 가장 작은 실험(세 줄): (1) legDrive.drive()(3255)가 축마다 건 명시 토크 τ_j (src/legs_vmc.js:347-382)를 관절에 남김 (2) 3296 · 3301 뒤 다리 관절에 F_j = max(0, min(L+ − τ_j, L− + τ_j)) (L± = legLimit · clampLeg 46) 를 jointConfigureMotorMaxForce 로 (3) r27 의 C2(한도 넘는 표본 몫 · 문턱 0.14 %)와 honesty 다리 줄 · 넘어짐 48 판으로 견줌.

## 5. 잴 장면과 명령 (칸 안에서 · nice -n 10 · 둘까지)
- 팔 몫: `node tools/sim/honesty.mjs --scene=fight --weapon=longsword --seed=7 --secs=30 --json=$S/r54/out/x.json` [잰 4.4 s] — 줄 '관절 토크 — 요구'(555) · '전달'(556) · json joints.*.overShare / measOverShare. rapier 는 --weapon=rapier. 서기 --scene=stand · 베기 --scene=stroke [--fam=diagR].
- 칼끝: honesty stroke 의 '칼끝 최고'(stab.tipSpeedMax · 455 · 550) · tools/sim/swing_feel.mjs longsword --json=… (21 획 칼끝 최고).
- 넘어짐 48 판: tools/sim/fall_context.mjs 는 json 에 맞음 · 죽음이 없음(253). docs/strike/physics2_proto/r22/fall_cost.mjs --root=<칸> --fights=24 --offset=0|300 --rows --all --mech --json=… → nFallsD · nSelfD(상처 없는) · cost.wounds(맞음) · cost.woundE(판정 에너지) · cost.deaths · cost.fightsDeath(죽음 판) · cost.secs/fights(길이) (85 · 211 · 258). 표: physics2_proto/r22/sum.mjs. 막기 수를 내는 칸은 못 찾음.
- 바탕 대조: physics2_proto/r52/run.sh (시험 · 넘어짐 · 지문).
