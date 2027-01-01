// Puts parked cars into the bays of the yard in Itaewon (public/places/itaewon-yard.js, an estimate) by adding them to the baked
//   kerbside cars of public/data/parking/p_0_1.bin. Cars already in the yard are replaced, so it can run again. Run it after bake-alley-parking.mjs.
import fs from 'node:fs';
import { BOX, ROWS } from '../public/places/itaewon-yard.js';
const F = 'public/data/parking/p_0_1.bin', b = fs.readFileSync(F), n = b.readUInt32LE(4), keep = [];
for (let i = 0; i < n; i++) { const o = 8 + i * 6, x = b.readUInt16LE(o) / 20, z = 2000 + b.readUInt16LE(o + 2) / 20; if (!(x > BOX[0] && x < BOX[1] && z > BOX[2] && z < BOX[3])) keep.push(b.subarray(o, o + 6)); }
// by day about half of the residents are out: which bays are taken, and the kind of car
const TAKEN = [[0, 0, 0], [0, 2, 2], [0, 3, 1], [0, 6, 3], [1, 1, 4], [1, 2, 0], [1, 4, 6], [1, 5, 2], [1, 7, 0]];
for (const [r, i, kind] of TAKEN) {
  const [x, z, , dir] = ROWS[r], c = Buffer.alloc(6), out = i % 3 === 1; // some back in, some drive in
  c.writeUInt16LE(Math.round((x + 1.25 + i * 2.5 + (i % 2 ? .08 : -.06)) * 20), 0); c.writeUInt16LE(Math.round((z + 2.5 + dir * .25 - 2000) * 20), 2); c[4] = (dir > 0) === out ? 0 : 128; c[5] = kind; keep.push(c);
}
const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(keep.length, 4); fs.writeFileSync(F, Buffer.concat([head, ...keep]));
console.log(`${keep.length} cars, ${TAKEN.length} in the yard`);
