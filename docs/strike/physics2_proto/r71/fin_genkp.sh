# 옆 박차기 판정 탐침(r71/kp.mjs)의 일 목록 — 줄마다 '<끝났는지 묻는 명령> ||| <돌릴 명령>' (fin_qrun.sh 가 돌림)
#  쓰기: S=… CELLS="base:$S/r67/lead_b 이름:칸 …" [BLOCKS="576-639 640-703"] bash genkp.sh > 목록
#  탐침: one03 · one06 · one10 = 자리 잡고 선 몸이 옆을 한 번 눌러 박참(누름 0.3 · 0.6 · 1.0 s · 먼 허수아비) — 누른 뒤 1.2 s 에 간 거리 lat12
#        alt16 · alt24 = 1.6 · 2.4 s 마다 좌우로 번갈아 박참 — 넘어진 판 · t06/t10 = 티소나 · ai16 = AI 가 모는 몸(gait.sideDash)
#        tap = 2.2 m 앞 대본 레이피어가 3.2 s 마다 찌르고 0.1 s 뒤 옆으로 0.6 s — 내가 다친 수 · aiR · aiL = 게임 AI(레이피어 · 긴칼)가 칠 때 0.05 s 뒤 옆으로
K=/home/user/halfsword/docs/strike/physics2_proto/r71/kp.mjs; O=$S/r68L/kp
job() { # 이름 칸이름 칸 무기 블록 나머지…
  local n=$1 cn=$2 c=$3 w=$4 b=$5; shift 5
  echo "grep -q '^{.probe.' $O/${n}_${cn}_$b.txt ||| node $K --root=$c --weapon=$w --variants=$b --rows $* > $O/${n}_${cn}_$b.txt 2>&1"
}
for b in ${BLOCKS:-576-639 640-703}; do for cc in $CELLS; do cn=${cc%%:*}; c=${cc#*:}
  job one06 $cn $c zweihander $b --secs=4.5 --period=9 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
  job alt16 $cn $c zweihander $b --period=1.6 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
  job one03 $cn $c zweihander $b --secs=4.5 --period=9 --stick=0,0 '--seq=\"0:S,0;0.3:0,0\"'
  job tap $cn $c zweihander $b --foe=tap --foeWeapon=rapier --gap=2.2 --stick=0,0 '--seq=\"0.1:S,0;0.7:0,0\"'
  job alt24 $cn $c zweihander $b --period=2.4 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
  job one10 $cn $c zweihander $b --secs=4.5 --period=9 --stick=0,0 '--seq=\"0:S,0;1.0:0,0\"'
  job aiR $cn $c zweihander $b --secs=15 --foe=ai --foeWeapon=rapier --gap=3 --stick=0,0 '--seq=\"0.05:S,0;0.65:0,0\"'
  job aiL $cn $c zweihander $b --secs=15 --foe=ai --foeWeapon=longsword --gap=3 --stick=0,0 '--seq=\"0.05:S,0;0.65:0,0\"'
  job t06 $cn $c tizona $b --secs=4.5 --period=9 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
  job t16 $cn $c tizona $b --period=1.6 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
  job ai16 $cn $c zweihander $b --ai --period=1.6 --stick=0,0 '--seq=\"0:S,0;0.6:0,0\"'
done; done
