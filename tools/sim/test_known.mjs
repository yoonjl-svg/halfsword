// 단위 시험 + 아는 깨짐 대조 (11/29 감사 N-045): node --test 로 tools/sim/*.test.mjs 를 모두 돌리고(출력은 그대로 흘림),
//  맨 위 단계의 실패한 시험 이름이 tools/sim/known_failing.tsv 의 목록과 같으면 끝 코드 0 · 새로 깨지거나 새로 고쳐지면 1.
//  사용: npm test  (그대로의 node --test 는 npm run test:raw)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const files = fs.readdirSync(path.join(ROOT, 'tools/sim')).filter((f) => f.endsWith('.test.mjs')).sort().map((f) => path.join('tools/sim', f));
const r = spawnSync(process.execPath, ['--test', '--test-concurrency=2', ...files], { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
const failed = new Set((r.stdout || '').split('\n').filter((l) => /^not ok \d+ - /.test(l)).map((l) => l.replace(/^not ok \d+ - /, '')));
const known = new Map(fs.readFileSync(path.join(ROOT, 'tools/sim/known_failing.tsv'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [file, kind, ...name] = l.split('\t'); return [name.join('\t'), { file, kind }]; }));
const fresh = [...failed].filter((n) => !known.has(n));
const fixed = [...known.keys()].filter((n) => !failed.has(n));
console.log(`\n# 아는 깨짐 대조: 실패 ${failed.size} · 목록 ${known.size} · 새로 깨짐 ${fresh.length} · 새로 고쳐짐 ${fixed.length}`);
for (const n of fresh) console.log(`# 새로 깨짐: ${n}`);
for (const n of fixed) console.log(`# 새로 고쳐짐: ${known.get(n).file} · ${n}`);
if (r.status !== 0 && failed.size === 0) { console.log('# node --test 가 실패 이름 없이 끝남 — 실패로 봄'); process.exit(1); }
process.exit(fresh.length || fixed.length ? 1 : 0);
