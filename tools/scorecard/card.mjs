// card.mjs — 한 부름으로 성적표 한 장을 내고, 바탕과 견줘 '섬 / 안 섬'을 말한다 (줄의 목록 = rows.mjs · 값을 읽는 함수 = read.mjs · 설정 = cfg.mjs)
//  node tools/scorecard/card.mjs run   --layer=fast|full|watch --out=<폴더> [--root=<재는 칸 뿌리>] [--cfg=GAIT.goAccel=2,…] [--jobs=4] [--only=<묶음 또는 파일,…>] [--dry]   (끊기면 같은 부름으로 남은 일만)
//  node tools/scorecard/card.mjs read  --out=<폴더>                                 → 성적표 한 장 (바탕 없이 값만)
//  node tools/scorecard/card.mjs judge --base=<바탕 폴더> --out=<후보 폴더> [--anybase]   → 줄마다 바탕 → 후보 · 테두리 · 섬 / 안 섬 / 안 잼 · 끝에 판정 한 줄 (끝 코드 0 섬 · 1 안 섬 · 2 안 잰 문이 있음 · 3 견줄 수 없는 폴더)
//  node tools/scorecard/card.mjs adopt --layer=full --from=<옛 폴더> --out=<새 폴더> [--root=<칸>]   → 옛 원본을 옮겨 새 일만 재게 함 (README '옮긴 원본')
//  node tools/scorecard/card.mjs id    [--root=<칸>]                                 → 그 몸의 커밋과 src 지문
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, openSync, closeSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, appendFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, JOBS, LEAN, ROWS } from './rows.mjs';
import * as READ from './read.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const sha = (s, n = 12) => createHash('sha256').update(s).digest('hex').slice(0, n);
export const rowsPrint = () => sha(readFileSync(join(HERE, 'rows.mjs')));
export const layerPrint = (layer) => sha(JSON.stringify(JOBS[layer]));

/** 재는 몸: 커밋 + src/ 파일 모두의 지문 (커밋이 달라도 src 가 같으면 같은 몸 · 고친 채 안 올린 것도 지문이 잡음) */
export function bodyId(root) {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  const src = join(root, 'src'), h = createHash('sha256');
  for (const f of walk(src)) h.update(relative(src, f)).update('\0').update(readFileSync(f)).update('\0');
  let commit = '모름'; try { commit = execFileSync('git', ['-C', root, 'rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* 깃 아님 */ }
  return { commit, src: h.digest('hex').slice(0, 12) };
}

// ── 자 ──────────────────────────────────────────────────────────────────────
export const upLimit = (a) => Math.floor(a + 2 + 2 * Math.sqrt(2 * a + 1) + 1e-9);
export const downLimit = (a) => { let b = 0; while (upLimit(b) < a) b++; return b; };
const hitNum = (v, id) => { if (!Number.isFinite(v)) throw new Error(`${id}: 바탕의 흩어짐이 없음`); return v; };
/** 자 → 테두리 [아래, 위] (없는 쪽은 null) */
export function limits([kind, x, id], a, A = {}) {
  switch (kind) {
    case 'up': return [null, upLimit(a)];
    case 'down': return [downLimit(a), null];
    case 'both': return [downLimit(a), upLimit(a)];
    case 'zero': return [null, 0];
    case 'absup': return [null, a + x];
    case 'absdown': return [a - x, null];
    case 'abs': return [a - x, a + x];
    case 'pct': return [a * (1 - x), a * (1 + x)];
    case 'pctdown': return [a * (1 - x), null];
    case 'se2down': return [a - 2 * Math.SQRT2 * hitNum(A[id], id) / Math.sqrt(x), null];
    default: throw new Error(`모르는 자 ${kind}`);
  }
}
/** 한 줄의 판정: { state 섬|안 섬|안 잼|–, lean 기움, lim 테두리, gain 과녁이 나아진 크기(자의 단위) } */
export function judgeRow(row, a, b, A = {}) {
  const out = { state: '–', lean: false, lim: null, gain: null, aim: null };
  if (Number.isNaN(a) || Number.isNaN(b)) return { ...out, state: row.rule ? '안 잼' : '–' }; // 셈이 안 된 값은 안 잰 것
  if (row.rule) {
    if (b == null || (a == null && row.rule[0] !== 'zero')) out.state = '안 잼';
    else if (row.rule[0] === 'same') out.state = a === b ? '섬' : '안 섬';
    else {
      const [lo, hi] = limits(row.rule, a ?? 0, A); out.lim = [lo, hi];
      out.state = (lo == null || b >= lo - 1e-9) && (hi == null || b <= hi + 1e-9) ? '섬' : '안 섬';
      if (out.state === '섬' && row.rule[0] !== 'zero') out.lean = (hi != null && b - a > LEAN * (hi - a) + 1e-9) || (lo != null && a - b > LEAN * (a - lo) + 1e-9);
    }
  }
  if (row.goal && a != null && b != null) {
    const d = row.goal === 'more' ? b - a : a - b; let u = row.unit;
    if (u == null) { const [lo, hi] = limits(row.rule, a); u = hi != null ? hi - a : a - lo; }
    out.gain = d / u;
    if (row.aim != null) { out.aim = Math.min(row.aim, 2 * a - limits(row.rule, a)[1] - 1); out.hit = b <= out.aim; }
  }
  return out;
}
/** 성적표 둘 → 판정. 안 잰 문이 하나라도 있으면 '섬'이라 하지 않는다 (안 선 문이 있으면 그것만으로 '안 섬') */
export function judge(layer, A, B) {
  const rows = ROWS[layer].map((row) => ({ row, a: A[row.id], b: B[row.id], ...judgeRow(row, A[row.id], B[row.id], A) }));
  const n = (s) => rows.filter((x) => x.state === s).length, G = rows.filter((x) => x.gain != null);
  const s = { fails: n('안 섬'), missing: n('안 잼'), pass: n('섬'), leans: rows.filter((x) => x.lean).length, better: G.filter((x) => x.gain > 1).length, gain: +G.reduce((q, x) => q + x.gain, 0).toFixed(2) };
  return { rows, ...s, verdict: s.fails ? '안 섬' : s.missing ? '아직 모름(안 잰 문 있음)' : '섬' };
}
/** 차례의 열쇠: 안 선 문의 수 → 기운 문의 수 → 자 밖으로 나아진 과녁 줄의 수 → 과녁 바뀜의 합(자의 단위) */
export const byRank = (p, q) => p.fails - q.fails || p.missing - q.missing || p.leans - q.leans || q.better - p.better || q.gain - p.gain;

// ── 돌림 ─────────────────────────────────────────────────────────────────────
const metaOf = (dir) => { try { return JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')); } catch { return null; } };
/** 한 층의 일을 나란히 돌림. 끝난 일(낼 파일이 있음)은 건너뜀 · 다른 몸 · 다른 설정 · 다른 목록으로 잰 폴더에는 이어 재지 않음 */
export async function run({ layer, out, root, cfg = '', jobs = 4, only = null, dry = false, log = console.error }) {
  root = realpathSync(resolve(root)); out = resolve(out);
  const want = { layer, ...bodyId(root), cfg, jobs: layerPrint(layer) }, had = metaOf(out);
  if (had) for (const k of ['layer', 'src', 'cfg', 'jobs']) if (had[k] !== want[k]) throw new Error(`${out}: 앞서 잰 것과 ${k} 가 다름 (${had[k]} ≠ ${want[k]}) — 새 폴더로`);
  const todo = JOBS[layer].filter((j) => (!only || only.includes(j.g) || only.includes(j.f)) && !existsSync(join(out, j.f)));
  const est = todo.reduce((s, j) => s + j.t, 0) / 60;
  log(`# ${layer} 층 · 몸 ${want.commit} (src ${want.src}) · 설정 ${cfg || '없음'} · 남은 일 ${todo.length} / ${JOBS[layer].length} · 어림 ${(est / jobs).toFixed(0)} 분(코어 ${est.toFixed(0)} 분)`);
  if (dry) { for (const j of todo) log(`${j.f}  ←  ${j.sh ?? `${j.sim ? `tools/sim/${j.sim}` : `probes/${j.probe}`}.mjs ${j.a.join(' ')}`}`); return true; }
  mkdirSync(out, { recursive: true }); if (!had) writeFileSync(join(out, 'meta.json'), JSON.stringify(want));
  const t0 = Date.now(), bad = [];
  const one = (j) => new Promise((done) => {
    const f = join(out, j.f), tmp = `${f}.tmp`, sub = (x) => String(x).replaceAll('{root}', root).replaceAll('{out}', tmp), set = [cfg, j.cfg].filter(Boolean).join(',');
    mkdirSync(dirname(f), { recursive: true }); rmSync(tmp, { force: true });
    const env = { ...process.env, ...j.env, ...(set ? { SCORE_ROOT: root, SCORE_CFG: set, NODE_OPTIONS: `--import ${pathToFileURL(join(HERE, 'cfg.mjs')).href}` } : {}) };
    const err = openSync(`${f}.err`, 'w'), std = openSync(j.out ? `${f}.log` : tmp, 'w'), t1 = Date.now();
    const p = j.sh ? spawn('bash', ['-c', j.sh], { cwd: root, env, stdio: ['ignore', std, err] })
      : spawn(process.execPath, [j.sim ? join(root, 'tools/sim', `${j.sim}.mjs`) : join(HERE, 'probes', `${j.probe}.mjs`), ...j.a.map(sub)], { cwd: root, env, stdio: ['ignore', std, err] });
    p.on('close', (code) => {
      closeSync(err); closeSync(std);
      const e = readFileSync(`${f}.err`, 'utf8'), why = !j.sh && code !== 0 ? `끝 코드 ${code}` : !existsSync(tmp) || !readFileSync(tmp).length ? '낸 것 없음' : set && !e.includes(`cfg: ${set}`) ? '설정이 안 걸림' : null; // (npm test 는 아는 깨짐 때문에 1 로 끝날 수 있어 글로 봄)
      if (why) { bad.push(j.f); log(`안 끝남: ${j.f} — ${why} (${f}.err)`); } else { renameSync(tmp, f); rmSync(`${f}.err`); rmSync(`${f}.log`, { force: true }); appendFileSync(join(out, 'time.tsv'), `${j.f}\t${((Date.now() - t1) / 1000).toFixed(1)}\n`); }
      done();
    });
  });
  const pool = async (list) => { const q = [...list].sort((a, b) => b.t - a.t); await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) await one(q.shift()); })); };
  await pool(todo.filter((j) => !j.last)); await pool(todo.filter((j) => j.last)); // 시험 · 관문은 맨 뒤에
  log(`# 끝 · ${((Date.now() - t0) / 60000).toFixed(1)} 분 · 못 끝낸 일 ${bad.length}`);
  return bad.length === 0;
}

/** 바탕으로 쓸 수 있는 폴더인가: 못박은 본판의 src 이고 걸린 설정이 없음 (설정은 src 지문에 안 잡히므로 따로 봄) */
export const pinned = (meta) => meta.src === BASE.src && !meta.cfg;
/** 견줄 수 있는 짝인가 — 아니면 까닭 (층 · 일의 목록 · 바탕의 몸) */
export function mismatch(a, b, anybase = false) {
  if (a.layer !== b.layer) return `층이 다름(${a.layer} ≠ ${b.layer})`;
  for (const [m, who] of [[a, '바탕'], [b, '후보']]) if (m.jobs !== layerPrint(m.layer)) return `${who} 폴더를 잰 일의 목록이 지금 rows.mjs 와 다름(${m.jobs} ≠ ${layerPrint(m.layer)}) — 다시 잴 것`;
  return anybase || pinned(a) ? null : `바탕(src ${a.src} · 설정 ${a.cfg || '없음'})이 못박은 본판(${BASE.commit} · src ${BASE.src} · 설정 없음)이 아님 — 옛 판정을 다시 낼 때만 --anybase`;
}

/** 폴더 → { meta, vals: { 줄 id: 값 | null(안 잼) } }. 묶음의 파일이 하나라도 없으면 그 줄은 안 잰 것 */
export function read(out) {
  out = resolve(out); const meta = metaOf(out); if (!meta) throw new Error(`${out}: meta.json 없음`);
  const vals = {};
  for (const row of ROWS[meta.layer]) {
    const F = JOBS[meta.layer].filter((j) => [row.g].flat().includes(j.g)).map((j) => join(out, j.f));
    if (!F.length) throw new Error(`${row.id}: 묶음 ${row.g} 이 없음`);
    if (!F.every((f) => existsSync(f))) { vals[row.id] = null; continue; }
    const [fn, ...a] = row.read; vals[row.id] = READ[fn](F, ...a);
  }
  return { meta, vals };
}

/** 옛 폴더의 원본을 지금 목록의 새 폴더로 옮김 — 일의 목록에 줄이 더해졌을 때만 씀. 옛 일의 뜻이 그대로인지와 몇 일을 다시 돌려 글자가 같은지는 부르는 이가 봄 (README '옮긴 원본') */
export function adopt({ layer, from, out, root, note = '' }) {
  from = resolve(from); out = resolve(out); const old = metaOf(from), me = bodyId(realpathSync(resolve(root)));
  if (!old || old.layer !== layer || old.src !== me.src || old.cfg) throw new Error(`${from}: 옮길 수 없음(층과 src 지문이 재는 칸과 같고 걸린 설정이 없어야 함)`);
  if (metaOf(out)) throw new Error(`${out}: 이미 잰 폴더`);
  const F = JOBS[layer].map((j) => j.f).filter((f) => existsSync(join(from, f)));
  for (const f of F) { mkdirSync(dirname(join(out, f)), { recursive: true }); copyFileSync(join(from, f), join(out, f)); }
  writeFileSync(join(out, 'meta.json'), JSON.stringify({ layer, ...me, cfg: '', jobs: layerPrint(layer), note: `옮긴 원본 ${F.length} / ${JOBS[layer].length} 일(${old.commit} · 옛 목록 ${old.jobs})${note ? ` · ${note}` : ''}` }));
  return F.length;
}

// ── 찍기 ─────────────────────────────────────────────────────────────────────
const KO = { fast: '빠른 층', full: '온 층', watch: '지켜보는 줄' };
const show = (v) => (v == null ? '안 잼' : typeof v === 'number' ? String(+v.toFixed(3)) : v);
const lim = (l) => (!l ? '' : l[0] == null ? `${show(l[1])} 이하` : l[1] == null ? `${show(l[0])} 이상` : `${show(l[0])} ~ ${show(l[1])}`);
const body = (m) => `커밋 ${m.commit} · src 지문 ${m.src} · 걸린 설정 ${m.cfg || '없음'}${m.note ? ` · ${m.note}` : ''}`;
export function cardText({ meta, vals }) {
  const L = [`# 성적표 — ${KO[meta.layer]}`, `- 잰 몸: ${body(meta)}`, `- 줄의 목록 지문 ${rowsPrint()} (tools/scorecard/rows.mjs)`, '', '| 장 | 몸 | 줄 | 값 |', '|---|---|---|---|'];
  for (const r of ROWS[meta.layer]) L.push(`| ${r.sheet} | ${r.body} | ${r.name} | ${show(vals[r.id])} |`);
  return L.join('\n');
}
export function judgeText(A, B) {
  const J = judge(B.meta.layer, A.vals, B.vals), off = !pinned(A.meta);
  const L = [`# 판정 — ${KO[B.meta.layer]}`, `- 바탕: ${body(A.meta)}${off ? ` · **못박은 본판(${BASE.commit} · ${BASE.src})이 아님**` : ' · 못박은 본판'}`, `- 후보: ${body(B.meta)}`, `- 줄의 목록 지문 ${rowsPrint()} (tools/scorecard/rows.mjs)`, '', '| | 장 | 몸 | 줄 | 바탕 → 후보 | 테두리 | 과녁(자의 단위) |', '|---|---|---|---|---|---|---|'];
  for (const x of J.rows) L.push(`| ${x.state === '안 섬' ? '**안 섬**' : x.state}${x.lean ? ' · 기움' : ''} | ${x.row.sheet} | ${x.row.body} | ${x.row.id} ${x.row.name} | ${show(x.a)} → ${show(x.b)} | ${x.row.rule?.[0] === 'same' ? '같음' : lim(x.lim)} | ${x.gain == null ? '' : (x.gain > 0 ? '+' : '') + x.gain.toFixed(2)}${x.aim == null ? '' : ` · 과녁 ${x.aim} 이하 ${x.hit ? '**닿음**' : '안 닿음'}`} |`);
  L.push('', `**판정: ${J.verdict}** — 선 문 ${J.pass} · 안 선 문 ${J.fails} · 안 잰 문 ${J.missing} · 기운 문 ${J.leans} · 자 밖으로 나아진 과녁 ${J.better} · 과녁 바뀜의 합 ${J.gain}`);
  return { J, text: L.join('\n') };
}

// ── 부름 ─────────────────────────────────────────────────────────────────────
export const parseArgs = (argv) => Object.fromEntries(argv.map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/s); return m ? [m[1], m[2] ?? true] : [a, true]; }));
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, ...rest] = process.argv.slice(2), o = parseArgs(rest), root = o.root ?? join(HERE, '../..');
  if (mode === 'id') { const b = bodyId(realpathSync(resolve(root))); console.log(`커밋 ${b.commit} · src 지문 ${b.src}${b.src === BASE.src ? ' · 못박은 본판' : ''}`); }
  else if (mode === 'run' && JOBS[o.layer] && o.out) {
    const ok = await run({ layer: o.layer, out: o.out, root, cfg: o.cfg ?? '', jobs: +(o.jobs ?? 4), only: o.only ? o.only.split(',') : null, dry: !!o.dry });
    if (!o.dry) console.log(cardText(read(o.out))); process.exitCode = ok ? 0 : 1;
  } else if (mode === 'read' && o.out) console.log(cardText(read(o.out)));
  else if (mode === 'adopt' && JOBS[o.layer] && o.from && o.out) console.log(`옮김 ${adopt({ layer: o.layer, from: o.from, out: o.out, root, note: o.note })}`);
  else if (mode === 'judge' && o.base && o.out) {
    const A = read(o.base), B = read(o.out), no = mismatch(A.meta, B.meta, !!o.anybase); if (no) { console.error(no); process.exit(3); }
    const { J, text } = judgeText(A, B); console.log(text); process.exitCode = J.fails ? 1 : J.missing ? 2 : 0;
  } else { console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 7).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exitCode = 2; }
}
