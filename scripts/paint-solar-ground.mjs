// Ground of the solar parks: the 10 m ground classes of public/korea/sg_*.bin get "bare soil" (class 9, land cover 12 in the game) inside the outlines of
//   data/energy/solar-parks.json, so that woods, fields and stone walls of the older satellite map (2021) make room for the rows of public/nature/solar-parks.js.
// Mapped school grounds, courts, plazas and car parks inside an outline keep their class. Water is never changed: the game skips these classes there.
// Run it again after scripts/build-korea-school-grounds.py. Usage: node scripts/paint-solar-ground.mjs [--check]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { across } from '../public/nature/solar-parks.js';
import { box } from './bake-solar-parks.mjs';
const N = 1600, CELL = 10, MACRO = 16000, SOIL = 9, OVER = new Set([0, 3, 8, 10]), { ceil, floor, max, min } = Math, check = process.argv.includes('--check');

const tiles = new Map();
for (const [, , ...rings] of JSON.parse(fs.readFileSync('data/energy/solar-parks.json', 'utf8'))) {
  const [x0, z0, x1, z1] = box(rings[0]); // tiles overlap by nothing: point i, j of tile gx, gz stands at gx * 16000 + i * 10, gz * 16000 + j * 10
  for (let gx = floor(x0 / MACRO); gx <= floor(x1 / MACRO); gx++) for (let gz = floor(z0 / MACRO); gz <= floor(z1 / MACRO); gz++) { const k = `${gx}_${gz}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push({ rings, z0, z1 }); }
}
let changed = 0, points = 0, none = 0;
for (const [k, parks] of tiles) {
  const f = `public/korea/sg_${k}.bin`; if (!fs.existsSync(f)) { none++; continue; } // tiles of the sea and of the Seoul chunks
  const [gx, gz] = k.split('_').map(Number), b = zlib.inflateRawSync(fs.readFileSync(f)); if (b.toString('latin1', 0, 4) !== 'SKSG' && b.readUInt32LE(0) !== 0x534b5347 || b.length !== 8 + N * N) throw Error(f);
  let n = 0;
  for (const { rings, z0, z1 } of parks) for (let j = max(0, ceil((z0 - gz * MACRO) / CELL)); j <= min(N - 1, floor((z1 - gz * MACRO) / CELL)); j++) {
    const X = across(rings, gz * MACRO + j * CELL + .01);
    for (let q = 0; q + 1 < X.length; q += 2) for (let i = max(0, ceil((X[q] - gx * MACRO) / CELL)); i <= min(N - 1, floor((X[q + 1] - gx * MACRO) / CELL)); i++) { const o = 8 + j * N + i; if (OVER.has(b[o])) { b[o] = SOIL; n++; } }
  }
  if (n) { changed++; points += n; if (!check) fs.writeFileSync(f, zlib.deflateRawSync(b, { level: 9 })); }
}
console.log(`${points} points in ${changed} of ${tiles.size} tiles ${check ? 'still' : 'were'} green or unknown, ${none} parts lie outside the tiles`);
if (check && points) { console.error('[STALE] node scripts/paint-solar-ground.mjs'); process.exit(1); }
