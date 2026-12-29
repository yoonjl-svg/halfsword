# frag.sh <칸> <go> <stop> : 깨지기 쉬운 시험 일곱을 그 값에서
cd $1; T=$(mktemp -d -p $S/w/d1); cp -r src tools package.json docs $T/ 2>/dev/null; ln -s /home/user/halfsword/node_modules $T/node_modules; [ -d public ] && cp -r public $T/
sed -i -E "s/^(  goAccel: )[0-9.]+,/\1$2,/; s/^(  stopDecel: )[0-9.]+,/\1$3,/" $T/src/config.js; cd $T
r=$(node --test --test-name-pattern="0.3 s 안 \(thrust|허공 (talhoRodeado|chebuYaoji)|겹침 막기 \(사장님 11/15|무릎 꿇리기 \(사장님 10/23|AI 모르트슐라크 \(독일|실물리: 한쪽 밀기" $(grep -lE "0.3 s 안 \(thrust|허공 \\$|겹침 막기 \(사장님 11/15|무릎 꿇리기 \(사장님 10/23|AI 모르트슐라크 \(독일|실물리: 한쪽 밀기" tools/sim/*.test.mjs) 2>&1 | grep -E "^(not )?ok" | sed -E 's/^(not )?ok [0-9]+ - /\1/' | cut -c1-34 | sort | tr '\n' '|')
echo "$(basename $1) $2/$3 | $(echo "$r" | tr '|' '\n' | grep -c '^not ') 깨짐: $(echo "$r" | tr '|' '\n' | grep '^not ' | sed 's/^not //' | tr '\n' ';')"; rm -rf $T
