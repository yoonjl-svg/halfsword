// mr_trace.mjs — 고유 공격 · 비기의 칼끝 자취를 칸마다 견줌 (재기만 · tools/sim/motion_regress.mjs 의 MOVES 를 그대로 부름)
//  쓰기: (칸 폴더에서) node mr_trace.mjs <칸 폴더> <수> …  — 칸 = src · tools · package.json 을 그 커밋에서 떠 놓은 폴더(git archive <커밋> src tools package.json | tar -x) + node_modules 이어 붙임
//  내는 것: 걸린 시간 · 수가 살아 있는 시간(act) · 칼끝 길 · 최고 · 낸 이름 · 맞음 / 칼끝이 처음 자리에서 떨어진 거리를 0.075 s 마다 · 가장 멀리 간 때 · 끝 자리
const [root, ...ks] = process.argv.slice(2);
const { MOVES } = await import(`${root}/tools/sim/motion_regress.mjs`);
for (const k of ks) {
  const r = MOVES[k](); const T = r.trail, p0 = T[0].slice(1);
  const d = (p) => Math.hypot(p[1] - p0[0], p[2] - p0[1], p[3] - p0[2]);
  let far = T[0]; for (const p of T) if (d(p) > d(far)) far = p;
  const ser = T.filter((_, i) => i % 3 === 0).map((p) => `${p[0].toFixed(2)}:${d(p).toFixed(2)}`).join(' ');
  console.log(`${k} dur ${r.dur} act ${r.act} path ${r.path} vmax ${r.vmax} disp ${r.disp} fired ${r.fired} hits [${(r.hits ?? []).join(" ")}] | 가장 멀리 ${d(far).toFixed(2)} m @ ${far[0]} s (앞 ${(far[3] - p0[2]).toFixed(2)} · 위 ${(far[2] - p0[1]).toFixed(2)} · 옆 ${(far[1] - p0[0]).toFixed(2)}) | 끝 (앞 ${(T.at(-1)[3] - p0[2]).toFixed(2)} · 위 ${(T.at(-1)[2] - p0[1]).toFixed(2)})`);
  console.log('   ' + ser);
}
