// 물리 2.0 시험 페이지 빌드 (사장님 11/25 '아까 말한 1번도 동시에 수행해' — 본판에 넣기 전에 사장님이 해 보는 하위 경로 /physics2/ · docs/strike/physics2_trial_page_2026-11-25.md)
//  12/10 부터: '지금 본판 + 걷는 빠르기 한도를 바꿔 볼 수 있는 판' (감사 12/11 02:25 KST — 걷는 한도는 숫자로 두 번 막혔으니 사장님이 느껴 보고 정하시게 · 옛 11/26 몸은 내림)
//  node tools/physics2_page/build.mjs <빈 폴더(outDir)>
//   1) 이 저장소의 게임(src · index.html · test.html · sounds.html · voices.html · public 가운데 게임이 쓰는 것)을 .tmp/physics2_src 에 베낀다 (이 가지의 src = 본판의 src)
//   2) 걷는 한도 패치(docs/strike/physics2_proto/r73/cap12_try.patch — 한도 1.2 · 뒷걸음 한도 1.1 은 그대로)의 src 몫만 그 사본에 붙인다 — 이 가지의 src 는 건드리지 않는다
//   2-2) 사본의 한도 값 한 줄을 '페이지가 고른 값'을 읽게 바꾼다 — 주소 끝 ?walk=1.1 ~ 1.4 (0.05 칸) · 화면 왼쪽 아래 귀퉁이의 값 넷을 눌러도 됨 · 고른 값은 시험판 저장에 남아 다른 화면으로 넘어가도 이어짐 · 안 고르면 1.2
//       (시험 사본에만 있는 줄 — 본판 코드에는 고르는 칸이 생기지 않는다. 1.1 이면 뒷걸음 한도와 같아져 지금 본판과 같은 걸음)
//   2-3) 첫걸음 · 멈춤 후보 패치(docs/strike/physics2_proto/r78/first_step_try.patch — 걸음 시작 문턱 walkGate · '뗀 걸음은 끝까지' stepCommit · 멈춤 stopCap)의 src 몫도 사본에 붙이고,
//       사본의 값 넉 줄을 '페이지가 고른 후보'를 읽게 바꾼다 (12/13 감사 — 첫걸음 후보를 사장님이 손으로 고르시게): 주소 끝 ?first=main · A · B · 화면 왼쪽 아래 귀퉁이의 셋을 눌러도 됨 · 안 고르면 본판
//       본판 = 지금 값(오름 한도 1.5 · 문턱 0.2 · 규칙 끔) · A = 가려는 빠르기 오름 한도 2 · B = 걸음 시작 문턱 0.1 + 뗀 걸음은 끝까지. 시험 사본에만 있는 줄 — 본판 코드에는 고르는 칸이 생기지 않는다
//   2-4) 멈춤은 첫걸음과 따로 고른다 (12/14 감사 열다섯째 답 ③ — 전의 C 칸을 가름): 주소 끝 ?stop=main · fix · 왼쪽 아래 귀퉁이의 둘 · 안 고르면 본판
//       고침 = 스틱을 줄일 때 조종 속도를 걸음 장치가 그 스텝에 다리 한도로 자른 비만큼 줄인 데서 내리기 시작(gait.js clipK — 12/13 반박 뒤 고친 꼴). 전에 C 를 골라 둔 브라우저 · 주소 ?first=C 는 B + 고침으로 읽는다
//   3) 그 사본을 vite 로 빌드해 outDir 에 낸다
//  본판 빌드(vite.config.js)와 다른 점 — 모두 이 파일 안에서 빌드 때만 한다(게임 코드에 켬/끔이 생기지 않는다):
//   - 저장 가르기: 페이지 머리에 trial_storage.js 를 그대로 넣는다 → 같은 출처의 본 게임 저장(localStorage)을 읽지도 고치지도 않는다.
//     그 바로 뒤에 지킴 글을 넣는다: 가르기가 돌지 않았으면(글이 깨졌으면) 페이지를 멈춘다 — 가르지 않은 채 게임이 뜨는 일이 없다
//   - 서비스 워커를 등록하지 않는다(설치 · 오프라인 없음) · 매니페스트 링크와 '앱으로 깔기' 메타를 뺀다(또 하나의 'Stillness' 앱으로 설치되지 않게)
//   - 탭 제목과 화면 아래 가운데에 '물리 2.0 시험판' 표시(첫 화면 · 대기실에서도 보이게) · 고르기 화면의 '← 본판으로' 글을 '← 시험판 처음으로'로
//  빌드를 멈추는 점검: 가르기 글을 가짜 저장으로 실제로 돌려 본다 · 게임 소스에 가르기가 못 막는 저장 접근(localStorage['열쇠'] 꼴 · storage 이벤트)이 있으면 멈춘다
//  배포: 본판 배포(.github/workflows/deploy.yml)가 이 가지의 정해 둔 커밋을 따로 받아 이 파일을 돌리고 결과를 public/physics2 에 둔다 — 붙이는 법은 위 문서
//  결정적: 같은 소스 → 같은 결과(시각 · 난수 없음)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const outArg = process.argv[2];
if (!outArg) { console.error('쓰는 법: node tools/physics2_page/build.mjs <빈 폴더>'); process.exit(2); }
const outDir = path.resolve(process.cwd(), outArg);
if (fs.existsSync(outDir) && fs.readdirSync(outDir).length) { console.error('시험 페이지: 낼 폴더가 비어 있지 않다 — ' + outDir); process.exit(2); }

const PATCH = 'docs/strike/physics2_proto/r73/cap12_try.patch';
const PATCH_FIRST = 'docs/strike/physics2_proto/r78/first_step_try.patch'; // 첫걸음 후보 B 의 규칙 · 멈춤 고침의 규칙(값은 아래 FIRST · STOP 이 고른 대로)
const FIRST = { def: 'main', picks: [['main', '본판'], ['A', 'A 빠르기 빨리'], ['B', 'B 발 일찍']], goAccel: { main: 1.5, A: 2 }, walkGate: { main: 0.2, B: 0.1 } }; // 첫걸음 후보: 안 고르면 본판
const STOP = { def: 'main', picks: [['main', '본판'], ['fix', '고침']] }; // 멈춤(스틱을 놓은 뒤 흘러가는 거리): 안 고르면 본판 · 첫걸음과 따로 고른다
const WALK = { def: 1.2, min: 1.1, max: 1.4, picks: [1.1, 1.2, 1.3, 1.4] }; // 걷는 한도(m/s): 안 고르면 def · 고를 수 있는 값 picks · 주소로는 min ~ max 를 0.05 칸으로
const LABEL = '물리 2.0 시험판';
const PREFIX = 'stillness.p2trial.';
const PAGES = ['index.html', 'test.html', 'sounds.html', 'voices.html'];
const PUBLIC_DIRS = ['fonts', 'sfx', 'ui'];
const PUBLIC_FILES = ['icons/tree-sword-orig-20261020-favicon-32.png', 'icons/tree-sword-orig-20261020-favicon-64.png', 'icons/tree-sword-orig-20261020-apple-touch-icon.png'];

// 0) 저장 가르기 글을 가짜 저장으로 실제로 돌려 본다 (글자가 들어 있는지만 보면 깨진 글도 통과한다 — 검토 11/25)
const storageSnippet = fs.readFileSync(path.join(here, 'trial_storage.js'), 'utf8');
{
  class Storage {
    #m = new Map();
    get length() { return this.#m.size; }
    key(i) { return [...this.#m.keys()][i] ?? null; }
    getItem(k) { return this.#m.has(String(k)) ? this.#m.get(String(k)) : null; }
    setItem(k, v) { this.#m.set(String(k), String(v)); }
    removeItem(k) { this.#m.delete(String(k)); }
    clear() { this.#m.clear(); }
  }
  const raw = { get: Storage.prototype.getItem, set: Storage.prototype.setItem, key: Storage.prototype.key, len: Object.getOwnPropertyDescriptor(Storage.prototype, 'length').get };
  const local = new Storage();
  const session = new Storage();
  const names = [];
  class BroadcastChannel { constructor(name) { names.push(name); this.name = name; } }
  raw.set.call(local, 'main.key', 'main');
  const win = { localStorage: local, sessionStorage: session };
  const box = vm.createContext({ window: win, Storage, BroadcastChannel, Object });
  vm.runInContext(storageSnippet, box, { filename: 'trial_storage.js' });
  const fail = (why) => { throw new Error('시험 페이지: 저장 가르기 글이 제대로 돌지 않는다 — ' + why); };
  if (win.__stillnessP2TrialStorage !== 'on') fail('표가 on 이 아님');
  local.setItem('k', 'v');
  if (raw.get.call(local, PREFIX + 'k') !== 'v' || raw.get.call(local, 'k') !== null) fail('setItem 이 앞붙임 열쇠로 가지 않음');
  if (local.getItem('k') !== 'v' || local.getItem('main.key') !== null) fail('getItem 이 본판 열쇠를 읽음');
  if (local.length !== 1 || local.key(0) !== 'k') fail('length · key 가 본판 열쇠를 셈');
  local.clear();
  if (raw.get.call(local, 'main.key') !== 'main' || raw.len.call(local) !== 1) fail('clear 가 본판 열쇠를 지움');
  local.removeItem('main.key');
  if (raw.get.call(local, 'main.key') !== 'main') fail('removeItem 이 본판 열쇠를 지움');
  session.setItem('s', '1');
  if (raw.get.call(session, 's') !== '1') fail('sessionStorage 까지 앞붙임');
  new win.BroadcastChannel('chan');
  if (names[0] !== PREFIX + 'chan') fail('BroadcastChannel 이름에 앞붙임이 안 붙음');
  // 저장을 아예 안 주는 브라우저: 표 'none' (가를 것이 없다)
  const win2 = { get localStorage() { throw new Error('denied'); } };
  vm.runInContext(storageSnippet, vm.createContext({ window: win2, Storage, Object }), { filename: 'trial_storage.js' });
  if (win2.__stillnessP2TrialStorage !== 'none') fail('저장이 없는 브라우저에서 표가 none 이 아님');
}

// 1) 사본
const stage = path.join(root, '.tmp', 'physics2_src');
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(path.join(root, 'src'), path.join(stage, 'src'), { recursive: true });
for (const p of PAGES) fs.copyFileSync(path.join(root, p), path.join(stage, p));
for (const d of PUBLIC_DIRS) fs.cpSync(path.join(root, 'public', d), path.join(stage, 'public', d), { recursive: true });
for (const f of PUBLIC_FILES) { fs.mkdirSync(path.dirname(path.join(stage, 'public', f)), { recursive: true }); fs.copyFileSync(path.join(root, 'public', f), path.join(stage, 'public', f)); }

// 2) 패치의 src 몫만 (패치에는 재는 도구 tools/ 몫도 들어 있다 — 시험 페이지에는 안 쓴다)
//  패치 머리는 'diff --git a/…' 꼴이거나 그 줄 없이 '--- a/…' 로 시작하는 꼴 — 둘 다 파일마다 가른다
const applySrc = (patch, tmpName) => {
  const bl = fs.readFileSync(path.join(root, patch), 'utf8').split(/^(?=diff --git |--- a\/)/m).filter((b) => /^(diff --git a\/src\/|--- a\/src\/)/.test(b));
  if (!bl.length) throw new Error('시험 페이지: 패치에 src 몫이 없다 — ' + patch);
  const srcPatch = path.join(root, '.tmp', tmpName);
  fs.writeFileSync(srcPatch, bl.join(''));
  // git 은 저장소 안 하위 폴더에서 돌리면 그 폴더 밖 길을 말없이 건너뛴다 → 뿌리에서 돌리고 사본 폴더를 길 앞에 붙인다
  execFileSync('git', ['apply', '--whitespace=nowarn', '--directory=' + path.relative(root, stage).replace(/\\/g, '/'), srcPatch], { cwd: root, stdio: 'inherit' });
  return bl;
};
const blocks = applySrc(PATCH, 'physics2_src.patch');
// 2-2) 사본의 걷는 한도 값 한 줄: 페이지 머리 글이 정한 값(window.__stillnessP2Walk)을 읽게 — 줄이 없거나 패치 값이 다르면 멈춘다
{
  const cfg = path.join(stage, 'src', 'config.js');
  const code = fs.readFileSync(cfg, 'utf8');
  const line = `  legVmax: ${WALK.def}, // 다리가 따라갈 수 있는 걷는 빠르기 한도`;
  if (code.split(line).length !== 2 || !/\n  legVback: 1\.1,/.test(code)) throw new Error('시험 페이지: 걷는 한도 패치가 붙지 않았다(src/config.js 의 legVmax · legVback 줄)');
  fs.writeFileSync(cfg, code.replace(line, `  legVmax: (globalThis.__stillnessP2Walk ?? ${WALK.def}), // [시험 사본] 다리가 따라갈 수 있는 걷는 빠르기 한도`));
}
// 2-3) 첫걸음 · 멈춤 후보: 규칙 패치를 붙이고, 사본의 값 넉 줄이 페이지 머리 글이 정한 후보(window.__stillnessP2First · __stillnessP2Stop)를 읽게 — 줄이 없으면 멈춘다
const blocksFirst = applySrc(PATCH_FIRST, 'physics2_first.patch');
{
  const cfg = path.join(stage, 'src', 'config.js');
  let code = fs.readFileSync(cfg, 'utf8');
  const swap = (line, to) => { if (code.split(line).length !== 2) throw new Error('시험 페이지: 첫걸음 후보의 값 줄을 못 찾음 — ' + line.trim()); code = code.replace(line, to); };
  swap(`  goAccel: ${FIRST.goAccel.main},`, `  goAccel: (globalThis.__stillnessP2First === 'A' ? ${FIRST.goAccel.A} : ${FIRST.goAccel.main}), // [시험 사본]`);
  swap(`  walkGate: ${FIRST.walkGate.main},`, `  walkGate: (globalThis.__stillnessP2First === 'B' ? ${FIRST.walkGate.B} : ${FIRST.walkGate.main}), // [시험 사본]`);
  swap('  stepCommit: 0,', "  stepCommit: (globalThis.__stillnessP2First === 'B' ? 1 : 0), // [시험 사본]");
  swap('  stopCap: 0,', "  stopCap: (globalThis.__stillnessP2Stop === 'fix' ? 1 : 0), // [시험 사본]");
  fs.writeFileSync(cfg, code);
}

// 2-1) 가르기가 못 막는 저장 접근이 게임 소스에 있으면 멈춘다 (메서드 호출만 돌리므로 — 검토 11/25). 가르기 글과 같은 꼴인 생사전 시험판 저장(test_storage.js)은 Storage.prototype 만 만진다
const LEAKS = [/localStorage\s*\[/, /localStorage\.(?!getItem\b|setItem\b|removeItem\b|key\b|clear\b|length\b)[A-Za-z_$]/, /Object\.(keys|entries|values|assign|getOwnPropertyNames)\(\s*(window\.|globalThis\.)?localStorage/, /\bin\s+(window\.|globalThis\.)?localStorage\b/, /delete\s+(window\.|globalThis\.)?localStorage/, /['"`]storage['"`]/, /\bonstorage\b/, /\bindexedDB\b/, /document\.cookie/];
const walkJs = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkJs(path.join(dir, e.name)) : /\.(js|mjs|html)$/.test(e.name) ? [path.join(dir, e.name)] : []));
const leaks = [];
for (const f of [...walkJs(path.join(stage, 'src')), ...PAGES.map((p) => path.join(stage, p))]) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => { for (const re of LEAKS) if (re.test(line)) leaks.push(`${path.relative(stage, f)}:${i + 1} ${re}`); });
}
if (leaks.length) throw new Error('시험 페이지: 저장 가르기가 못 막는 접근이 게임 소스에 있다 —\n  ' + leaks.join('\n  '));

// 3) 빌드
const guard = `if(!window.__stillnessP2TrialStorage){try{window.stop()}catch(e){}var d=document.documentElement;d.innerHTML='';var p=document.createElement('p');p.setAttribute('style','margin:0;padding:24px;background:#111;color:#eee;font:16px/1.6 system-ui,sans-serif');p.textContent='${LABEL}: 저장 가르기가 돌지 않아 이 페이지를 멈췄습니다. 본 게임 저장은 건드리지 않았습니다.';(document.body||d).appendChild(p);throw new Error('p2 trial: storage split did not run')}`; // 꺾쇠 글자를 쓰지 않는다(페이지 글 바꾸기가 이 글 안을 건드리지 않게)
const badge = `<div id="p2TrialBadge" aria-hidden="true" style="position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;visibility:visible!important;font:600 10px/1.2 system-ui,sans-serif;letter-spacing:.04em;color:#fff;opacity:.55;text-shadow:0 0 3px #000,0 0 3px #000">${LABEL}</div>`;
// 걷는 한도 고르기: 머리 글이 값을 정하고(주소 ?walk= → 시험판 저장 → 기본) · 왼쪽 아래 귀퉁이에 지금 값과 고를 값 넷을 둔다(누르면 주소의 다른 값은 그대로 두고 walk 만 바꿔 이 화면을 다시 연다)
const walkScript = `(function(){var D=${WALK.def},q=null,s=null;try{q=new URLSearchParams(location.search).get('walk')}catch(e){}try{s=window.localStorage.getItem('walkCap')}catch(e){}var v=parseFloat(q!=null?q:s);if(!(v>=${WALK.min}&&v<=${WALK.max}))v=D;v=Math.round(v*20)/20;try{window.localStorage.setItem('walkCap',String(v))}catch(e){}window.__stillnessP2Walk=v;document.addEventListener('DOMContentLoaded',function(){var n=document.getElementById('p2WalkNow');if(n)n.textContent=String(v);var a=document.querySelectorAll('#p2WalkPick a');for(var i=0;i<a.length;i++){try{var u=new URL(location.href);u.searchParams.set('walk',a[i].getAttribute('data-v'));a[i].setAttribute('href',u.toString())}catch(e){}if(parseFloat(a[i].getAttribute('data-v'))===v){a[i].style.opacity='1';a[i].style.textDecoration='underline'}}})})();`;
// 첫걸음 후보 고르기: 머리 글이 후보를 정하고(주소 ?first= → 시험판 저장 → 본판) · 걷는 한도 줄 위에 셋을 둔다(누르면 주소의 다른 값은 그대로 두고 first 만 바꿔 이 화면을 다시 연다)
const firstScript = `(function(){var q=null,s=null;try{q=new URLSearchParams(location.search).get('first')}catch(e){}try{s=window.localStorage.getItem('firstStep')}catch(e){}var v=q!=null?q:s;if(v==='C'){v='B';window.__stillnessP2OldC=1}if(v!=='A'&&v!=='B')v='${FIRST.def}';try{window.localStorage.setItem('firstStep',v)}catch(e){}window.__stillnessP2First=v;document.addEventListener('DOMContentLoaded',function(){var a=document.querySelectorAll('#p2FirstPick a');for(var i=0;i<a.length;i++){try{var u=new URL(location.href);u.searchParams.set('first',a[i].getAttribute('data-v'));a[i].setAttribute('href',u.toString())}catch(e){}if(a[i].getAttribute('data-v')===v){a[i].style.opacity='1';a[i].style.textDecoration='underline'}}})})();`;
const firstPick = `<div id="p2FirstPick" style="position:fixed;left:4px;bottom:42px;z-index:2147483647;visibility:visible!important;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.02em;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000"><span style="opacity:.6;pointer-events:none">첫걸음 ·</span>${FIRST.picks.map(([v, t]) => ` <a data-v="${v}" href="?first=${v}" style="color:#fff;opacity:.6;text-decoration:none;padding:7px 4px">${t}</a>`).join('')}</div>`;
const stopScript = `(function(){var q=null,s=null;try{q=new URLSearchParams(location.search).get('stop')}catch(e){}try{s=window.localStorage.getItem('stopFix')}catch(e){}var v=q!=null?q:s;if(v==null&&window.__stillnessP2OldC)v='fix';if(v!=='fix')v='${STOP.def}';try{window.localStorage.setItem('stopFix',v)}catch(e){}window.__stillnessP2Stop=v;document.addEventListener('DOMContentLoaded',function(){var a=document.querySelectorAll('#p2StopPick a');for(var i=0;i<a.length;i++){try{var u=new URL(location.href);u.searchParams.set('stop',a[i].getAttribute('data-v'));if(u.searchParams.get('first')==='C')u.searchParams.set('first','B');a[i].setAttribute('href',u.toString())}catch(e){}if(a[i].getAttribute('data-v')===v){a[i].style.opacity='1';a[i].style.textDecoration='underline'}}})})();`; // 전에 C 를 골라 둔 브라우저(저장 · 주소)는 B + 고침으로 — 멈춤을 따로 고른 적이 없을 때만
const stopPick = `<div id="p2StopPick" style="position:fixed;left:4px;bottom:69px;z-index:2147483647;visibility:visible!important;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.02em;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000"><span style="opacity:.6;pointer-events:none">멈춤 ·</span>${STOP.picks.map(([v, t]) => ` <a data-v="${v}" href="?stop=${v}" style="color:#fff;opacity:.6;text-decoration:none;padding:7px 4px">${t}</a>`).join('')}</div>`;
const walkPick = `<div id="p2WalkPick" style="position:fixed;left:4px;bottom:15px;z-index:2147483647;visibility:visible!important;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.02em;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000"><span style="opacity:.6;pointer-events:none">걷는 한도 <span id="p2WalkNow">${WALK.def}</span> m/s ·</span>${WALK.picks.map((v) => ` <a data-v="${v}" href="?walk=${v}" style="color:#fff;opacity:.6;text-decoration:none;padding:7px 4px">${v}${v === 1.1 ? '(본판)' : ''}</a>`).join('')}</div>`;
const must = (page, what, before, after) => { if (after === before) throw new Error(`시험 페이지: ${page} — ${what} 을(를) 못 고침`); return after; };
const trialPage = () => ({
  name: 'physics2-trial-page',
  enforce: 'pre',
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      const page = path.basename(ctx.filename);
      let out = html.replace(/\s*<link rel="manifest"[^>]*>(\s*<!--.*?-->)?/, '');
      if (out.includes('rel="manifest"')) throw new Error(`시험 페이지: ${page} 의 매니페스트 링크를 못 뺌`);
      out = out.replace(/\s*<meta name="(?:apple-)?mobile-web-app-capable"[^>]*>/g, '');
      out = must(page, '제목', out, out.replace(/<title>([^<]*)<\/title>/, (m, t) => `<title>${t} · ${LABEL}</title>`));
      out = must(page, '머리(저장 가르기)', out, out.replace(/<head([^>]*)>/, (m) => `${m}\n    <script>\n${storageSnippet}\n    </script>\n    <script>${guard}</script>\n    <script>${walkScript}${firstScript}${stopScript}</script>`));
      const bodyEnd = out.lastIndexOf('</body>'); // 맨 끝의 것 (앞쪽 스크립트 글 안에 같은 글자가 있어도 거기에 넣지 않는다)
      if (bodyEnd < 0) throw new Error(`시험 페이지: ${page} — 표시를 넣을 자리가 없다`);
      out = out.slice(0, bodyEnd) + `  ${stopPick}\n  ${firstPick}\n  ${walkPick}\n  ${badge}\n  ` + out.slice(bodyEnd);
      if (page === 'test.html') out = must(page, "'← 본판으로' 글", out, out.replace('← 본판으로', '← 시험판 처음으로'));
      return out;
    },
  },
  // 서비스 워커 등록을 막는다: pwa.js 가 생사전 시험판에 쓰는 '등록 안 함' 갈래를 이 빌드에서 늘 타게 한다(그 줄이 없어지면 빌드를 멈춘다)
  transform(code, id) {
    const file = id.split('?')[0].replace(/\\/g, '/');
    // 스킬 다 배운 판 (11/26 사장님 '스킬을 다 배워놨어야 테스트를 하지'): 시험 페이지는 어느 길(첫 화면 여정 · 시험 화면)로 들어가도 모든 유파의 스킬트리 칸을 배운 것으로 읽는다
    if (file.endsWith('/src/skill_tree_store.js')) {
      const head = 'export function readLearned(progress = readProgress()) {';
      if (!code.includes(head)) throw new Error('시험 페이지: src/skill_tree_store.js 에서 readLearned 머리를 못 찾음');
      return { code: code.replace(head, head + '\n  return Object.fromEntries(TREE_SCHOOLS.map((s) => [s, new Set(allNodeIds(s))])); // 물리 2.0 시험판 — 스킬 다 배운 판'), map: null };
    }
    if (!file.endsWith('/src/pwa.js')) return null;
    const mark = "import.meta.env.VITE_SAENGSA_TEST === '1'";
    if (!code.includes(mark)) throw new Error('시험 페이지: src/pwa.js 에서 서비스 워커 등록을 막을 줄을 못 찾음');
    return { code: code.replace(mark, 'true'), map: null };
  },
});

await build({
  configFile: false,
  root: stage,
  base: './',
  publicDir: path.join(stage, 'public'),
  logLevel: 'warn',
  plugins: [trialPage()],
  build: {
    outDir,
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: { input: Object.fromEntries(PAGES.map((p) => [p.replace('.html', '') === 'index' ? 'main' : p.replace('.html', ''), path.join(stage, p)])) },
  },
});

// 낸 것 점검: 네 페이지마다 가르기 글 · 지킴 글이 다른 어떤 스크립트보다 앞에 있고, 표시가 있고, 매니페스트 · 앱 메타 · 서비스 워커 등록이 없다
for (const p of PAGES) {
  const html = fs.readFileSync(path.join(outDir, p), 'utf8');
  const firstScript = html.indexOf('<script');
  const snippetAt = html.indexOf(PREFIX);
  const guardAt = html.indexOf('__stillnessP2TrialStorage){');
  const nextScript = html.indexOf('<script', guardAt);
  if (firstScript < 0 || snippetAt < firstScript || guardAt < snippetAt || html.slice(firstScript, snippetAt).includes('</script>')) throw new Error(`시험 페이지: ${p} — 저장 가르기가 첫 스크립트가 아니다`);
  if (nextScript >= 0 && nextScript < guardAt) throw new Error(`시험 페이지: ${p} — 지킴 글 앞에 다른 스크립트가 있다`);
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map((m) => m[1]);
  if (inline.length < 3 || !inline[0].includes(PREFIX) || !inline[1].includes('__stillnessP2TrialStorage') || !inline[2].includes('__stillnessP2Walk=') || !inline[2].includes('__stillnessP2First=') || !inline[2].includes('__stillnessP2Stop=')) throw new Error(`시험 페이지: ${p} — 머리의 세 스크립트(가르기 · 지킴 · 걷는 한도)를 못 찾음`);
  if (!html.includes('id="p2WalkPick"') || !html.includes('id="p2WalkNow"')) throw new Error(`시험 페이지: ${p} — 걷는 한도 고르는 칸이 없다`);
  if (!html.includes('id="p2FirstPick"')) throw new Error(`시험 페이지: ${p} — 첫걸음 후보 고르는 칸이 없다`);
  if (!html.includes('id="p2StopPick"')) throw new Error(`시험 페이지: ${p} — 멈춤 고르는 칸이 없다`);
  for (const code of inline) new vm.Script(code, { filename: p + ' (inline)' }); // 문법이 깨졌으면 여기서 멈춘다
  const badgeAt = html.lastIndexOf('id="p2TrialBadge"');
  if (badgeAt < html.indexOf('<body') || html.indexOf('</script>', badgeAt) >= 0 && html.slice(badgeAt).includes('<script')) throw new Error(`시험 페이지: ${p} — 표시가 몸(body) 끝에 있지 않다`);
  if (!html.includes(LABEL) || !html.includes('visibility:visible!important') || html.includes('rel="manifest"') || html.includes('mobile-web-app-capable')) throw new Error(`시험 페이지: ${p} 점검 실패`);
}
for (const f of ['sw.js', 'manifest.webmanifest', 'stillness-20261018.webmanifest']) if (fs.existsSync(path.join(outDir, f))) throw new Error('시험 페이지: 있으면 안 되는 파일 — ' + f);
const allFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]));
for (const f of allFiles(outDir).filter((x) => /\.(js|html)$/.test(x))) if (/serviceWorker\s*\.\s*register\s*\(/.test(fs.readFileSync(f, 'utf8'))) throw new Error('시험 페이지: 서비스 워커 등록 코드가 남았다 — ' + path.relative(outDir, f));
if (!allFiles(outDir).some((f) => /\.js$/.test(f) && fs.readFileSync(f, 'utf8').includes('__stillnessP2Walk'))) throw new Error('시험 페이지: 낸 게임 코드가 고른 걷는 한도를 읽지 않는다');
if (!allFiles(outDir).some((f) => /\.js$/.test(f) && fs.readFileSync(f, 'utf8').includes('__stillnessP2First'))) throw new Error('시험 페이지: 낸 게임 코드가 고른 첫걸음 후보를 읽지 않는다');
if (!allFiles(outDir).some((f) => /\.js$/.test(f) && fs.readFileSync(f, 'utf8').includes('__stillnessP2Stop'))) throw new Error('시험 페이지: 낸 게임 코드가 고른 멈춤을 읽지 않는다');
const bytes = allFiles(outDir).reduce((s, f) => s + fs.statSync(f).size, 0);
console.log(`물리 2.0 시험 페이지: ${outDir} · ${(bytes / 1048576).toFixed(1)} MB · 패치 src 파일 ${blocks.length} + ${blocksFirst.length} 개 · 첫걸음 후보 ${FIRST.picks.map((x) => x[0] === 'main' ? '본판' : x[0]).join(' / ')}(안 고르면 본판) · 멈춤 본판 / 고침(안 고르면 본판) · 걷는 한도 ${WALK.min} ~ ${WALK.max}(안 고르면 ${WALK.def})`);
