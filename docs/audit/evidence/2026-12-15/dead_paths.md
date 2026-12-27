# 본판에 남은 죽은 길 목록 (2026-12-15)

- 본 것: 본판(main) 머리 `23dfd501` 의 사본. **읽기만 했다 — 아무것도 지우거나 고치지 않았다.**
- 하는 법: 도우미 대본(저장소 밖 임시 자리에 둠 · 커밋 안 함)으로 후보를 뽑고, **후보마다 그 이름으로 다시 찾아 줄을 읽은 뒤에만** '확인함'이라 적었다. 줄을 다 못 읽은 것은 '후보'다.
- 확신 칸의 뜻: **확인함** = 그 줄을 읽었고 적은 대로다 · **후보** = 기계로만 뽑았거나, 읽었지만 한쪽으로 못 가른 것.
- 판을 돌려 재지는 않았다(읽기만). '못 닿음'은 값과 코드를 읽어 낸 말이다.

---

## 1. 안 읽히는 설정 (`src/config.js`)

기계로 센 것: 묶음 안 열쇠 1,807 개(맨 위 1,041 · 속 766). `묶음.열쇠` 꼴 읽기가 `src/` 에 없는 맨 위 열쇠 265 → 딴 이름(`X as P` · `const F = () => X` · `CONFIG.X`) · 풀어 쓰기를 따라가면 77 → 이름으로 다시 찾아 읽으니 **남는 것 1**.

| 무엇 | 자리 | 근거 (읽은 줄) | 확신 | 치울 때 조심할 것 |
|---|---|---|---|---|
| `BODY.maxAccel: 4.5` | `src/config.js:193` | `maxAccel` 을 읽는 곳은 `GAIT.maxAccel`(`src/ai_plan_de.js:63,71` · `src/de_dirty.js:47`)과 `this.P.maxAccel` 뿐. `BODY.maxAccel` · `BODY` 딴 이름의 `.maxAccel` 읽기 0 곳(`src/` · `tools/`). `src/config.js:326` 주석이 스스로 '예전 방식(BODY.maxAccel 4.5)'이라 적음 | 확인함 | 326 줄 주석이 이 값을 견줌 말로 쓴다 — 함께 고칠 것 |
| (거꾸로 꼴) 설정에 **없는** 열쇠를 읽음: `IB_LINK.absorb ?? 1` | `src/unique_assist.js:1189 · 1190` | `IB_LINK` 는 config 에서 가져오는데(30 줄) 묶음에 `absorb` 열쇠가 없다(`src/config.js:582 ~ 587` 묶음 · `absorb` 는 `ANATOMY` 쪽 이름) → 늘 1. 1190 줄 `if (!(IB_LINK.absorb ?? 1) && …)` 은 늘 거짓 — 못 닿는 가지 | 확인함 | 스위치를 없앤 자리. `?? 1` 을 걷어 내도 같은 셈 — 통계 `stats.link.absorb` 는 따로 살아 있다 |

**거짓 후보였던 묶음(지우면 안 됨 — 다음 사람이 같은 데서 속지 않게)**

| 후보 | 왜 읽히는가 (읽은 줄) |
|---|---|
| `GAIT.cadenceK · dsFrac · guardLength · guardWidth · weightFront · width · minWidth · lift · toeUp · sideStride · liftSettle` (11) | 걸음 장치가 `this.P.…` 로 읽음(유파 칸을 덮은 묶음) — `src/gait.js:981 · 1006 · 1693 · 1925 · 877 · 2123 · 2245 · 1387 · 2408 · 977 · 1994` |
| `WEAPON.aimStiffness` 등 9 | `src/fighter.js:903` 에서 `...WEAPON` 으로 퍼뜨린 뒤 `this.weaponCfg.…` 로 읽음(3774 · 3900 · 3897 …) |
| `IMPACT_FX.*` 18 | `src/main.js:1148 · 1298 · 1340` 이 묶음을 통째로 넘김 → `src/impact_fx.js:13 · 35 · 64` 가 `C.…` 로 읽음 |
| `CAMERA.followTau` 등 6 | `src/camera_rig.js:45 · 54` 가 `C.…` 로 읽음 |
| `SECRET.japaneseBack · italianDist · instantStiffPose · cnParryWindow …` 14 | `src/schools.js:689 · 737 · 748 · 775` 가 열쇠 이름을 **글자로** 들고, `src/ai.js:3538` 쪽에서 `SECRET[이름]` 으로 읽음 |
| `SOUND.whipLashGap · whipFlam` | `src/whip_sound.js:25 · 26` 이 `o.…` 로 읽음 |
| `CAPE.*` 10 · `ANATOMY.*` · `MINDSET.score/knob` · `AI_LEVELS.easy` · 표 꼴 속 열쇠 46 | 퍼뜨림 · 부위 / 유파 / 등급 이름으로 `묶음[이름]` 읽기(`src/ai_mindset.js:39` · `src/ai.js:647` 등) |
| `UNIQUE_ASSIST.secretStage` | `src/config.js:1237` 이 스스로 읽음(`AI_PROFICIENCY.secretAt`) |

---

## 2. 값 때문에 닿지 않는 길

| 무엇 | 자리 | 근거 (읽은 줄) | 확신 | 치울 때 조심할 것 |
|---|---|---|---|---|
| **날며 뛰기(fly)** — 설정 14 열쇠 + 코드 | 설정 `src/config.js:472 ~ 484 · 491`(14 줄: flyK · flyFrom · flyOut · flyFore · flyCad · flyContact · flyDuty · flyLift · flyCarry · flySwingV · flyAhead · flyPush · flyOver · flyReach) / 코드 `src/gait.js:992 ~ 1005 · 1040 ~ 1041 · 1046 · 1103 ~ 1113 · 1114 ~ 1125 · 1365 · 1393 · 1962 ~ 1966 · 2157 ~ 2165 · 2262`(통째 줄 약 57) + 한 줄 안 가지 9 곳(313 · 899 · 1042 · 1043 · 1330 · 2117 · 2120 · 2130 · 2384) / `src/fighter.js:3098 ~ 3107`(10 줄) + 한 줄 안 가지 `3017` | 들어가는 문 `src/gait.js:1002`: 무게중심 앞 빠르기 `vcw > RUN.flyFrom`(= 2.6 ÷ 1.1 = 2.36 m/s). 가려는 속도는 `src/gait.js:1466 ~ 1467` 에서 `legVRun()`(뛰는 한도 `RUN.legVmax` 1.7 × 다리 힘 몫 ≤ 1) 또는 박찬 걸음 한도(1.1 × 1.375 = 1.51)로 잘림. `src/gait.js:1000` 주석도 '새 다리는 아직 날며 뛰지 못한다' | 확인함 (제 힘으로는 못 닿음) | 문턱은 **명령이 아니라 몸의 실제 빠르기**와 견준다 — 뛰는 몸이 뒤에서 세게 밀려 2.36 m/s 를 넘는 때는 글로는 못 막는다(그런 판은 못 봄 · 안 재 봄). 시험 `tools/sim/run.test.mjs:301 ~ 316` 과 탐침 `tools/sim/run_probe.mjs:98 · 99 · 111 · 119` 가 `gait.fly · flyAir` 를 읽는다. `this.flyAir` 는 쓰기만 하고(`313 · 1393`) 본판 코드가 읽는 곳이 없다. 둘째로 뜬 발 처리(`1046 · 1103 ~ 1113`)는 `fly` 깃발로 막힌 것이 아니라 '둘째 발을 떼는 곳이 날며 뛰기 덩이(1117 ~ 1123)뿐'이라 함께 죽은 것 — 지울 때 한 묶음으로. 사장님 11/20 말씀에서 나온 길이라 지우기 앞서 여쭐 것 |
| `GAIT.kv: 0` — 늘 0 인 배율 ('빠르기 맞춤') | `src/config.js:309` / `src/gait.js:2070 · 2071 · 2121 · 2122 · 2151` | 다섯 줄 모두 `GAIT.kv × (속도 차)` — 값 0 이라 더하는 몫이 늘 0 | 확인함 | 2148 ~ 2151 주석 덩이가 이 셈을 설명한다 — 함께 |
| `AI_THRUST_DEF.lungeReach: 0` | `src/config.js:1270` / `src/ai.js:96` | `lungeReach > 0 && lungeFoe(f) ? … : b` — 늘 `b` | 확인함 (꺼 둔 스위치) | 주석이 '0 = 지금'이라 밝힘. 아래 줄과 함께 치우면 `lungeFoe`(`src/ai.js:92`)도 부르는 곳이 없어진다 |
| `AI_THRUST_DEF.lungeParry: 0` | `src/config.js:1271` / `src/ai.js:3068 ~ 3069` | `!(lungeParry && lungeFoe(…))` — 늘 참 | 확인함 (꺼 둔 스위치) | 위와 같음 |
| `SKILL.cnBraceK: 0` (동방 막기 버티는 힘) | `src/config.js:868 ~ 869` / `src/parry_button.js:221 ~ 223` | `cnBraceK > 0 && … ? cnBraceK : 0` — 늘 0 | 확인함 (꺼 둔 스위치) | 주석에 '사장님 10/17 … 그대로 끔' — 연구 스위치로 남긴 것인지 여쭐 것 |
| `SOUND.reverb: 0` (경기장 울림) | `src/config.js:1562` / `src/sound.js:1812 ~ 1824` | `if (SOUND.reverb > 0) { … }` — 본 게임에서는 안 듦 | 확인함 (본 게임) | 소리 시험 쪽 `src/soundlab.js:378 · 475 · 493` 은 이 값을 쓴다 — 울림 장치 자체는 살아 있음 |
| `SAENGSA.keepBrokenAfterCup: false` | `src/config.js:1763` / `src/saengsa_store.js:105` | `cfg.keepBrokenAfterCup && old ? … : []` — 늘 `[]` | 확인함 (꺼 둔 스위치) | 주석에 사장님 10/29 말씀 — 일부러 둔 칸 |
| `const hybrid = !!f.gait` 의 거짓 가지 | `src/terrain_navigation.js:49 ~ 50` | 모든 몸이 `src/fighter.js:1065` 에서 조건 없이 `this.gait = new Gait(this)` → `hybrid` 늘 참 → `: 0.8` 은 못 닿음 | 확인함 | 샛별 저장소에서 옮겨 온 파일(3 줄 머리말) — 그쪽과 맞춰 볼 것 |
| `JOINTS.elbowSoft: 0` (팔꿈치 되돌림) | `src/config.js:1679 ~ 1680` / `src/fighter.js:3516 ~ 3522` | `if (flex < e0)` 에서 `e0 = 0` — 팔꿈치가 0 아래로 펴질 때만. `kElbow` 는 이 덩이에서만 씀 | 후보 | 주석은 '0 = 끔(권고)'이지만 관절이 0 아래로 살짝 넘는 스텝에는 돈다 — 재 봐야 가름 |
| 뛰는 동안 카메라 물러남 `camRunPull` | `src/main.js:2744 ~ 2756` · `CAMERA.run.back · up · tau`(`src/config.js:170`) | `want = (몸 빠르기 − w) ÷ (w × (RUN.mul − 1))` · `w = walkTopOf` = `GAIT.moveSpeed` 1.82 × 몸 몫(`src/run.js:56`). 기본 몸은 뛰는 한도 1.7 < 1.82 라 늘 0 | 후보 (기본 몸만) | 느린 유파(걸음 배율 0.70 이면 w 1.27) · 판금 · 다친 다리는 조금 걸린다 — 통째로 죽은 길은 아님. 플레이어 알림 `src/update_notes.js:18` 이 이 움직임을 말한다 |
| 내달리며 꺾기 한도 `RUN.curveFrom` | `src/config.js:485` / `src/run.js:157 ~ 166` | `vh > walkTopOf(f) × 1.2` = 기본 몸 2.18 m/s > 뛰는 한도 1.7 | 후보 (기본 몸만) | 위와 같은 까닭으로 느린 몸은 닿는다. `R.brake`(160 줄)가 이 가지 안에서만 선다 |
| 한도에 묻힌 목표 값(코드는 돎 · 값이 못 닿음) | `RUN.mul 2.5`(`src/config.js:461`) · `GAIT.moveSpeed 1.82`(330) · `GAIT.digV 2.5`(238) · `burstBackV 2.5`(243) · `burstSideV 1.5`(244) | 모두 `src/gait.js:1466 ~ 1467` 의 한도(걷기 1.1 · 뛰기 1.7 · 박찬 걸음 1.51)에서 잘림. 주석도 '박차기 · 런지 · 뛰기 몫도 여기서 잘린다 — 이 시제품에서 다시 맞추지 않음' | 후보 | 값은 사장님 값. `src/ai_run.js:99` 는 아직 '뛰는 끝 = 걷는 끝 × RUN.mul'(4.5 m/s)로 닿는 때를 어림한다 |
| 옛 걷기 사이클(`legPose` · `gaitPhase` · `BODY.stepLength`) | `src/fighter.js:3125 ~ 3190`(약 65 줄) · `src/config.js:191` | `if (this.gait?.active && this.state === 'stand') poseLegs() else legPose(…)`(3179 ~ 3185). 걷는 몫 `w` 는 서 있을 때만 오르는데(3134), 서 있는 몸은 걸음 장치가 켜져 있다(`src/gait.js:243 ~ 245` — 다리 잃은 몸만 빼고) | 후보 | 누운 · 일어서는 몸의 다리 목표(펜싱 자세 값 0.24 · −0.22 …)는 이 길이 준다 — 통째로 못 지움. 걷는 흔들기 몫만 죽은 것으로 보임 |
| '서 있지 않은 몸'의 옛 값 가지 | `src/fighter.js:2955 ~ 2978`(`BODY.moveSpeed` · `0.75` · `0.8`) | `hybrid = !!G && state === 'stand'` 가 거짓일 때만 — 넘어진 · 일어서는 몸 | 후보 | 그 몸이 이 속도를 실제로 쓰는지는 못 봄 |

---

## 3. 안 불리는 파일 · 함수 (`src/`)

- **파일**: `src/` 280 개 모두 들머리에서 닿는다 — `index.html` 에서 277, 나머지 셋(`src/soundlab.js` · `src/test_pick.js` · `src/voicelab.js`)은 `sounds.html` · `test.html` · `voices.html`(`vite.config.js:10` 의 빌드 들머리)에서. **안 불리는 파일 0.**
- **내보내기**: 1,699 이름 가운데 어디에서도 안 쓰이는 것 0. 제 파일 안에서만 쓰는 것 151(`export` 낱말만 군더더기 — 죽은 코드 아님).

| 무엇 | 자리 | 근거 (읽은 줄) | 확신 | 치울 때 조심할 것 |
|---|---|---|---|---|
| `rayHull()` | `src/legs_vmc.js:103 ~ 115`(13 줄) | 이름이 정의 한 곳뿐 — `src/` · `tools/` 에 부르는 곳 0 | 확인함 | 새 다리 파일 안의 버린 시도 흔적. 바로 아래 `nearHull` 은 쓰인다 |
| `torsoPlated()` | `src/fighter.js:2339 ~ 2342` | 주석은 `finish.js` 가 쓴다 하나 `src/finish.js` 에 그 이름 없음 · 다른 곳도 0 | 확인함 | — |
| `get impactFx()` | `src/main.js:3449 ~ 3452` | 주석 '브라우저 탐침이 읽는다' — `tools/` 에 `impactFx` 읽는 곳 0 | 확인함 | 밖에서 `game.impactFx` 를 손으로 보는 용도일 수 있음 |
| 시험 도구만 부르는 메서드 4 | `src/legs_vmc.js:775 resetStats` · `src/ai.js:633 digNow` · `src/ai.js:3371 gapHold` · `src/main.js:3467 camOpenPath` | `src/` 안에서는 정의뿐 · `tools/sim/run_probe.mjs:73` · `ai_dig.test.mjs:48` · `ai_arc.test.mjs:80` · `tools/browser/cam_open_shots.mjs:46` 이 부름 | 후보 (시험 걸이) | 지우면 그 시험 · 탐침이 깨진다 |
| 시험 도구만 쓰는 내보내기 29 | `mindTenOf`(`src/ai_mindset.js`) · `capeSwayAngles`(`src/cape_sway.js`) · `temperamentOf` 외 5(`src/character_temperament.js`) · `frameTableWithCovers`(`src/frames.js`) · `tipSpeed`(`src/iberian_link.js`) · `mirrorOk`(`src/italian_risoluto.js`) · `recordAcquisition` · `setHorns` · `unlockEventTitle`(`src/lobby_progress.js`) · `fieldOfMap`(`src/saengsa_maps.js`) · `selfHooks`(`src/self_contact.js`) · 상수 13 | 이름이 `src/` 딴 파일에 없고 제 파일 안 정의 한 번 · `tools/` 에서만 읽음 | 후보 | 이름으로만 맞춰 봄 — 같은 이름의 다른 것이 가릴 수 있다. 게임이 안 부르는 까닭(아직 안 붙인 기능인지)은 못 봄 |

---

## 4. 시험판(physics2)의 흔적

| 무엇 | 자리 | 근거 (읽은 줄) | 확신 | 치울 때 조심할 것 |
|---|---|---|---|---|
| 배포가 physics-2 가지의 커밋 하나를 못박아 받음 | `.github/workflows/deploy.yml:38 ~ 44`(설명 주석 31 ~ 37) | `ref: d114596c45ee505b9481dac331c97a9541d3d26a` · `path: .p2`. 그 커밋은 12/14 '본판 828b1124 를 physics-2 에 합침'이고 본판 머리의 조상이 아니다 | 확인함 | 물리 2.0 이 본판에 다 들어오면 이 걸음이 '옛 판'을 계속 내보낸다 |
| 시험 페이지를 짓는 걸음 | `.github/workflows/deploy.yml:45 ~ 56` | `.p2` 안에서 `npm ci` → `node tools/physics2_page/build.mjs` → `public/physics2` 로 옮김 · `continue-on-error` | 확인함 | 위 걸음과 한 묶음 |
| 시험 페이지가 빠졌나 보는 걸음 | `.github/workflows/deploy.yml:58 ~ 59` | `test -f dist/physics2/index.html \|\| echo "::warning::…"` | 확인함 | 위 둘을 치우면 배포마다 경고가 뜬다 — 함께 |
| `tools/physics2_page` | 본판에 **없음** | `tools/` 에 그 폴더 없음. deploy.yml 51 · 54 줄은 받아 온 사본(`.p2`) 안의 것을 부른다. 하는 일(deploy.yml 33 줄 · `docs/decisions/2026-11.md:455`): 그 가지 커밋의 도구가 패치를 붙인 사본을 지어 `/physics2/` 하위 경로로 냄 | 확인함 (없음) | 치울 것이 본판에는 없다 |
| `__stillnessP2` 로 시작하는 이름 | 본판에 **없음** | `src/` · `tools/` · `docs/` · 뿌리 파일 어디에도 0 곳 | 확인함 (없음) | — |
| 무시 목록 두 줄 | `.gitignore:8 ~ 9` | `public/physics2/` · `.p2/` | 확인함 | 배포 걸음과 함께 |
| 오프라인 저장에서 빼는 폴더 이름 | `tools/pwa/build.mjs:14` | `EXCLUDED_DIRS = new Set(['saengsa', 'physics2'])` | 확인함 | `saengsa` 는 살아 있다 — `physics2` 만 |

`public/physics2` 폴더는 본판에 없다(커밋하지 않는 폴더).

---

## 5. 글이 가리키는 없는 길

기계로 센 것: `docs/` 글 646 개에서 본판에 없는 길을 가리키는 곳 973(서로 다른 길 482). 그 가운데 같은 줄에 '가지' · '지움' · '옮김' 같은 밝힘 낱말이 있는 곳 629 · 없는 곳 344. **아래는 그 344 곳을 어디까지 읽었는가이다.**

| 묶음 | 곳 | 읽은 것 | 판정 |
|---|---|---|---|
| physics2 낱말이 든 길(`docs/strike/physics2_notes/…` · `physics2_proto/…` · `tools/physics2_page/build.mjs` · `docs/audit/2026-12-03-physics2-order.md`) | 28 곳 · 24 길 | 28 줄 모두 읽음(`docs/decisions/2026-11.md:455 ~ 496` · `2026-12.md:5 ~ 8`) | **모두 밝혀 적음**('physics-2 `…`' · '감사 가지') — 없는 길로 셀 것 0 |
| 날짜 없는 글(지금도 길잡이로 읽는 글 · 아래 두 묶음 빼고) | 43 곳 | 43 곳 모두 읽음 — 아래 표 | 확인함 21 · 후보 12 · 읽고 뺌 10 |
| `docs/strike/owner_defaults_table.md`(확인표 장부) | 25 곳 · 18 길 | 25 줄 모두 읽음 | 확인함 25 — 그때 있던 파일을 적은 장부 줄이고 줄에 '지움' 밝힘이 없다 |
| R2 설계 글 다섯(`docs/strike/r2_impl_spec.md` 32 · `r2_design_motion.md` 15 · `r2_design_physics.md` 13 · `r2_design_control.md` 10 · `r2p_design_B-force-budget.md` 3) | 73 곳 | 글 머리만 읽음 | 후보 73 — 글 머리가 '대상 코드: `wbs-impl` 가지'라 밝힘. `src/strike/` 는 본판에 생긴 적이 없다(지어지지 않은 설계) |
| 날짜 붙은 기록(일지 · 결정 · 연구 글) | 203 곳 · 74 글 | 23 줄만 골라 읽음 | 후보 203 — 읽은 23 줄은 모두 '그때 쓴 도구 이름 · 그 뒤 지워짐 · 줄에 밝힘 없음' |

**날짜 없는 글에서 읽어 확인한 21 곳**

| 무엇 (없는 길) | 자리 | 근거 (읽은 줄) | 확신 | 조심할 것 |
|---|---|---|---|---|
| `src/motion_library.js` | `docs/director_handoff.md:175 · 255 · 505` · `docs/motion/README.md:145` · `docs/weapon_layer.md:3` · `docs/weapon_motions.md:6` · `docs/weapons_balance_status.md:34` | '동작 라이브러리 코드: `src/motion_library.js`' · '기본 꺼짐' — 지금 있는 것처럼 적음 | 확인함 (7) | `docs/weapon_motions.md:6` 은 '10/8 부터 본판에 켜져 있다'고까지 적는다 |
| `src/strike/atlas.js` | `docs/director_handoff.md:255` | '재설계의 클립 추적(`src/strike/atlas.js`·`drive.js`)' | 확인함 (1) | — |
| `tools/sim/motion_league.mjs` | `docs/handoff/weapon_pm_state.md:34`(두 번) `· 36` · `docs/handoff/weapons_merge_list.md:38` | 돌리는 명령줄로 적음 | 확인함 (4) | 넘겨받은 사람이 그대로 치면 실패 |
| `tools/cardface/bake_px_thumbs.mjs` | `docs/design_language.md:122` | '무기 그림을 다시 찍으면 … 도 다시 돌린다' | 확인함 (1) | 지금도 따르는 규칙 글 |
| `docs/audit/register.md` | `docs/handoff/director_state.md:81` | '권고 대장 docs/audit/register.md' — 가지를 안 밝힘 | 확인함 (1) | 감사 가지에는 있다 — '감사 가지의'만 붙이면 됨 |
| `tools/browser/joint_shots.mjs` | `docs/motion/README.md:27` | 도구 표에 적음 | 확인함 (1) | `tools/sim/joint_range.mjs:25` 주석도 같은 없는 파일을 가리킴 |
| `tools/sim/chain.mjs` | `docs/motion/evaluation.md:7` | '디렉터의 측정 도구 … 도 같은 항목을 낸다' | 확인함 (1) | — |
| `tools/redesign_probes/tseq.mjs` | `docs/motion/review_wbs_trial.md:4` | '디렉터 측정 도구 … 와 같은 조건' | 확인함 (1) | `tools/motion/record_wbs.mjs:8` 주석도 같음 |
| `tools/sim/parry_assist_bench.mjs` · `tools/sim/italian_retreat_fight.mjs` | `docs/strike/school_kit_map.md:222 · 342` | 재는 명령 · 도구 이름으로 적음 | 확인함 (2) | — |
| `docs/strike/wbs_baselines.md` | `docs/strike/wb_build_note_r2.md:19` | 새 기본값의 출처로 적음 | 확인함 (1) | — |
| `tools/sim/flow_eval.mjs` | `docs/weapons_balance_status.md:533` | '도구: … (새, README)' | 확인함 (1) | — |

- **후보 12**: `docs/handoff/character_pm_state.md:47`(`docs/reviews/R5_characters.md` — 할 일 칸 '[ ] R5 연결 뒤': 앞으로 만들 글) · `docs/whole_body_redesign.md:129 · 149 · 175 · 461 · 464`(초안 설계 — 글 머리가 '사장님 확인 전 초안 · 대상 코드 wbs-impl') · `docs/whole_body_strike.md:345 ~ 347 · 1584 ~ 1586`('(새)' = 만들 파일 표 · 그 명령 보기).
- **읽고 뺀 10**: `docs/devmeet/README.md:12 · 17 · 18 · 57` 의 8 곳(`YYYY-MM-DD` 틀 이름 · 샛별 저장소의 길이라 밝힘) · `docs/motion/schools/school_chinese_draft.md:205` · `school_japanese_draft.md:253`('`src/schools/….js` 꼴' — 꼴을 든 보기).

**(덧) 코드 주석이 가리키는 없는 글** — 맡은 범위(`docs/`) 밖이지만 같은 꼴이라 적는다. `src/` · `tools/` 에서 56 곳: physics-2 가지라고 밝힌 것 16(예: `src/legs_vmc.js:5` · `src/gait.js:903 · 1000 · 1193`) · 안 밝힌 것 40.

| 무엇 | 자리 | 근거 | 확신 | 조심할 것 |
|---|---|---|---|---|
| `docs/strike/physics2_notes/…` 를 가지 밝힘 없이 가리킴 | `tools/sim/catch_probe.mjs:2` · `guard_line.test.mjs:185` · `hurt_probe.mjs:3` · `iai_obi.test.mjs:299` · `italian_measure.test.mjs:45` · `req_probe.mjs:2 · 14` · `riso_reach.test.mjs:72` · `run_probe.mjs:2` · `schielhau_strike.mjs:318` · `schielhau_strike.test.mjs:132 · 151` · `src/fighter.js:4323` | 본판에 `docs/strike/physics2_notes/` 폴더가 없다 | 확인함 (13) | 같은 파일의 다른 줄은 'physics-2 가지의'를 붙였다 — 말만 맞추면 됨 |
| `docs/strike/physics2_plan_2026-11-23.md` · `docs/strike/physics2_legs_notes.md` | `tools/sim/honesty.mjs:2` · `tools/sim/aid_ledger.mjs:2` | 본판에 없음 · 가지 밝힘 없음 | 확인함 (2) | 정직 심판 도구의 머리말 — 감사가 자주 여는 파일 |
| '선임 기록 physics2_round3' | `src/config.js:783 · 787` | 길이 아니라 줄인 이름 | 후보 (2) | — |
| 지워진 도구를 가리킴 | `tools/sim/windmill_draw.py:1`(`tools/sim/windmill.mjs`) · `tools/sim/joint_range.mjs:25` · `tools/browser/cn_light_probe.mjs:5`(`tools/sim/cn_light_feel.mjs`) · `tools/motion/record_wbs.mjs:8` · `tools/sim/special_balance.mjs:2`(`docs/strike/special_balance_2026-10-27.md`) | 가리키는 파일이 본판에 없음 | 확인함 (5) | `windmill_draw.py` 는 그 도구가 쓴 JSON 을 그리는 짝이다 — 짝 잃은 도구 |

나머지 안 밝힌 18 곳은 읽고 뺐다: '지움' · '임시 자료' · 다른 가지 이름을 줄에 적은 것(`src/fighter.js:3979` · `src/slash_draw.js:2` · `src/weapon_measured.js:79` · `tools/browser/item_thumbs_page.js:26` · `tools/sim/lobby_fix.test.mjs:2` · `tools/sim/chain_corr.mjs:3`) · 없음을 시험하는 줄(`tools/sim/hp_strip.test.mjs:64` 두 곳 · `live_twin.mjs:117`) · 틀 이름과 오류 글(`tools/devmeet/publish.py:5 ~ 8 · 71`) · 4 번 갈래에 적은 `.github/workflows/deploy.yml:54` · 그 밖 `tools/engine_build/README.md:16 · 21`(세 곳 — 못 가름).

---

## 6. 옛 몸의 흔적

옛 몸의 세 장치(`src/legs_vmc.js:4` 가 적은 이름): **받침**(골반을 위로 미는 힘) · **걷기 밀기**(골반 · 가슴을 수평으로 미는 힘) · **닻**(보이지 않는 운동학 몸체에 묶은 회전 모터). 본판 `src/` 에는 셋 다 코드가 없다(`src/fighter.js:3010` 주석과 맞음).

| 무엇 | 자리 | 근거 (읽은 줄) | 확신 | 치울 때 조심할 것 |
|---|---|---|---|---|
| 받침을 재는 도구가 통째로 남음 | `tools/sim/support_measure.mjs`(1,087 줄) | 머리말 '보이지 않는 받침 재기'. 본판 config 에 **없는** 열쇠 13 개를 읽음: `BODY.support`(170) · `supportStiffness`(172) · `supportDamping`(173) · `upperShare`(202) · `uprightAssist`(224) · `uprightStiffness`(231 · 235) · `legTorque`(868) · `GAIT.assist`(867) · `catchMode`(210 · 868) · `catchOff`(209) · `catchSag`(133) · `catchTilt`(134) · `handover`(218) | 확인함 | 다른 도구가 가져다 쓰지는 않는다(`tools/sim/getup_probe.mjs:3` · `tools/sim/chain_ledger.mjs:10` 은 주석에서 이름만 듦 · `tools/sim/README.md` 에 적혀 있음). 머리말이 말하는 짝 `support_sweep.mjs` 는 본판에 없다. `--root=` 로 옛 나무를 잴 수 있게 지은 도구라, 옛 몸과 견줄 일이 남았는지 먼저 물을 것 |
| 닻 열쇠를 읽는 도구 | `tools/sim/arm_arc_gauge.mjs:86` | `[닻] yaw 요구 토크 … 상한 ${CONFIG.BODY.anchorYawMax}` — 그 열쇠는 `src/config.js:799` 가 '닻과 함께 지움'이라 적음 | 확인함 | 찍는 값이 `undefined` |
| 옛 걸음 스위치 `BODY.weightMode`('hybrid' / 'levitate') — config 에 없는데 도구가 읽고 씀 | `tools/sim/hybrid.mjs`(9 줄 — 빈 감싸개) · `tools/sim/with_config.mjs:4` · `tools/motion/record_wbs.mjs:35 · 146` · `tools/motion/record_game.mjs:37 · 79` · `tools/browser/live_diag.mjs:416` · `tools/sim/live_twin.mjs:505` · `thrust_review.mjs:276` · `ref_duel.mjs:125` · `armor_eval.mjs:388` · `support_measure.mjs:868 · 970` | 본판 `BODY` 묶음(`src/config.js:185 ~ 208`)에 `weightMode` 없음. `record_wbs.mjs:35` 는 없는 열쇠에 `'hybrid'` 를 써 넣음 | 확인함 | 찍는 글에 `undefined` 가 섞인다. `docs/handoff/weapon_pm_state.md:36` 이 아직 `node tools/sim/hybrid.mjs …` 를 명령으로 적는다 |
| 옛 칸 표시(`BODY.chain · legTorque` · `GAIT.assist`) | `tools/browser/live_diag.mjs:414` · `tools/sim/live_twin.mjs:506` | 없는 열쇠를 `?? null` 로 읽어 찍음 | 확인함 | 늘 `null` |
| 없는 열쇠에 더하기 | `tools/sim/speed_cap_probe.mjs:101` | `CONFIG.BODY.uprightStiffness += NOISE[mode]` — 열쇠가 없어 `NaN` 을 새로 만듦 | 확인함 | 그 탐침의 '흔듦' 칸이 아무 일도 안 한다 |
| '골반 닻'을 옮긴다는 주석 | `src/secret_instant.js:6 · 84` | 함수 `shiftFighter`(85 ~) 가 옮기는 것은 몸 강체 · 칼 · 걸음 자리뿐 — 닻이 없다 | 확인함 | 주석만 고치면 됨 |
| '지금 게임의 닻'이라는 현재형 주석 | `src/config.js:786` | '(지금 게임의 닻: yaw 상한 100 · …)' — 같은 묶음 799 줄은 닻을 지웠다고 적음 | 확인함 | '옛'으로만 바꾸면 됨. 416 · 406 · 792 줄의 '옛 닻' 견줌은 바르게 적혀 있다 |
| 옛 시기 이름 'hybrid' 가 살아 있는 코드 이름으로 | `src/gait.js:41 ~ 45`(`hybridJointDefs`) · `src/fighter.js:25 · 859 · 2166 · 2955 ~ 3013`(`const hybrid`) · `src/terrain_navigation.js:49` | `src/gait.js:5` 가 'hybrid' 를 '10/1 ~ 11/23 의 방식(보조 힘 20 % · 걷기 밀기 · 닻)'이라 적는데, 같은 이름이 새 몸의 발목 관절 설정 · 걸음 가름에 그대로 쓰임 | 확인함 (이름만 — 코드는 살아 있음) | 지울 것이 아니라 이름 바꿀 것. 시험 도구 20 여 개가 'hybrid' 낱말을 쓴다 |
| 본판 몸을 아직 '시제품'이라 부르는 주석 | `src/config.js` 6 곳(예: 395) · `src/fighter.js` 5 · `src/gait.js` 4(예: 1463 ~ 1464) · `src/legs_vmc.js:2` | 395 줄: '물리 2.0 시제품 2026-11-24 … [확인 전 — 시제품]' | 후보 | 16 곳 가운데 3 곳만 읽음 — 다른 시제품을 가리키는 줄이 섞였을 수 있다 |
| 옛 걷기 사이클 · 옛 값 가지 | `src/fighter.js:3125 ~ 3190 · 2955 ~ 2978` · `src/config.js:190 ~ 191`(`BODY.moveSpeed` '보폭이 커서 빨라진다' · `stepLength`) | 2 번 갈래 아래 두 줄과 같은 것 | 후보 | 2 번 갈래에 적음 |
| 플레이어 알림의 옛 숫자 | `src/update_notes.js:19` | '뛰기가 걷기의 2.5 배' — 지금 한도는 걷기 1.1 · 뛰기 1.7(1.55 배) | 후보 | 11/21 날짜가 붙은 알림 — 고칠지는 사장님 몫 |
| 몸 밖 묶음의 없는 열쇠를 읽는 도구들 | `tools/` 여러 파일(`IB_LINK.on` · `IT_OUTBOX.on` · `JP_TANK.rock` · `AI_TELL.ai` · `CLOSE.on` · `GAIT.deDig · deHold · deChase` …) | 기계로 센 것: 없는 열쇠 101 개 · 238 곳 · 71 파일 | 후보 | **기계로만 셈** — `tools/motion/lib/` 의 제 `BODY` · `JOINTS` 처럼 이름만 같은 것이 섞여 있다. 줄을 읽기 전에는 지우지 말 것 |

---

## 수 모음

| 갈래 | 확인함 | 후보 | 덧 |
|---|---|---|---|
| 1. 안 읽히는 설정 | 2 (안 읽히는 열쇠 1 · 없는 열쇠 읽기 1) | 0 | 기계 후보 265 → 77 → 1 |
| 2. 값 때문에 닿지 않는 길 | 8 | 6 | 날며 뛰기 = 설정 14 줄 + 코드 약 67 줄(+ 한 줄 안 가지 10 곳) + 시험 16 줄 |
| 3. 안 불리는 파일 · 함수 | 파일 0 · 함수 3 | 33 (시험만 부르는 메서드 4 · 내보내기 29) | 파일 280 · 내보내기 1,699 |
| 4. 시험판의 흔적 | 5 곳(배포 걸음 셋 · 무시 목록 · 오프라인 목록) + 없음 확인 2(`tools/physics2_page` · `__stillnessP2`) | 0 | — |
| 5. 글이 가리키는 없는 길(`docs/`) | 46 곳 | 288 곳 | 읽고 뺀 것 10 · physics2 길 28 곳은 모두 밝혀 적음(0) · 덧: 코드 주석 확인함 20 · 후보 2 |
| 6. 옛 몸의 흔적 | 8 | 4 | — |

**가장 큰 덩이**

1. `tools/sim/support_measure.mjs` — 1,087 줄(받침 재는 도구 · 없는 열쇠 13 개를 읽음 · 가져다 쓰는 도구 없음).
2. 날며 뛰기 — `src/` 약 81 줄(설정 14 + `src/gait.js` 약 57 + `src/fighter.js` 10 · 따로 한 줄 안 가지 10 곳) + 시험 `tools/sim/run.test.mjs` 16 줄 + 탐침 4 줄.
3. 옛 걷기 사이클 `src/fighter.js:3125 ~ 3190` — 약 65 줄(후보: 누운 몸의 자세 값은 아직 이 길이 준다). 확인한 것만 치면 셋째는 배포의 physics2 걸음 — `.github/workflows/deploy.yml:31 ~ 59` 29 줄.

(글 쪽 덩이: R2 설계 글 넷 1,954 줄이 본판에 생긴 적 없는 `src/strike/` 를 가리킨다 — 후보.)

## 못 본 것

- **1 번**: 속 열쇠 766 개는 이름으로만 봤다(`.열쇠` 꼴이 없는 46 개는 표를 이름으로 읽는 꼴임을 묶음마다 한두 줄씩만 확인). '읽는 줄은 있으나 그 줄이 죽은 길 안에 있는' 열쇠는 따로 가르지 않았다(날며 뛰기 14 열쇠만 2 번에 적음).
- **2 번**: 값이 꼭 `0` · `false` 인 것과 몸 묶음(`GAIT` · `RUN` · `BODY` · `JOINTS`)의 문턱만 봤다. AI · 기력 · 카메라 쪽 '문턱이 한도보다 큰 것'은 찾지 않았다. 판을 돌려 '날며 뛰기에 한 번도 안 든다'를 재지는 않았다.
- **3 번**: 메서드 · 안쪽 함수는 큰 파일 아홉(`gait · fighter · legs_vmc · run · stamina · skill · combat · ai · main`)만. 나머지 270 파일의 안쪽 함수는 안 봤다. 내보내기는 이름 맞춤이라 같은 이름이 가리는 것은 못 잡는다.
- **5 번**: 날짜 붙은 기록 203 곳은 23 줄만 읽었다. R2 설계 글 73 곳은 글 머리만. 그림 · 소리 파일 길은 일부 확장자만 셌다. 감사 가지에만 있는 글은 범위 밖(본판만 봄).
- **6 번**: '시제품' 16 곳 가운데 3 곳만 읽었다. 몸 밖 묶음의 없는 열쇠(101 개)는 기계로만 셌다. '받침 다각형'처럼 지금도 바른 뜻으로 쓰는 '받침'은 옛 장치와 가르지 않고 뺐다.

## 12/27 바로잡음 — '날며 뛰기'는 닿지 않는 길이 아님 (감사)

- 위 표와 2 번 줄에서 날며 뛰기를 "값 때문에 닿지 않는 길"로 적은 것은 **틀림**. 문턱(`RUN.flyFrom` — 실제 2.6 m/s)을 견주는 값은 몸이 앞으로 가는 실제 빠르기(`src/gait.js` 의 날기 조건 줄에서 `vcw > RUN.flyFrom …`)라, 뛰는 한도(1.84)가 문턱 밑이어도 뛰던 몸이 앞으로 세게 밀리면 넘을 수 있다.
- 짚은 쪽: 물리 2.0(12/26 마무리 장부 끝 판 '끝 4' — 걷던 몸이 80 N·s 로 앞으로 밀리면 골반이 3.1 m/s 까지 감 · 물리 2.0이 잰 값). 감사는 코드의 조건 줄만 읽어 확인함(밀어 보는 재기는 하지 않음).
- 따라서 이 길은 '지울 수 있음'이 아니라 '남김' — 12/26 치우는 패치(`1334c71a`)에도 들지 않았다. 뛰기를 다시 열 때 함께 정할 것.
- 감사가 고칠 버릇: '닿지 않는다'는 판정은 한도 값끼리만 견주지 말고, 견주는 값이 무엇에서 오는지(밀린 몸의 빠르기도 드는지)를 줄에서 확인한 뒤에.
