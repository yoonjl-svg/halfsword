// (나) 가름: 쉬는 칼집 틈 대본(sayaScript)의 구간마다 값.  쓰기: [AIDOV=…] node aidrun.mjs <칸> saya_one.mjs <칸> <파일> <무기>
const [root, file, weapon] = process.argv.slice(2);
const M = await import(`${root}/${file}`);
const r = M.sayaScript({ weapon, look: 'player', visual: false });
for (const [k, v] of Object.entries(r.rows)) console.log(k, JSON.stringify(v));
