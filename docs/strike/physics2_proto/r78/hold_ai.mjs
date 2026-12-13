// hold_ai.mjs — (재기만 · 임시 칸에서만 쓰는 감싸개 · 감사 12/13 공짜 실험 (가)) AI 가 앞으로 밀기 시작하면 그 밀기를 적어도 hold 초 이어 가게 한다.
//  ai.update 가 조종 입력(f.move)을 적은 바로 뒤에 앞 몫만 붙잡는다 — 옆 몫 · 공격 · 물리는 그대로. 게임 코드는 안 건드림(이 감싸개는 재는 대본 안에서만 산다).
export function holdForward(g, hold) {
  if (!(hold > 0)) return;
  for (const [ai, f] of [[g.ai2, g.player], [g.ai, g.enemy]]) {
    if (!ai?.update) continue;
    const u = ai.update.bind(ai); const st = { t: 0, y: 0 };
    ai.update = (dt, ...a) => {
      const r = u(dt, ...a); const y = f.move.y;
      if (st.t > 0) { st.t -= dt; if (y < st.y) f.move.y = st.y; else st.y = y; } // 붙잡는 동안: 앞 몫이 줄면 처음 값으로
      else if (y > 0.3 && f.state === 'stand') { st.t = hold; st.y = y; } // 앞으로 밀기 시작(스틱 앞 몫 0.3 넘음 — point_fight 의 '앞으로 가려 함'과 같은 문턱)
      return r;
    };
  }
}
