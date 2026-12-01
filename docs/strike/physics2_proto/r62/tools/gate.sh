# 관문 일곱 값: $1 = 칸 폴더 · $2 = 결과 앞이름
cd $1 || exit 1
O=$2
nice -n 10 node tools/sim/fights12.mjs > ${O}_f12.txt 2>&1
nice -n 10 node tools/sim/live_battery.mjs > ${O}_live.txt 2>&1
nice -n 10 node tools/sim/finish_thrust.mjs 1 --stand > ${O}_ftstand.txt 2>&1
nice -n 10 node tools/sim/finish_thrust.mjs 1 > ${O}_ft.txt 2>&1
nice -n 10 node tools/sim/corr_s0.mjs --limits=off,on > ${O}_corr.txt 2>&1
nice -n 10 node tools/sim/weapon_smoke.mjs > ${O}_smoke.txt 2>&1
nice -n 10 node tools/sim/honesty.mjs --scene=fight > ${O}_hon.txt 2>&1
date > ${O}_DONE
