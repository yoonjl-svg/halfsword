const root = process.env.ROOT; const [go, st, ...names] = process.argv.slice(2);
const C = await import(root + '/src/config.js'); C.GAIT.goAccel = +go; C.GAIT.stopDecel = +st;
const { MOVES } = await import(root + '/tools/sim/motion_regress.mjs');
const L = names.length ? names : ['schielhau', 'imbroccata', 'inquartata', 'talhoRodeado', 'talhoRodeadoNear', 'cingir', 'altib', 'kote', 'tsubameGaeshi', 'gonosen', 'chebuYaoji', 'lianchi', 'gyeoksal', 'mordschlag', 'risoluto'];
for (const k of L) { try { const r = MOVES[k](); console.log(`${k}|${go}/${st}|${(r.fired ?? []).join('+')}|dur ${r.dur}|act ${r.act}|path ${r.path}|vmax ${r.vmax}`); } catch (e) { console.log(k, go, st, 'ERR', String(e).slice(0, 80)); } }
