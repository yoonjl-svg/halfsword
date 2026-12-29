const [root, go, st] = [process.argv[2], +process.argv[3], +process.argv[4]];
const { newRound, CONFIG, DT, AI } = await import(root + '/tools/sim/harness_m.mjs'); const { WHIP_KNEEL } = await import(root + '/src/config.js');
CONFIG.GAIT.goAccel = go; CONFIG.GAIT.stopDecel = st; CONFIG.ARENA.startHold = 0; WHIP_KNEEL.p = 1; class Q { constructor(m) { this.me = m; this.stats = {}; } update() { this.me.move.set(0, 0); } }
let hit = 0, strokes = 0, seeds = 0; for (let seed = 1; seed <= 48; seed++) { const g = newRound({ weapon: 'druid_whip', weapon2: 'longsword', seed, gap: 1.5, AIClass: Q, AI2Class: AI }); const f = g.player, h = new Set(); g.onWound = (a) => { if (a === f && (f.flexWeapon?.strokes ?? 0) > 0) h.add(f.flexWeapon.strokes); }; for (let i = 0; i < 7.2 / DT; i++) g.step(); strokes += f.flexWeapon?.strokes ?? 0; hit += h.size; if (h.size) seeds++; g.world.free(); }
console.log(`${go}/${st} 채찍 AI 48 판 7.2 s: 획 ${strokes} · 맞은 획 ${hit} · 맞은 판 ${seeds}`);
