import { readFileSync } from 'node:fs';
const T = 1 / 120; const f = (x) => x == null ? '-' : x;
for (const sc of ['s', 'w', 'back', 'fallE', 'fallP', 'deep', 'mut', 'push']) for (const w of ['rapier', 'longsword']) {
  const line = [sc, w];
  for (const c of ['base', 'try']) {
    let J; try { J = JSON.parse(readFileSync(`out/${c}_${w}_${sc}.json`)); } catch { line.push(c + ':none'); continue; }
    const H = J.runs.filter((r) => r.hitK != null); const I = J.cols.indexOf('L');
    const Lm = (r) => Math.max(0, ...r.tr.map((t) => t[I] ?? 0));
    const stuck = H.filter((r) => Lm(r) >= 0.03);
    const deep20 = H.filter((r) => Lm(r) >= 0.2).length;
    const in2 = H.filter((r) => r.lastIn != null && r.lastIn > 240).length; const in1 = H.filter((r) => r.lastIn != null && r.lastIn > 120).length;
    const cut2 = H.filter((r) => r.lastCut != null && r.lastCut > 240).length;
    const tap2 = H.filter((r) => r.tapEnd == null || r.tapEnd > 240).length;
    const tapMax = Math.max(0, ...H.map((r) => r.tapEnd ?? 999));
    const dHT = Math.max(0, ...H.map((r) => r.dHT ?? 0));
    const wn = H.map((r) => r.wounds.length); const sev = H.flatMap((r) => r.wounds.map((x) => x.sev ?? 0));
    const multi = H.filter((r) => r.wounds.length >= 2).length; const sevSum = sev.reduce((a, b) => a + b, 0);
    const pushed = H.filter((r) => r.relK != null).length; const eW = H.filter((r) => r.woundsE.length).length;
    const ldrop = H.filter((r) => r.dropK != null).length;
    line.push(`${c}: hit ${H.length} st ${stuck.length} d20 ${deep20} Lmed ${(stuck.map(Lm).sort((a, b) => a - b)[stuck.length >> 1] ?? 0).toFixed(3)} in>1s ${in1} in>2s ${in2} cut>2s ${cut2} tap>2s ${tap2} tapMax ${(tapMax * T).toFixed(2)} dHT ${dHT.toFixed(3)} wounds ${wn.reduce((a, b) => a + b, 0)} multi ${multi} sevSum ${sevSum.toFixed(2)} relPush ${pushed} Ehit ${eW} drop ${ldrop}`);
  }
  console.log(line.join(' | '));
}
