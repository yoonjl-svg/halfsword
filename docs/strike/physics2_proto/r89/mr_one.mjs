// (나) 가름: motion_regress 의 한 수를 돌려 걸린 시간 · 수가 살아 있는 시간 · 길 · 최고 + 제동이 걸린 스텝을 적음.  쓰기: [AIDOV=…] node aidrun.mjs <칸> mr_one.mjs <칸> <수 이름>
const [root, name] = process.argv.slice(2);
const { MOVES } = await import(`${root}/tools/sim/motion_regress.mjs`);
const r = MOVES[name]();
const { trail, ...rest } = r;
console.log(JSON.stringify(rest));
