// dist 크기 견주기: 전체 · 가장 큰 파일 셋 · PWA 미리 받기 목록 합 (pwa-build.json)
import fs from 'node:fs'; import path from 'node:path';
const walk = (d, p = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), p + e.name + '/') : [[p + e.name, fs.statSync(path.join(d, e.name)).size]]);
for (const t of process.argv.slice(2)) {
  const f = walk(path.join(t, 'dist')); const tot = f.reduce((a, [, s]) => a + s, 0);
  const pwa = JSON.parse(fs.readFileSync(path.join(t, 'dist/pwa-build.json')));
  f.sort((a, b) => b[1] - a[1]);
  console.log(path.basename(t), 'files', f.length, 'total', tot, 'pwa', pwa.files, pwa.totalBytes, 'top3', f.slice(0, 3).map(([n, s]) => `${n}=${s}`).join(' '));
}
