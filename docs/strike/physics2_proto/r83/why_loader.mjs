// why_loader.mjs — (재기만 · 감사 12/15 스물셋째 과제) AI 발 뜻(src/ai.js moveFeet)의 앞 몫 fwd 를 '어느 줄이 적었나' 꼬리표와 함께 읽는 장치.
//  게임 파일은 디스크에서 그대로 — 재는 대본이 node 의 모듈 읽기 갈고리(module.register)로 src/ai.js 를 읽는 그때만 글자를 바꿔 넘긴다:
//   moveFeet 안의 지역 변수 fwd → __F[줄 번호] · 간 보기 걸음의 빠르기 v → __V[줄 번호] (둘 다 값을 그대로 돌려주고 적힌 줄만 따로 적는 Proxy — 셈은 그대로 · hold_why.mjs 가 만든다)
//  같은 셈임은 대본이 잰다: COVER=none 으로 돌린 판의 값이 감싸개 없는 판과 글자까지 같아야 함.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export function transform(src) {
  const L = src.split('\n');
  const a = L.findIndex((l) => /^  moveFeet\(dt, d\) \{/.test(l));
  const b = L.findIndex((l, i) => i > a && l.includes('me.move.set(clamp(side * mv'));
  const d0 = L.findIndex((l, i) => i > a && i < b && /^\s*let fwd = 0;/.test(l));
  const v0 = L.findIndex((l, i) => i > a && i < b && /^\s*let v = clamp\(err \* 1\.6/.test(l));
  const v1 = L.findIndex((l, i) => i > v0 && i < b && /^\s*fwd = toStick\(v\);/.test(l));
  if (a < 0 || b < 0 || d0 < 0 || v0 < 0 || v1 < 0) throw new Error('why_loader: moveFeet 의 꼴이 달라짐');
  const id = (name) => new RegExp(`(?<![.\\w$])${name}(?![\\w$]|\\s*:)`, 'g');
  for (let i = a + 1; i <= b; i++) {
    const N = i + 1; let s = L[i];
    if (i === v0) s = s.replace('let v = ', `const __V = globalThis.__whyMkV(this); __V[${N}] = `);
    if (i >= v0 && i <= v1) { const head = i === v0 ? s.slice(0, s.indexOf(`__V[${N}] = `) + `__V[${N}] = `.length) : ''; s = head + s.slice(head.length).replace(id('v'), `__V[${N}]`); }
    if (i === d0) s = s.replace('let fwd = 0;', `const __F = globalThis.__whyMk(this);`);
    else s = s.replace(id('fwd'), `__F[${N}]`);
    L[i] = s;
  }
  L.push(`globalThis.__whyInfo = { first: ${a + 1}, last: ${b + 1}, vFirst: ${v0 + 1}, vLast: ${v1 + 1} };`);
  return L.join('\n');
}
export async function load(url, context, nextLoad) {
  if (!url.split('?')[0].endsWith('/src/ai.js')) return nextLoad(url, context);
  return { format: 'module', shortCircuit: true, source: transform(readFileSync(fileURLToPath(url.split('?')[0]), 'utf8')) };
}
