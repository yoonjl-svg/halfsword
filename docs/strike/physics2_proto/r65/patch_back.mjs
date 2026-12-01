// 실험 칸 고침 — 뒷걸음 한도를 걷는 한도와 따로 (선임의 재기 · 본판 고침 아님)
import fs from 'fs';
const [root, vmax] = process.argv.slice(2);
let c = fs.readFileSync(root + '/src/config.js', 'utf8');
const a = "  legVmax: 1.1, //";
if (!c.includes(a)) throw new Error('config anchor');
c = c.replace(a, `  legVback: 1.1, // 뒷걸음 한도(시험 칸) — 가려는 속도의 뒤 몫은 이 값 × 다리 힘 몫까지\n  legVmax: ${vmax}, //`);
fs.writeFileSync(root + '/src/config.js', c);
let g = fs.readFileSync(root + '/src/gait.js', 'utf8');
const b = "      if (sp > vmax) want.multiplyScalar(vmax / sp);\n";
if (g.split(b).length !== 2) throw new Error('gait anchor');
g = g.replace(b, b + `      { // 뒷걸음 한도 (시험 칸): 가려는 속도의 뒤 몫은 걷는 한도와 따로 legVback 까지 — 앞으로만 빨라진다. 박찬 뒷걸음은 뒷걸음 한도 × 박찬 배율
        const r = GAIT.legVback / GAIT.legVmax, lv = this.legV();
        const vb = Math.max(this.legVRun() - lv * (1 - r), this.fastK > 1 && this.kickNow() ? lv * r * (GAIT.digV / GAIT.moveSpeed) : 0);
        const wfb = want.x * fwd.x + want.z * fwd.z;
        if (wfb < -vb) want.addScaledVector(fwd, -vb - wfb);
      }
`);
fs.writeFileSync(root + '/src/gait.js', g);
console.log('ok', root, vmax);
