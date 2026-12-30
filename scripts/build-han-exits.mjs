// Opens the deck rails of the Han bridges where a ramp joins them over the water, so that the parapet and its wall
// do not close the ramp. Writes the rows of src/han-exits.js and their copy in
// public/data/han-river.json. Run after scripts/build-han-bridges.mjs.
// 램프가 다리에 합류하는 구간의 난간을 연다 (src/han-exits.js).
//   node scripts/build-han-exits.mjs [--dry-run | --check] [--out=DIR]
import fs from 'node:fs';
import path from 'node:path';
import { HAN_RIVER } from './lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { deckFrame, joinDeck } from '../public/structs/han-ramps.js';
import { decodeChunk } from '../src/chunk-decode.js';

const root = path.resolve(import.meta.dirname, '..'), out = process.argv.find(a => a.startsWith('--out='))?.slice(6);
const { floor, ceil, max, min, abs } = Math, bridges = getWorkerBridges(), found = {};
const dir = path.join(root, 'public/chunks');
for (const f of fs.readdirSync(dir).filter(f => /^c_/.test(f)).sort()) {
  const b = fs.readFileSync(path.join(dir, f));
  for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads) {
    const P = [];
    for (let i = 0; i < r.pts.length; i += 2) P.push([r.pts[i], r.pts[i + 1]]);
    const joins = joinDeck(r, P, bridges);
    if (!joins) continue;
    for (const end of [0, 1]) if (joins[end]) {
      const half = joins[end].w / 2, over = [];
      // the ramp surface lies across the rail from its first touch until its outer edge is inside
      for (const p of end ? P.slice().reverse() : P) {
        const [s, l] = deckFrame(joins[end], ...p);
        if (abs(l) - r.w / 2 > half + .6) break;
        if (abs(l) + r.w / 2 > half + .3) over.push([s, l]);
      }
      if (!over.length) continue;
      const i = bridges.indexOf(joins[end]), side = over[0][1] > 0 ? 1 : 0, s = over.map(p => p[0]);
      (found[i] ||= [[], []])[side].push([floor(min(...s)) - 2, ceil(max(...s)) + 2]);
    }
  }
}
for (const sides of Object.values(found)) sides.forEach((list, i) => {
  const join = [];
  for (const [a, b] of list.sort((p, q) => p[0] - q[0])) if (a <= join.at(-1)) join[join.length - 1] = max(b, join.at(-1)); else join.push(a, b);
  sides[i] = join;
});
const file = path.join(root, 'src/han-exits.js'), before = fs.readFileSync(file, 'utf8');
const after = before.replace(/^export const rampExits = .*$/m, 'export const rampExits = ' + JSON.stringify(found) + ';');
// The page reads the copy at the end of each packed row.
const dataFile = path.join(root, 'public/data/han-river.json'), dataBefore = fs.readFileSync(dataFile, 'utf8'), data = JSON.parse(dataBefore);
data.packed.forEach((row, i) => {
  const { gaps, ...rest } = typeof row.at(-1) === 'object' ? row.pop() : {}, more = found[i] ? { ...rest, gaps: found[i] } : rest;
  if (Object.keys(more).length) row.push(more);
});
const dataAfter = JSON.stringify(data) + '\n';
for (const i in found) console.log(HAN_RIVER.bridges[i][0], JSON.stringify(found[i]));
if (process.argv.includes('--check')) { if (before !== after || dataBefore !== dataAfter) { console.error('run node scripts/build-han-exits.mjs'); process.exit(1); } }
else if (!process.argv.includes('--dry-run')) {
  for (const [f, text] of [[file, after], [dataFile, dataAfter]]) {
    const to = out ? path.join(out, path.relative(root, f)) : f;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, text);
  }
}
