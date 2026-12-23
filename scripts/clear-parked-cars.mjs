// Takes out the baked kerbside cars (public/data/parking/p_X_Z.bin, 6 bytes a car) that touch a building, and leaves every other car as it
//   is. Run it after new footprints are added (scripts/add-seoul-gap-buildings.mjs); a full bake-alley-parking.mjs would move all the cars.
//   Tiles outside the Seoul chunks are not touched. --check only counts.
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
const DIR = 'public/data/parking/', check = process.argv.includes('--check'), cache = new Map();
const buildings = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!cache.has(k)) {
    const f = `public/chunks/c_${tx}_${tz}.bin`, r = fs.existsSync(f) && fs.readFileSync(f);
    cache.set(k, !r ? [] : decodeChunk(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength)).buildings.map(({ pts }) => {
      const x = pts.filter((_, i) => !(i & 1)), z = pts.filter((_, i) => i & 1);
      return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z), pts];
    }));
  }
  return cache.get(k);
};
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
let all = 0, out = 0, files = 0;
for (const f of fs.readdirSync(DIR)) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/)?.map(Number) || [];
  if (X === undefined) continue;
  const b = fs.readFileSync(DIR + f), n = b.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 6, x = X * 2000 + b.readUInt16LE(o) * .05, z = Z * 2000 + b.readUInt16LE(o + 2) * .05, yaw = b[o + 4] * Math.PI / 128;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), pts = [[x, z]], tx = Math.floor(x / 500), tz = Math.floor(z / 500);
    for (const a of [2.3, -2.3]) for (const s of [.9, -.9]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
    let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) for (let dz = -1; dz <= 1 && !hit; dz++)
      hit = buildings(tx + dx, tz + dz).some(([x0, z0, x1, z1, P]) => x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3 && pts.some(([px, pz]) => inPoly(px, pz, P)));
    if (!hit) keep.push(b.subarray(o, o + 6));
  }
  all += n; out += n - keep.length;
  if (keep.length === n) continue;
  files++;
  if (check) continue;
  const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(keep.length, 4);
  fs.writeFileSync(DIR + f, Buffer.concat([head, ...keep]));
}
console.log(`${out} of ${all} parked cars touch a building, ${files} tiles${check ? '' : ' rewritten'}`);
if (check && out) process.exit(1);
