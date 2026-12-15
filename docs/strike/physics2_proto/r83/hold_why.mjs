// hold_why.mjs — (재기만 · 감사 12/15 스물셋째 과제) r78/hold_ai.mjs 의 감싸개(앞 밀기를 시작하면 hold 초 동안 앞 몫이 줄지 않게 붙잡음)를 '까닭 하나씩만 덮는' 꼴로.
//  감싸개의 셈(창이 열리는 문턱 0.3 · 창 길이 hold · 줄면 처음 값으로)은 hold_ai.mjs 와 글자까지 같고, 덮을지 말지만 그 스텝의 까닭으로 가른다. COVER=all 이면 hold_ai.mjs 와 같은 감싸개 · none 이면 세기만(판은 그대로).
//  까닭 = 그 스텝 moveFeet 에서 앞 몫 fwd 를 마지막 부호 칸(앞 + · 섬 0 · 물러남 −)으로 옮긴 줄(그 뒤 줄들은 같은 부호 칸에 머묾 — 울타리 줄임 같은 것). 그 줄이 간 보기의 'fwd = toStick(v)' 이면 v 에도 같은 가름을 해 ':v줄' 을 붙임.
//  열쇠 글 = '<부호 칸 pos|zero|neg>|<줄>[:v<줄>]|<들어올 때 mode.phase>'. 줄 번호는 재는 칸의 src/ai.js 것.
const mk = () => { const st = { val: 0, ln: [], vl: [] }; return { st, p: new Proxy({}, { get: () => st.val, set: (_, k, x) => { st.ln.push(+k); st.vl.push(x); st.val = x; return true; } }) }; };
globalThis.__whyMk = (ai) => { const w = (ai.__why ??= { F: mk(), V: mk(), n: 0 }); w.n++; w.F.st.val = 0; w.F.st.ln.length = 0; w.F.st.vl.length = 0; w.V.st.val = undefined; w.V.st.ln.length = 0; w.V.st.vl.length = 0; w.at = `${ai.mode}.${ai.mode === 'attack' ? ai.phase : ''}`; return w.F.p; };
globalThis.__whyMkV = (ai) => ai.__why.V.p;
const cl = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const runFirst = (st, fin) => { let j = st.ln.length - 1; if (j < 0) return 0; while (j > 0 && cl(st.vl[j - 1]) === fin) j--; return st.ln[j]; };
export function whyKey(ai, n0, y) {
  const w = ai.__why; if (!w || w.n === n0) return 'noFeet|';
  const F = w.F.st, fin = cl(F.val); if (fin !== cl(y)) return `post|${w.at}`;
  let key = `${runFirst(F, fin)}`;
  if (+key === globalThis.__whyInfo?.vLast && w.V.st.ln.length) key += `:v${runFirst(w.V.st, cl(w.V.st.val))}`;
  return `${key}|${w.at}`;
}
//  COVER 글: 쉼표로 이은 것 가운데 하나라도 맞으면 덮음 · 한 토막은 '&' 로 이은 것이 다 맞아야 함. 낱말: all · none · le0(0 이하) · pos · zero · neg · K<줄[:v줄] 머리> · M<mode.phase 머리> · !<낱말>(아님)
export function coverFn(spec) {
  if (!spec || spec === 'none') return null;
  const atom = (t) => { if (t[0] === '!') { const f = atom(t.slice(1)); return (c, k, m) => !f(c, k, m); } if (t === 'all') return () => true; if (t === 'le0') return (c) => c !== 'pos'; if (['pos', 'zero', 'neg'].includes(t)) return (c) => c === t; if (t[0] === 'K') return (c, k) => k === t.slice(1) || k.startsWith(`${t.slice(1)}:`); if (t[0] === 'M') return (c, k, m) => m.startsWith(t.slice(1)); throw new Error(`COVER 낱말 모름: ${t}`); };
  const ors = spec.split(',').map((o) => o.split('&').map(atom));
  return (c, k, m) => ors.some((ands) => ands.every((f) => f(c, k, m)));
}
export function holdWhy(g, hold, spec, W) {
  const cover = coverFn(spec); const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  for (const [ai, f] of [[g.ai2, g.player], [g.ai, g.enemy]]) {
    if (!ai?.update) continue;
    const u = ai.update.bind(ai); const st = { t: 0, y: 0 };
    ai.update = (dt, ...a) => {
      const n0 = ai.__why?.n ?? 0;
      const r = u(dt, ...a); const y = f.move.y; W.steps++;
      if (!(hold > 0)) return r;
      if (st.t > 0) {
        st.t -= dt; W.win++;
        if (y < st.y) {
          const c = y > 0 ? 'pos' : y < 0 ? 'neg' : 'zero'; const [k, m] = whyKey(ai, n0, y).split('|');
          bump(W.by, `${c}|${k}|${m}`);
          if (cover && cover(c, k, m)) { f.move.y = st.y; W.held++; }
        } else st.y = y;
      } else if (y > 0.3 && f.state === 'stand') { st.t = hold; st.y = y; W.starts++; }
      return r;
    };
  }
}
